
import React,{useEffect,useState} from 'react';
type Prompt=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
export default function InstallApp(){
 const [prompt,setPrompt]=useState<Prompt|null>(()=>(window as any).__bungeoInstallPrompt||null);
 const [installed,setInstalled]=useState(()=>matchMedia('(display-mode: standalone)').matches||(navigator as any).standalone===true);
 const [help,setHelp]=useState(false);
 const [update,setUpdate]=useState<(()=>void)|null>(null);
 useEffect(()=>{
   const before=(e:Event)=>{e.preventDefault();setPrompt(e as Prompt)};
   const done=()=>{setInstalled(true);setPrompt(null)};
   const fresh=(e:Event)=>setUpdate(()=>(e as CustomEvent<()=>void>).detail);
   window.addEventListener('beforeinstallprompt',before);window.addEventListener('appinstalled',done);window.addEventListener('bungeo-update',fresh);
   const pending=(window as any).__bungeoUpdate;if(pending)setUpdate(()=>pending);
   return()=>{window.removeEventListener('beforeinstallprompt',before);window.removeEventListener('appinstalled',done);window.removeEventListener('bungeo-update',fresh)};
 },[]);
 const install=async()=>{if(!prompt){setHelp(v=>!v);return;}try{await prompt.prompt();const c=await prompt.userChoice;if(c.outcome==='accepted')setInstalled(true);}catch{setHelp(true)}finally{setPrompt(null);(window as any).__bungeoInstallPrompt=null;}};
 return <div className="absolute bottom-2 right-2 z-40 flex flex-col items-end gap-2 pointer-events-none">
 {help&&<div className="pointer-events-auto max-w-[270px] p-3 rounded-xl border bg-white shadow-xl text-sm text-amber-950"><b>홈 화면에 추가</b><p>갤럭시·크롬: 브라우저 메뉴에서 앱 설치 또는 홈 화면에 추가를 선택하세요. 아이폰·아이패드: Safari 공유 메뉴에서 홈 화면에 추가를 선택하세요.</p><button onClick={()=>setHelp(false)} className="font-bold underline">닫기</button></div>}
 <div className="flex gap-2 pointer-events-auto">{update&&<button className="px-3 py-2 rounded-full bg-emerald-700 text-white font-bold text-xs" onClick={()=>update()}>새 버전 적용</button>}{!installed&&<button className="px-3 py-2 rounded-full bg-amber-800 text-white font-bold text-xs" onClick={install}>앱 설치</button>}</div>
 </div>;
}
