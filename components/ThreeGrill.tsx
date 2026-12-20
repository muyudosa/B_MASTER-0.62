
import React,{useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {Mold,MoldState,Customer,FillingType,Upgrades} from '../types';
import {BURN_TIME_MS,FILLING_DETAILS} from '../constants';
import {soundManager} from '../utils/soundManager';
interface Props {
 molds:Mold[]; customers:Customer[]; cookTime:number; upgrades:Upgrades;
 onMold:(m:Mold)=>void; onFallback:()=>void;
}
const stateText=['빈 틀','굽는 중','다 됐어요!','탔어요!'];
const fillingColors:Record<FillingType,number>={RED_BEAN:0x743b36,CHOUX_CREAM:0xffdf8b,PIZZA:0xe66d37,SWEET_POTATO:0xc4a0df,CHOCOLATE:0x593326,STRAWBERRY:0xf87591,BLUEBERRY:0x6476b7,HONEY:0xe4ab29};
const mat=(color:number,roughness=.72,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function fishShape(){
 const s=new T.Shape();s.moveTo(-.45,0);
 s.bezierCurveTo(-.7,.36,-1.05,.36,-1.02,.20);s.lineTo(-.88,0);s.lineTo(-1.02,-.21);
 s.bezierCurveTo(-.95,-.39,-.68,-.32,-.45,-.12);
 s.bezierCurveTo(-.04,-.53,.88,-.45,1.03,-.08);
 s.bezierCurveTo(1.14,.27,.65,.47,.22,.46);
 s.bezierCurveTo(-.1,.46,-.32,.28,-.45,0);return s;
}
const fishGeo=(depth:number,bevel:number)=>new T.ExtrudeGeometry(fishShape(),{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:16,steps:1});
type Visual={root:T.Group; bun:T.Group; dough:T.MeshStandardMaterial; detail:T.Group; topping:T.Group[]; filling:T.Mesh; indicator:T.Mesh; puffs:T.Mesh[]; hit:T.Mesh};
type Person={root:T.Group;head:T.Group;bar:T.Mesh;target:number;id:number};
export default function ThreeGrill(props:Props){
 const host=useRef<HTMLDivElement>(null);
 const buttons=useRef(new Map<number,HTMLButtonElement>());
 const live=useRef(props);live.current=props;
 const [ready,setReady]=useState(false);
 const [reduce,setReduce]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const reduced=useRef(reduce);reduced.current=reduce;
 const previous=useRef(new Map<number,MoldState>());
 useEffect(()=>{
   for(const m of props.molds){
     const old=previous.current.get(m.id);
     if(old!==undefined&&old!==m.state){
       if(m.state===MoldState.COOKING)soundManager.playSizzle();
       if(m.state===MoldState.READY)soundManager.playReady();
       if(m.state===MoldState.BURNT)soundManager.playBurnt();
     }
     previous.current.set(m.id,m.state);
   }
 },[props.molds]);
 useEffect(()=>{
   const el=host.current;if(!el)return;
   let renderer:T.WebGLRenderer;
   try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});}catch{live.current.onFallback();return;}
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
   renderer.domElement.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
   renderer.domElement.setAttribute('aria-label','입체 붕어빵 조리대');el.appendChild(renderer.domElement);
   const scene=new T.Scene();scene.background=new T.Color(0xf4d9b7);scene.fog=new T.Fog(0xf4d9b7,24,43);
   const camera=new T.OrthographicCamera(-7,7,5,-5,.1,80);camera.position.set(0,12,12.4);camera.lookAt(0,.72,-.24);
   scene.add(new T.HemisphereLight(0xfff8e4,0x9b7461,1.65));
   const light=new T.DirectionalLight(0xffe3b7,2.35);light.position.set(-4,8,6);scene.add(light);
   const fill=new T.DirectionalLight(0xd6e9ff,1.15);fill.position.set(5,5,-4);scene.add(fill);
   const wood=mat(0xa7603b),cream=mat(0xffe4b5),red=mat(0xc6523f),iron=mat(0x74717a,.42,.45),dark=mat(0x39343b,.55,.3),black=mat(0x27252b);
   const box=(w:number,h:number,d:number,m:T.Material,x:number,y:number,z:number,p:T.Object3D=scene)=>{
     const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o;
   };
   const sphere=(r:number,m:T.Material,x:number,y:number,z:number,p:T.Object3D,sx=1,sy=1,sz=1)=>{
     const o=new T.Mesh(new T.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;
   };
   const cylinder=(r:number,rb:number,h:number,m:T.Material,x:number,y:number,z:number,p:T.Object3D=scene)=>{
     const o=new T.Mesh(new T.CylinderGeometry(r,rb,h,24),m);o.position.set(x,y,z);p.add(o);return o;
   };
   box(60,.12,60,mat(0xf4d9b7),0,-.62,0);
   // Soft contact shadows avoid expensive real-time shadow maps on tablets.
   const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
   const ctx=shadowCanvas.getContext('2d')!;
   const grad=ctx.createRadialGradient(32,32,1,32,32,32);
   grad.addColorStop(0,'rgba(58,32,19,.46)');grad.addColorStop(.48,'rgba(58,32,19,.27)');grad.addColorStop(1,'rgba(58,32,19,0)');
   ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
   const shadowMap=new T.CanvasTexture(shadowCanvas);
   const shadowMat=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
   const shadow=(w:number,d:number,x:number,y:number,z:number,p:T.Object3D=scene)=>{
     const m=new T.Mesh(new T.PlaneGeometry(w,d),shadowMat);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);p.add(m);return m;
   };
   shadow(15,10,0,-.545,.4);
   const sign=document.createElement('canvas');sign.width=768;sign.height=160;
   const sc=sign.getContext('2d')!;sc.fillStyle='#733e2b';sc.fillRect(0,0,768,160);sc.strokeStyle='#e9be72';sc.lineWidth=8;sc.strokeRect(12,12,744,136);
   sc.fillStyle='#fff0c5';sc.textAlign='center';sc.textBaseline='middle';sc.font='bold 86px sans-serif';sc.fillText('붕어빵 마스터',384,80);
   const signTexture=new T.CanvasTexture(sign);signTexture.colorSpace=T.SRGBColorSpace;
   const signMesh=new T.Mesh(new T.PlaneGeometry(5.4,1.12),new T.MeshBasicMaterial({map:signTexture}));
   signMesh.position.set(0,4.0,-3.02);scene.add(signMesh);
   box(11.8,.43,7.1,wood,0,-.22,.22);box(11.8,.18,7.1,cream,0,.085,.22);
   const trim=mat(0x824229),plank=mat(0xc2844d);
   box(11.9,.12,.17,trim,0,-.01,3.79);
   for(let j=0;j<11;j++)box(1.01,.28,.08,j%2?wood:plank,-5.2+j*1.04,-.23,3.79);
   box(10.5,.38,5.18,dark,0,.34,.8);box(10.65,.12,5.25,iron,0,.59,.8);
   for(const x of [-5.7,5.7])box(.25,4.3,.25,wood,x,1.7,-3.1);
   // Red and cream striped shop canopy, positioned behind the grill.
   for(let i=0;i<12;i++){
     const a=box(.96,.14,1.04,i%2?cream:red,-5.28+i*.96,3.75,-3.25);
     a.rotation.x=.13;box(.96,.34,.12,i%2?cream:red,-5.28+i*.96,3.53,-2.75);
   }
   box(11.6,.2,.22,wood,0,3.86,-3.52);
   for(let i=0;i<3;i++){
     const x=-4.8+i*.8;cylinder(.34,.25,.25,cream,x,.33,-2.22);
     cylinder(.29,.29,.05,mat([0x744039,0xf4cc77,0xe17d60][i]),x,.47,-2.22);
   }
   const kettle=mat(0xb2c4bf,.32,.5);
   cylinder(.35,.43,.65,kettle,4.8,.53,-2.15);sphere(.35,kettle,4.8,.85,-2.15,scene,1,.42,1);
   const handle=new T.Mesh(new T.TorusGeometry(.35,.055,8,22),dark);handle.position.set(5.13,.65,-2.15);scene.add(handle);
   const count=live.current.molds.length,cols=count===9?3:count>=8?4:3,rows=Math.ceil(count/cols);
   const dx=Math.min(2.58,9.45/cols),dz=rows===3?1.5:2.08;
   const scale=cols===4?.86:1;
   const baseGeo=fishGeo(.06,.035),edgeGeo=fishGeo(.095,.065),bunGeo=fishGeo(.21,.07);
   const seam=mat(0xb36b2b),eye=mat(0x683815),steam=new T.MeshBasicMaterial({color:0xfff7e9,transparent:true,opacity:.29,depthWrite:false});
   const pGeo=new T.SphereGeometry(.12,8,6);
   const visuals:Visual[]=[];
   for(let i=0;i<count;i++){
     const root=new T.Group();root.position.set((i%cols-(cols-1)/2)*dx,.70,(Math.floor(i/cols)-(rows-1)/2)*dz+.92);root.scale.setScalar(scale);scene.add(root);
     shadow(2.7,1.65,0,-.065,0,root);
     box(2.34,.16,1.32,dark,0,-.04,0,root);
     box(.11,.08,.39,iron,-1.19,.04,0,root);box(.11,.08,.39,iron,1.19,.04,0,root);
     const edge=new T.Mesh(edgeGeo,iron);edge.rotation.x=-Math.PI/2;edge.position.y=.05;edge.scale.set(1.075,1.08,1);root.add(edge);
     const inset=new T.Mesh(baseGeo,black);inset.rotation.x=-Math.PI/2;inset.position.y=.12;root.add(inset);
     const bun=new T.Group();bun.position.y=.17;root.add(bun);
     const dough=mat(0xe7a13d,.8),body=new T.Mesh(bunGeo,dough);body.rotation.x=-Math.PI/2;bun.add(body);
     const detail=new T.Group();detail.position.y=.29;bun.add(detail);
     sphere(.067,eye,.74,.008,-.11,detail,1,.4,1);
     const arc=(x:number,z:number,r:number,angle:number,rotation:number)=>{
       const m=new T.Mesh(new T.TorusGeometry(r,.019,6,14,angle),seam);m.rotation.x=-Math.PI/2;m.rotation.z=rotation;m.position.set(x,0,z);detail.add(m);
     };
     arc(.38,0,.27,Math.PI*.92,-Math.PI*.45);
     for(let j=0;j<3;j++)for(let k=0;k<3;k++)arc(-.31+j*.23,(k-1)*.17+(j%2)*.035,.115,Math.PI*.86,Math.PI/2);
     const topping=Array.from({length:5},()=>{const g=new T.Group();g.position.y=.335;bun.add(g);g.visible=false;return g;});
     const sugar=mat(0xfff2d7),choc=mat(0x603322),cherry=mat(0xb52635,.27),leaf=mat(0x477e46),crown=mat(0xf5c344,.26,.5);
     for(let j=0;j<12;j++)sphere(.035,sugar,-.34+(j%4)*.17,0,-.17+Math.floor(j/4)*.16,topping[0],1,.28,1);
     for(let j=0;j<3;j++){
       const pts=Array.from({length:13},(_,k)=>new T.Vector3(-.35+k*.065,.02,(j-1)*.14+Math.sin(k*.8)*.036));
       topping[1].add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,.022,5,false),choc));
     }
     cylinder(.17,.2,.11,crown,.07,.065,0,topping[2]);
     for(let j=0;j<5;j++){const a=j*Math.PI*2/5;cylinder(.012,.055,.14,crown,.07+Math.cos(a)*.145,.18,Math.sin(a)*.145,topping[2]);}
     const rainbow=[0xe85d6b,0xf4cb54,0x76bda2,0x78a7df,0xbe90d6].map(c=>mat(c));
     for(let j=0;j<12;j++){const o=box(.09,.035,.033,rainbow[j%5],-.34+(j%4)*.17,.015,-.17+Math.floor(j/4)*.16,topping[3]);o.rotation.y=j*1.8;}
     sphere(.1,cherry,.03,.08,0,topping[4]);const stem=box(.028,.14,.028,leaf,.06,.19,0,topping[4]);stem.rotation.z=-.45;
     const filling=sphere(.19,mat(0x743b36),.06,.30,0,bun,1,.4,.75);
     const indicator=box(2.25,.04,.07,mat(0x64606a),0,.075,.66,root);
     const puffs:T.Mesh[]=[];for(let j=0;j<3;j++){const p=new T.Mesh(pGeo,steam);root.add(p);puffs.push(p);}
     const hit=box(2.36,.86,1.42,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),0,.28,0,root);hit.userData.id=i;
     visuals.push({root,bun,dough,detail,topping,filling,indicator,puffs,hit});
   }
   const people:Person[]=[];
   const skin=mat(0xf1bb8d),hair=mat(0x4b332b),eyes=mat(0x3a2c2b),blush=mat(0xf39382);
   for(let i=0;i<4;i++){
     const root=new T.Group();const target=-3.6+i*2.4;root.position.set(target,0,-2.7);scene.add(root);
     shadow(1.35,.9,0,.002,0,root);
     const shirt=mat([0x6c9b93,0xe5a253,0xb384ba,0x719bd0][i]);
     sphere(.5,shirt,0,.66,0,root,.9,1.06,.66);
     sphere(.15,skin,-.44,.65,.04,root,.8,1.4,.8);sphere(.15,skin,.44,.65,.04,root,.8,1.4,.8);
     const head=new T.Group();head.position.y=1.36;root.add(head);
     sphere(.46,skin,0,0,0,head,1,1.04,.92);
     sphere(.47,hair,0,.19,-.11,head,1,.72,.93);
     for(const side of [-1,1]){
       sphere(.11,skin,side*.44,0,0,head,.67,1,.7);
       sphere(.043,eyes,side*.15,.035,.414,head,.7,1.35,.6);
       sphere(.069,blush,side*.25,-.08,.36,head,1,.58,.28);
     }
     const smile=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-.09,-.08,.425),new T.Vector3(0,-.13,.438),new T.Vector3(.09,-.08,.425)]),new T.LineBasicMaterial({color:0x743a30}));head.add(smile);
     box(.74,.09,.09,mat(0x786760),0,2.03,0,root);
     const bar=box(.69,.065,.1,mat(0x64a76b),0,2.03,.045,root);
     root.visible=false;people.push({root,head,bar,target,id:-1});
   }
   // HTML hit targets aligned with the projected 3D grill; WebGL is visual only.
   const resize=()=>{
     const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
     const aspect=w/h,v=Math.max(4.9,6.32/aspect);
     camera.left=-v*aspect;camera.right=v*aspect;camera.top=v;camera.bottom=-v;camera.updateProjectionMatrix();
     renderer.setSize(w,h,false);
     camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
     const centers=visuals.map(visual=>{
       const p=visual.hit.getWorldPosition(new T.Vector3()).project(camera);
       return {x:(p.x+1)*w/2,y:(1-p.y)*h/2};
     });
     for(let i=0;i<centers.length;i++){
       const p=centers[i],button=buttons.current.get(i);if(!button)continue;
       const stepX=centers.filter(q=>Math.abs(q.y-p.y)<1&&Math.abs(q.x-p.x)>1).reduce((n,q)=>Math.min(n,Math.abs(q.x-p.x)),w/cols);
       const stepY=centers.filter(q=>Math.abs(q.x-p.x)<1&&Math.abs(q.y-p.y)>1).reduce((n,q)=>Math.min(n,Math.abs(q.y-p.y)),h/rows);
       const width=Math.max(1,Math.min(stepX*.98,p.x*2,(w-p.x)*2));
       const height=Math.max(1,Math.min(stepY*.98,p.y*2,(h-p.y)*2));
       Object.assign(button.style,{left:p.x+'px',top:p.y+'px',width:width+'px',height:height+'px',visibility:'visible'});
     }
     renderer.domElement.dataset.moldCenters=JSON.stringify(centers.map(p=>({x:p.x/w,y:p.y/h})));
   };
   const ro=new ResizeObserver(resize);ro.observe(el);resize();
   const lost=(e:Event)=>{e.preventDefault();live.current.onFallback();};
   renderer.domElement.addEventListener('webglcontextlost',lost);
   let raf=0,last=0;
   const raw=new T.Color(0xffdfa0),gold=new T.Color(0xdb8d31),cooked=new T.Color(0xe8a547),burnt=new T.Color(0x39302c);
   const crustColors=[cooked,new T.Color(0xf6b637),new T.Color(0xffd574),new T.Color(0x44404a)];
   const rainbowColor=new T.Color();
   const draw=(now:number)=>{
     raf=requestAnimationFrame(draw);if(document.hidden||now-last<33)return;last=now;
     const p=live.current;
     visuals.forEach((v,i)=>{
       const m=p.molds[i];if(!m)return;
       const cooking=m.state===MoldState.COOKING,done=m.state===MoldState.READY,failed=m.state===MoldState.BURNT;
       const progress=cooking?Math.max(0,Math.min(1,1-m.progress/p.cookTime)):1;
       v.bun.visible=m.state!==MoldState.EMPTY;
       const crust=p.upgrades.BUNGEOPPANG_CRUST||0,decor=p.upgrades.BUNGEOPPANG_DECORATION||0;
       const finish=crust===4?rainbowColor.setHSL((i*.137+.04)%1,.65,.59):(crustColors[crust]||cooked);
       v.dough.color.copy(cooking?raw:done?finish:burnt);if(cooking)v.dough.color.lerp(gold,progress);
       v.dough.metalness=done&&crust===2?.13:0;v.dough.roughness=done&&crust===2?.33:.77;
       v.topping.forEach((group,index)=>group.visible=done&&decor===index+1);
       v.bun.scale.y=cooking?.68+progress*.32:1;
       v.bun.position.y=.17+(done&&!reduced.current?Math.sin(now*.005+i)*.025:0);
       v.detail.visible=done||failed||(cooking&&progress>.45);
       v.filling.visible=cooking&&progress<.72&&m.filling!==null;
       if(m.filling)(v.filling.material as T.MeshStandardMaterial).color.setHex(fillingColors[m.filling]);
       (v.indicator.material as T.MeshStandardMaterial).color.setHex(done?0xffd45a:failed?0xd65d40:cooking?0x76b479:0x64606a);
       v.puffs.forEach((s,j)=>{const phase=(now*.0007+j/3)%1;s.visible=!reduced.current&&(cooking||failed);s.position.set(Math.sin(phase*5+j)*.15,.5+phase*.55,(j-1)*.14);s.scale.setScalar(.5+phase);});
     });
     people.forEach((o,i)=>{
       const c=p.customers[i];o.root.visible=!!c;if(!c)return;
       if(o.id!==c.id){o.id=c.id;o.root.position.x=o.target+1;}
       o.root.position.x=reduced.current?o.target:o.root.position.x+(o.target-o.root.position.x)*.13;
       o.head.rotation.z=reduced.current?0:Math.sin(now*.002+i)*.045;
       const ratio=Math.max(0,Math.min(1,c.patience/c.maxPatience));
       o.bar.scale.x=Math.max(.01,ratio);o.bar.position.x=-(1-ratio)*.345;
       (o.bar.material as T.MeshStandardMaterial).color.setHex(ratio>.5?0x62aa6b:ratio>.25?0xe7ba43:0xd95843);
     });
     renderer.render(scene,camera);

   };
   raf=requestAnimationFrame(draw);setReady(true);
   return()=>{
     cancelAnimationFrame(raf);ro.disconnect();renderer.domElement.removeEventListener('webglcontextlost',lost);
     const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>();
     scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Line){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
     gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());shadowMap.dispose();signTexture.dispose();renderer.dispose();renderer.domElement.remove();
   };
 },[props.molds.length]);
 return <section className="relative flex flex-col h-full min-h-[270px] overflow-hidden rounded-2xl border-2 border-amber-800 bg-[#f4d9b7]" aria-label="3D 조리 화면">
   <div className="flex items-center justify-between gap-2 px-2 py-1 bg-[#713f28] text-white text-xs sm:text-sm font-bold">
     <span>빈 틀 또는 아래 번호 터치 → 재료 선택</span>
     <button type="button" className="shrink-0 rounded-full bg-white/20 px-2 py-2" aria-pressed={reduce} onClick={()=>setReduce(v=>!v)}>{reduce?'움직임 켜기':'움직임 줄이기'}</button>
   </div>
   <div className="relative flex-1 min-h-[160px] overflow-hidden">
     <div ref={host} className="absolute inset-0" aria-hidden="true"/>
     <div className="absolute inset-0 z-10 pointer-events-none" aria-label="입체 조리틀 터치 영역">
       {props.molds.map(m=><button key={m.id} type="button" ref={node=>{if(node)buttons.current.set(m.id,node);else buttons.current.delete(m.id);}}
         data-mold-hit={m.id} aria-label={'입체 '+(m.id+1)+'번 틀 '+stateText[m.state]}
         onClick={e=>{e.stopPropagation();props.onMold(m);}}
         className="absolute invisible -translate-x-1/2 -translate-y-1/2 pointer-events-auto touch-manipulation rounded-lg border border-transparent bg-transparent active:border-amber-200 active:bg-yellow-100/20 focus-visible:ring-2 focus-visible:ring-yellow-300"
         style={{touchAction:'manipulation',WebkitTapHighlightColor:'transparent'}}>
         <span className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 px-1 rounded bg-black/65 text-white text-[10px] font-bold leading-tight">{m.id+1}</span>
       </button>)}
     </div>
   </div>
   {!ready&&<div className="absolute left-1/2 top-1/3 -translate-x-1/2 rounded-xl bg-white/90 p-2 font-bold text-amber-900">3D 가게 준비 중</div>}
   <div className="grid gap-1 bg-[#ffe6b9] p-1" style={{gridTemplateColumns:'repeat('+(props.molds.length===9||props.molds.length===6?3:4)+',minmax(0,1fr))'}}>
     {props.molds.map(m=>{
       const label=stateText[m.state],f=m.filling?FILLING_DETAILS[m.filling].label:'';
       const percent=m.state===MoldState.COOKING?100*(1-m.progress/props.cookTime):m.state===MoldState.READY?100*m.progress/BURN_TIME_MS:0;
       return <button type="button" key={m.id} disabled={m.state===MoldState.COOKING} onClick={()=>props.onMold(m)} aria-label={(m.id+1)+'번 틀 '+f+' '+label}
         className={'relative min-h-[44px] overflow-hidden rounded-lg border px-1 text-xs sm:text-sm font-black '+(m.state===MoldState.READY?'bg-amber-400 border-amber-700':m.state===MoldState.BURNT?'bg-red-100 border-red-400':m.state===MoldState.COOKING?'bg-yellow-100 border-amber-400':'bg-white border-amber-300')}>
         <span className="block">{m.id+1}. {f||label}</span>{f&&<span className="block">{label}</span>}
         {(m.state===MoldState.COOKING||m.state===MoldState.READY)&&<span className="absolute bottom-0 left-0 h-1 bg-emerald-600" style={{width:Math.max(0,Math.min(100,percent))+'%'}}/>}
       </button>;
     })}
   </div>
 </section>;
}
