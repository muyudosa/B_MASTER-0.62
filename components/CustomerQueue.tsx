
import React from 'react';
import {Customer,FillingType,Upgrades} from '../types';
import {ICONS,FILLING_DETAILS} from '../constants';
interface Props{customers:Customer[];upgrades:Upgrades}
const Card=React.memo(({customer,index}:{customer:Customer;index:number})=>{
 const ratio=Math.max(0,Math.min(1,customer.patience/customer.maxPatience));
 return <article className="min-w-[126px] w-[126px] lg:min-w-0 lg:w-full shrink-0 bg-white rounded-xl px-2 py-1.5 border border-amber-300 shadow-sm" aria-label={(index+1)+'번 손님 주문서'}>
 <div className="flex items-center gap-1.5 text-sm font-black text-amber-950"><span className="rounded-full bg-[#804729] text-white w-5 h-5 text-center leading-5 text-xs">{index+1}</span><span className="text-base">{customer.icon}</span><span>주문서</span></div>
 <div className="h-1.5 rounded-full bg-stone-200 my-1" role="progressbar" aria-label="손님 남은 대기시간" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio*100)}><div className={'h-full rounded-full '+(ratio>.5?'bg-emerald-500':ratio>.25?'bg-amber-400':'bg-red-500')} style={{width:ratio*100+'%'}}/></div>
 <div className="flex flex-col gap-0.5">{Object.entries(customer.order).map(([f,n])=>{
 if(!n)return null;const type=f as FillingType;const Icon=ICONS[type];
 return <div key={f} className="flex items-center gap-1 text-xs sm:text-sm font-bold text-stone-800"><span className="w-5 h-5 shrink-0"><Icon/></span><span className="truncate">{FILLING_DETAILS[type].label}</span><span className="ml-auto text-amber-900 tabular-nums">×{n}</span></div>;
 })}</div>
 </article>;
});
const CustomerQueue:React.FC<Props>=({customers})=><section className="h-full min-w-0 rounded-xl border border-amber-400 bg-[#f8e2b1] p-1.5 sm:p-2 flex flex-col gap-1 overflow-hidden" aria-label="손님 주문 목록">
 <div className="shrink-0 flex justify-between items-center px-1 text-xs sm:text-sm font-black text-amber-900"><h2>손님 · {customers.length}명</h2><span className="lg:hidden text-[10px] font-medium">옆으로 밀어 주문 확인</span></div>
 {customers.length===0?<p className="flex-1 flex items-center justify-center text-xs font-bold text-amber-800">손님을 기다리는 중...</p>:<div className="flex-1 min-h-0 flex flex-row lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto items-start lg:items-stretch pb-1">{customers.map((c,i)=><Card key={c.id} customer={c} index={i}/>)}</div>}
 </section>;
export default React.memo(CustomerQueue);
