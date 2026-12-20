
import React,{useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {FillingType} from '../types';
import {ICONS,FILLING_DETAILS} from '../constants';
interface Props{isOpen:boolean;moldId:number|null;onSelect:(filling:FillingType)=>void;onClose:()=>void}
const FillingSelectionModal:React.FC<Props>=({isOpen,moldId,onSelect,onClose})=>{
 const chosen=useRef(false);
 const previousFocus=useRef<HTMLElement|null>(null);
 const dialog=useRef<HTMLDivElement>(null);
 const closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{
   if(!isOpen)return;
   chosen.current=false;
   previousFocus.current=document.activeElement as HTMLElement|null;
   const onKey=(e:KeyboardEvent)=>{
     if(e.key==='Escape'){e.preventDefault();closeRef.current();}
     if(e.key==='Tab'){
       const buttons=dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
       if(!buttons?.length)return;
       const first=buttons[0],last=buttons[buttons.length-1],active=document.activeElement;
       if(e.shiftKey&&(active===first||!dialog.current?.contains(active))){e.preventDefault();last.focus();}
       else if(!e.shiftKey&&(active===last||!dialog.current?.contains(active))){e.preventDefault();first.focus();}
     }
   };
   document.addEventListener('keydown',onKey);
   dialog.current?.focus({preventScroll:true});
   return()=>{document.removeEventListener('keydown',onKey);if(previousFocus.current?.isConnected)previousFocus.current.focus({preventScroll:true});};
 },[isOpen,moldId]);
 if(!isOpen)return null;
 return createPortal(
 <div className="fixed inset-0 z-[1000] bg-black/50 flex items-center justify-center p-2 sm:p-4" style={{touchAction:'manipulation'}} onClick={e=>e.stopPropagation()}>
   <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="filling-title" tabIndex={-1} className="w-full max-w-xl max-h-[92dvh] overflow-y-auto bg-white rounded-[24px] shadow-2xl border-4 border-amber-300 p-3 sm:p-5 outline-none">
     <h2 id="filling-title" className="text-center text-lg sm:text-2xl font-black text-amber-900 mb-1">속 재료 선택</h2>
     <p className="text-center text-sm font-bold text-amber-800 mb-3">{moldId!==null?(moldId+1)+'번 틀 · 원하는 붕어빵 종류를 눌러 주세요.':'원하는 붕어빵 종류를 눌러 주세요.'}</p>
     <div className="grid grid-cols-4 gap-2">
       {Object.values(FillingType).map(f=>{
         const Icon=ICONS[f],detail=FILLING_DETAILS[f];
         return <button key={f} type="button" aria-label={detail.label} onClick={e=>{e.stopPropagation();if(chosen.current)return;chosen.current=true;onSelect(f);}}
           className="min-h-[76px] sm:min-h-[92px] flex flex-col items-center justify-center gap-1 p-1.5 rounded-xl border-2 border-amber-200 bg-amber-50 hover:border-orange-500 active:bg-amber-200 focus-visible:ring-4 focus-visible:ring-orange-400 touch-manipulation">
           <span className="w-9 h-9 sm:w-12 sm:h-12 pointer-events-none"><Icon/></span>
           <span className={'font-black text-xs sm:text-sm text-center break-keep pointer-events-none '+detail.textColor}>{detail.label}</span>
         </button>;
       })}
     </div>
     <button type="button" onClick={e=>{e.stopPropagation();onClose();}} className="mt-3 min-h-[44px] w-full py-2 bg-stone-100 text-stone-700 font-black rounded-xl text-sm touch-manipulation">취소</button>
   </div>
 </div>,document.body);
};
export default FillingSelectionModal;
