
import React from 'react';
import {DailySpecial} from '../types';
interface HeaderProps{day:number;timeLeft:number;revenue:number;goal:number;dailySpecial:DailySpecial|null}
const Header:React.FC<HeaderProps>=({day,timeLeft,revenue,goal,dailySpecial})=>{
 const time=Math.floor(timeLeft/60).toString().padStart(2,'0')+':'+(timeLeft%60).toString().padStart(2,'0');
 const pct=goal>0?Math.max(0,Math.min(100,revenue/goal*100)):0;
 return <header className="shrink-0 rounded-xl border-2 border-amber-950 bg-gradient-to-br from-[#713f28] to-[#9b5428] p-2 sm:px-4 sm:py-2 text-white shadow-md">
 <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
 <div className="flex items-baseline gap-3 font-black text-xl sm:text-2xl"><span>{day}일차</span><span className={'tabular-nums '+(timeLeft<=10?'text-red-200':'text-yellow-200')}>{time}</span></div>
 <div className="flex min-w-[145px] max-w-[460px] flex-1 flex-col gap-0.5">
 <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm font-bold"><span>매출 <b className="text-lg sm:text-xl tabular-nums text-white">₩{revenue.toLocaleString()}</b></span><span className="text-amber-100">목표 ₩{goal.toLocaleString()}</span></div>
 <div role="progressbar" aria-label="매출 목표" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className="h-2.5 sm:h-3 overflow-hidden rounded-full bg-[#49291e]"><div className="h-full bg-gradient-to-r from-yellow-300 to-emerald-400 rounded-full transition-all" style={{width:pct+'%'}}/></div>
 </div>
 {dailySpecial&&<div className="w-full lg:w-auto max-w-full text-center text-xs sm:text-sm font-black text-amber-950 bg-amber-200 rounded-lg px-2 py-1">오늘의 혜택 · {dailySpecial.description}</div>}
 </div>
 </header>;
};
export default React.memo(Header);
