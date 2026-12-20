
import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { Mold, Customer, FillingType, ServingPlate, MoldState, CustomerOrder, Upgrades, UpgradeType, DailySpecial } from '../types';
import Header from './Header';
import BungeoppangGrill from './BungeoppangGrill';
import ControlPanel from './ControlPanel';
import CustomerQueue from './CustomerQueue';
import FillingSelectionModal from './FillingSelectionModal';
import { CUSTOMER_SPAWN_MIN_MS, CUSTOMER_SPAWN_MAX_MS, MAX_CUSTOMERS, ICONS, CUSTOMER_ICONS, BURN_TIME_MS, UPGRADE_CONFIG } from '../constants';
import GoldenBungeoppangMiniGame from './GoldenBungeoppangMiniGame';
import { soundManager } from '../utils/soundManager';

const ThreeGrill=lazy(()=>import('./ThreeGrill'));
class ThreeBoundary extends React.Component<{fallback:()=>void;children:React.ReactNode},{failed:boolean}>{
 state={failed:false};static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){this.props.fallback()}
 render(){return this.state.failed?null:this.props.children}
}
interface GameScreenProps {
    day: number;
    goal: number;
    initialTime: number;
    onDayEnd: (stats: { 
        revenue: number; 
        bunsSold: number;
        avgPatience: number;
        mostPopularFilling: FillingType | null;
        fillingsSold: Partial<Record<FillingType, number>>;
    }) => void;
    moldCount: number;
    cookTime: number;
    patienceTime: number;
    upgrades: Upgrades;
    pricePerBun: number;
    dailySpecial: DailySpecial | null;
}

type TipParticle = {
  id: number;
  amount: number;
  style: React.CSSProperties;
};

const GameScreen: React.FC<GameScreenProps> = ({ day, goal, initialTime, onDayEnd, moldCount, cookTime, patienceTime, upgrades, pricePerBun, dailySpecial }) => {
    const [view3D,setView3D]=useState(()=>{try{return localStorage.getItem('bungeo-view-mode')!=='2d'}catch{return true}});
    const [notice,setNotice]=useState('');
    const setMode=(on:boolean)=>{setView3D(on);try{localStorage.setItem('bungeo-view-mode',on?'3d':'2d')}catch{}};
    const fallback=()=>{setMode(false);setNotice('3D를 지원하지 않아 2D로 전환했어요.');};
    const [timeLeft, setTimeLeft] = useState(initialTime);
    const [revenue, setRevenue] = useState(0);
    const revenueRef = useRef(revenue);
    revenueRef.current = revenue;

    const [molds, setMolds] = useState<Mold[]>(
        Array.from({ length: moldCount }, (_, i) => ({ id: i, state: MoldState.EMPTY, filling: null, progress: 0 }))
    );
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [servingPlate, setServingPlate] = useState<ServingPlate>({ 
        [FillingType.RED_BEAN]: 0, 
        [FillingType.CHOUX_CREAM]: 0,
        [FillingType.PIZZA]: 0,
        [FillingType.SWEET_POTATO]: 0,
        [FillingType.CHOCOLATE]: 0,
        [FillingType.STRAWBERRY]: 0,
        [FillingType.BLUEBERRY]: 0,
        [FillingType.HONEY]: 0,
    });
    const [tipParticles, setTipParticles] = useState<TipParticle[]>([]);
    const [fillingTarget, setFillingTarget] = useState<number | null>(null);
    const reservedMold=useRef<number|null>(null);
    const moldsRef=useRef(molds);moldsRef.current=molds;
    const cancelFilling=()=>{reservedMold.current=null;setFillingTarget(null);};
    const selectMold=(id:number)=>{
      if(ended.current||isMiniGameActive||reservedMold.current!==null)return;
      if(moldsRef.current.find(m=>m.id===id)?.state!==MoldState.EMPTY)return;
      // Reserve synchronously before another frame can start automatic baking.
      reservedMold.current=id;setFillingTarget(id);
    };
    const [isServing, setIsServing] = useState(false);
    const [isMiniGameActive, setIsMiniGameActive] = useState(false);
    
    const dayStatsRef = useRef({
        bunsSold: 0,
        servedCustomerCount: 0,
        totalPatienceRatioSum: 0,
        fillingsSold: {} as Partial<Record<FillingType, number>>,
    });

    const gameLoopId = useRef<number | undefined>(undefined);
    const lastFrameTimeRef = useRef(0);
    const nextCustomerSpawnTimeRef = useRef(0);
    const prevCustomersLength = useRef(0);
    const servingTimer=useRef<number|undefined>(undefined);
    const servingLock=useRef(false), ended=useRef(false);
    const customerRef=useRef(customers);customerRef.current=customers;
    const plateRef=useRef(servingPlate);plateRef.current=servingPlate;
    const paused=useRef(false);paused.current=isMiniGameActive||fillingTarget!==null;
    const tipTimers=useRef<number[]>([]);
    const moldGuard=useRef(new Set<number>());
    useEffect(()=>{moldGuard.current.clear()},[molds]);
    useEffect(()=>()=>{if(servingTimer.current!==undefined)clearTimeout(servingTimer.current);tipTimers.current.forEach(clearTimeout);servingLock.current=false},[]);

    const startCooking = useCallback((id: number, filling: FillingType) => {
        setMolds(prevMolds => prevMolds.map(m =>
            m.id === id && m.state === MoldState.EMPTY ? { ...m, state: MoldState.COOKING, filling, progress: cookTime } : m
        ));
    }, [cookTime]);

    const runGameLoop = useCallback((timestamp: number) => {
        if (!lastFrameTimeRef.current) lastFrameTimeRef.current = timestamp;
        const deltaTime = timestamp - lastFrameTimeRef.current;
        lastFrameTimeRef.current = timestamp;

        if (ended.current || isMiniGameActive || reservedMold.current !== null || fillingTarget !== null || document.hidden) {
            gameLoopId.current = requestAnimationFrame(runGameLoop);
            return;
        }

        if (deltaTime > 0 && deltaTime < 100) {
            setMolds(prev => prev.map(m => {
                if (m.state === MoldState.COOKING) {
                    const nextProgress = m.progress - deltaTime;
                    if (nextProgress <= 0) return { ...m, state: MoldState.READY, progress: BURN_TIME_MS };
                    return { ...m, progress: nextProgress };
                } else if (m.state === MoldState.READY) {
                    const nextProgress = m.progress - deltaTime;
                    if (nextProgress <= 0) return { ...m, state: MoldState.BURNT, progress: 0 };
                    return { ...m, progress: nextProgress };
                }
                if(upgrades[UpgradeType.AUTO_BAKE]>0 && m.id===moldCount-1 && m.state===MoldState.EMPTY && reservedMold.current===null){return {...m,state:MoldState.COOKING,filling:FillingType.RED_BEAN,progress:cookTime};}
                return m;
            }));
            setCustomers(prev => prev.map(c => ({ ...c, patience: Math.max(0, c.patience - deltaTime) })).filter(c=>c.patience>0));
        }
        
        if (timestamp >= nextCustomerSpawnTimeRef.current) {
            nextCustomerSpawnTimeRef.current = timestamp + Math.random() * (CUSTOMER_SPAWN_MAX_MS - CUSTOMER_SPAWN_MIN_MS) + CUSTOMER_SPAWN_MIN_MS;
            
            setCustomers(prevCustomers => {
                if (prevCustomers.length >= MAX_CUSTOMERS) return prevCustomers;
                const fillings = Object.values(FillingType);
                const order: CustomerOrder = {};
                const totalItems = Math.floor(Math.random() * 3) + 1;
                for (let i = 0; i < totalItems; i++) {
                    const randomFilling = fillings[Math.floor(Math.random() * fillings.length)];
                    order[randomFilling] = (order[randomFilling] || 0) + 1;
                }
                const randomIcon = CUSTOMER_ICONS[Math.floor(Math.random() * CUSTOMER_ICONS.length)];
                return [...prevCustomers, { id: Date.now(), order, patience: patienceTime, maxPatience: patienceTime, icon: randomIcon }];
            });
        }

        gameLoopId.current = requestAnimationFrame(runGameLoop);
    }, [isMiniGameActive, fillingTarget, patienceTime, upgrades, moldCount, cookTime]);

    useEffect(() => {
        if (customers.length > prevCustomersLength.current) {
            soundManager.playBell();
        }
        prevCustomersLength.current = customers.length;
    }, [customers.length]);

    useEffect(() => {
        gameLoopId.current = requestAnimationFrame(runGameLoop);
        return () => { if (gameLoopId.current) cancelAnimationFrame(gameLoopId.current); };
    }, [runGameLoop]);

    useEffect(()=>{
      if(isMiniGameActive||fillingTarget!==null)return;
      const timer=window.setInterval(()=>{if(!document.hidden&&reservedMold.current===null)setTimeLeft(t=>Math.max(0,t-1));},1000);
      return()=>clearInterval(timer);
    },[isMiniGameActive,fillingTarget]);
    useEffect(()=>{
      if(timeLeft>0||ended.current)return;ended.current=true;
      if(servingTimer.current!==undefined)clearTimeout(servingTimer.current);
      const s=dayStatsRef.current;
      const popular=(Object.entries(s.fillingsSold) as [FillingType,number][]).sort((a,b)=>b[1]-a[1])[0]?.[0]??null;
      onDayEnd({revenue:revenueRef.current,bunsSold:s.bunsSold,avgPatience:Math.round(s.servedCustomerCount?s.totalPatienceRatioSum/s.servedCustomerCount*100:0),mostPopularFilling:popular,fillingsSold:{...s.fillingsSold}});
    },[timeLeft,onDayEnd]);
    useEffect(()=>{
      if(ended.current||servingLock.current||isServing||timeLeft<=0||paused.current)return;
      const matches=(c:Customer,p:ServingPlate)=>c.patience>0&&Object.entries(c.order).every(([f,q])=>p[f as FillingType]>=(q||0));
      const candidate=customers.find(c=>matches(c,servingPlate));if(!candidate)return;
      servingLock.current=true;setIsServing(true);
      const base=UPGRADE_CONFIG[UpgradeType.FASTER_SERVING].levels[upgrades[UpgradeType.FASTER_SERVING]].value;
      const robot=upgrades[UpgradeType.AUTO_SERVE]||0;
      // Preserve base speed; purchased robot speeds up the existing checkout.
      const duration=robot>0?base*(UPGRADE_CONFIG[UpgradeType.AUTO_SERVE].levels[robot].value/6000):base;
      const complete=()=>{
        if(ended.current)return;
        if(paused.current||document.hidden){servingTimer.current=window.setTimeout(complete,100);return;}
        const c=customerRef.current.find(p=>p.id===candidate.id);
        const plate=plateRef.current;
        if(c&&matches(c,plate)){
          const stats=dayStatsRef.current;
          const total=Object.values(c.order).reduce((sum,q)=>sum+(q||0),0);
          const ratio=c.patience/c.maxPatience;
          const earnings=Object.entries(c.order).reduce((sum,[f,q])=>sum+(q||0)*pricePerBun*(dailySpecial?.type==='FILLING_BONUS'&&dailySpecial.target===f?dailySpecial.value:1),0);
          const tip=ratio>.8?Math.floor(earnings*.2):ratio>.5?Math.floor(earnings*.1):0;
          stats.bunsSold+=total;stats.servedCustomerCount++;stats.totalPatienceRatioSum+=ratio;
          for(const [f,q] of Object.entries(c.order)){const key=f as FillingType;stats.fillingsSold[key]=(stats.fillingsSold[key]||0)+(q||0);}
          const next={...plate};for(const [f,q] of Object.entries(c.order))next[f as FillingType]-=q||0;
          plateRef.current=next;setServingPlate(next);
          customerRef.current=customerRef.current.filter(p=>p.id!==c.id);setCustomers(prev=>prev.filter(p=>p.id!==c.id));
          revenueRef.current+=Math.floor(earnings)+tip;setRevenue(revenueRef.current);
          soundManager.playCoin();
          if(tip>0){const tid=Date.now()+Math.random();setTipParticles(t=>[...t,{id:tid,amount:tip,style:{top:'40%',left:'20%'}}]);const timer=window.setTimeout(()=>setTipParticles(t=>t.filter(p=>p.id!==tid)),1400);tipTimers.current.push(timer);}
        }
        servingLock.current=false;setIsServing(false);
      };
      servingTimer.current=window.setTimeout(complete,Math.max(50,duration));
    },[servingPlate,customers,pricePerBun,upgrades,isServing,timeLeft,isMiniGameActive,fillingTarget,dailySpecial]);
    const clickMold3D=(input:Mold)=>{
      if(ended.current||isMiniGameActive||reservedMold.current!==null||moldGuard.current.has(input.id))return;
      setNotice('');
      const m=moldsRef.current.find(x=>x.id===input.id);
      if(!m)return;
      if(m.state===MoldState.COOKING){setNotice((m.id+1)+'번 틀은 굽는 중이에요.');return;}
      if(m.state===MoldState.EMPTY){selectMold(m.id);soundManager.playClick();return;}
      soundManager.playClick();
      moldGuard.current.add(m.id);
      if(m.state===MoldState.READY&&m.filling){const f=m.filling;setServingPlate(p=>({...p,[f]:p[f]+1}));}
      setMolds(prev=>prev.map(x=>x.id===m.id?{...x,state:MoldState.EMPTY,filling:null,progress:0}:x));
    };

    const handleFillingSelection = (filling: FillingType) => {
        const id=reservedMold.current;
        if(id===null||ended.current)return;
        soundManager.playClick();
        if(moldsRef.current.find(m=>m.id===id)?.state!==MoldState.EMPTY){
          setNotice('이 틀은 이미 굽고 있어요. 다른 빈 틀을 선택해 주세요.');
          cancelFilling();return;
        }
        // Commit the chosen flavor and release the reservation only after enqueueing.
        startCooking(id,filling);
        cancelFilling();
    };

    return (
        <div className="flex flex-col h-full bg-amber-50 rounded-lg p-2 sm:p-4 gap-2 relative overflow-hidden">
            <Header day={day} timeLeft={timeLeft} revenue={revenue} goal={goal} dailySpecial={dailySpecial} />
            <div className="flex items-center justify-end gap-2 text-xs sm:text-sm font-bold">
                <span className="mr-auto shrink-0 text-amber-700" data-build="v5">V5 · 터치 개선</span>
                {notice&&<span role="status" className="mr-auto text-amber-900">{notice}</span>}
                <button type="button" aria-pressed={view3D} onClick={()=>{setNotice('');setMode(true)}} className={'min-h-[36px] px-4 rounded-full '+(view3D?'bg-amber-700 text-white':'bg-white text-amber-900')}>3D 가게</button>
                <button type="button" aria-pressed={!view3D} onClick={()=>{setNotice('');setMode(false)}} className={'min-h-[36px] px-4 rounded-full '+(!view3D?'bg-amber-700 text-white':'bg-white text-amber-900')}>기존 2D</button>
            </div>
            <div className="flex-grow min-h-0 flex flex-col lg:flex-row gap-2 overflow-y-auto lg:overflow-hidden">
                <div className="w-full lg:w-[22%] h-[136px] lg:h-full flex-shrink-0">
                    <CustomerQueue customers={customers} upgrades={upgrades}/>
                </div>
                <div className="w-full lg:w-auto lg:flex-1 flex-grow flex flex-col gap-2 relative min-h-[390px] lg:min-h-0">
                    <div className="flex-grow min-h-0">
                        {view3D?<ThreeBoundary fallback={fallback}><Suspense fallback={<div className="p-4 font-bold text-amber-800">3D 가게 준비 중</div>}>
                        <ThreeGrill molds={molds} customers={customers} cookTime={cookTime} upgrades={upgrades} onMold={clickMold3D} onFallback={fallback}/>
                        </Suspense></ThreeBoundary>:<BungeoppangGrill 
                            molds={molds} 
                            setMolds={setMolds} 
                            addTimeout={() => {}} 
                            setServingPlate={setServingPlate} 
                            setFillingTarget={id=>{const next=typeof id==='function'?id(reservedMold.current):id;if(next===null)cancelFilling();else selectMold(next);}}
                            cookTime={cookTime}
                            upgrades={upgrades}
                            fillingTarget={fillingTarget}
                        />}
                    </div>
                    <div className="flex-shrink-0">
                        <ControlPanel 
                            servingPlate={servingPlate} 
                            upgrades={upgrades} 
                            onCleanAllMolds={() => {
                                soundManager.playClick();
                                setMolds(prev => prev.map(m => ({ ...m, state: MoldState.EMPTY, filling: null, progress: 0 })));
                            }}
                        />
                    </div>
                </div>
            </div>
            
            <FillingSelectionModal 
                isOpen={fillingTarget !== null}
                moldId={fillingTarget}
                onSelect={handleFillingSelection}
                onClose={cancelFilling}
            />
            
            {isMiniGameActive && (
                <GoldenBungeoppangMiniGame 
                    challengerIcon="👑"
                    onComplete={(success) => {
                        if (success) {
                            soundManager.playUpgrade();
                            setRevenue(r => r + 5000);
                        } else {
                            soundManager.playBurnt();
                        }
                        setIsMiniGameActive(false);
                    }}
                />
            )}
            
            <div className="absolute inset-0 pointer-events-none z-50">
                {tipParticles.map(p => (
                    <div key={p.id} className="tip-particle" style={p.style}>
                        💰 +₩{p.amount.toLocaleString()}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default GameScreen;
