
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
await mkdir('test-results',{recursive:true});
try{
 for(const viewport of [{width:1280,height:800},{width:1024,height:768},{width:390,height:844}]){
   const context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:viewport.width<=1024,isMobile:viewport.width<500,serviceWorkers:'allow'});
   const page=await context.newPage();const errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.addInitScript(()=>{localStorage.setItem('bungeoppangJangsaTutorialSeen','true');sessionStorage.setItem('dailySpecialSeen_day1','true');});
   // Android/browser audio denial must not interrupt selection.
   if(viewport.width<500)await page.addInitScript(()=>{
     const denied=function(){throw new Error('Simulated audio permission denial');};
     Object.defineProperty(window,'AudioContext',{value:denied,configurable:true});
     Object.defineProperty(window,'webkitAudioContext',{value:denied,configurable:true});
   });
   await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
   await page.getByRole('button',{name:'장사 시작!'}).click();
   const grill=page.getByRole('region',{name:'3D 조리 화면'});
   await grill.waitFor({timeout:30000});
   await grill.locator('canvas').waitFor({timeout:30000});
   const canvas=grill.locator('canvas');
   await page.waitForFunction(()=>!!document.querySelector('canvas[data-mold-centers]'));
   const centers=JSON.parse(await canvas.getAttribute('data-mold-centers'));
   assert.ok(centers.every(p=>p.x>0&&p.x<1&&p.y>0&&p.y<1),'Every grill slot fits inside canvas');
   const box=await canvas.boundingBox();
   assert.ok(await page.locator('[data-build=v5]').isVisible());
   for(let i=0;i<centers.length;i++){
     const target=grill.locator('[data-mold-hit="'+i+'"]');
     const rect=await target.boundingBox();assert.ok(rect&&rect.width>0&&rect.height>0);
     const x=box.x+box.width*centers[i].x,y=box.y+box.height*centers[i].y;
     assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-mold-hit]')?.getAttribute('data-mold-hit'),{x,y}),String(i));
     if(viewport.width<=1024)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
     const dialog=page.getByRole('dialog',{name:'속 재료 선택'});
     await dialog.waitFor();
     assert.ok(await dialog.getByText((i+1)+'번 틀',{exact:false}).isVisible());
     await dialog.getByRole('button',{name:'취소',exact:true}).click();
     await dialog.waitFor({state:'detached'});
   }
   if(viewport.width<=1024)await grill.locator('[data-mold-hit="0"]').tap();else await grill.locator('[data-mold-hit="0"]').click();
   await page.getByRole('dialog').waitFor();
   const chooser=page.getByRole('dialog',{name:'속 재료 선택'});
   await chooser.waitFor();
   await chooser.getByRole('button',{name:'팥',exact:true}).click();
   await chooser.waitFor({state:'detached'});
   await grill.getByRole('button',{name:/^1번 틀.*팥.*굽는 중/}).waitFor();
   await page.screenshot({path:'test-results/cooking-'+viewport.width+'.png',fullPage:true});
   await grill.getByRole('button',{name:/^1번 틀.*다 됐어요/}).waitFor({timeout:20000});
   await grill.getByRole('button',{name:/^1번 틀.*다 됐어요/}).click();
   await grill.getByRole('button',{name:/^1번 틀.*빈 틀$/}).waitFor();
   await page.getByText('준비된 붕어빵',{exact:true}).waitFor();
   assert.ok(await page.getByRole('region',{name:'손님 주문 목록'}).isVisible());
   await page.getByRole('button',{name:'기존 2D',exact:true}).click();
   await grill.waitFor({state:'detached'});
   await page.getByRole('button',{name:'3D 가게',exact:true}).click();
   await grill.locator('canvas').waitFor({timeout:30000});
   await page.screenshot({path:'test-results/3d-'+viewport.width+'.png',fullPage:true});
   // Verify precache and offline navigation on the built application.
   await page.evaluate(()=>navigator.serviceWorker.ready);
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000}).catch(async()=>{await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);});
   await context.setOffline(true);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.getByRole('button',{name:'장사 시작!'}).waitFor({timeout:20000});
   await page.getByRole('button',{name:'장사 시작!'}).click();
   await page.getByRole('region',{name:'3D 조리 화면'}).locator('canvas').waitFor({timeout:30000});
   // Exercise repeated openings, cancel, all flavor buttons, and touchscreen clicks offline.
   const region=page.getByRole('region',{name:'3D 조리 화면'});
   const names=['팥','슈크림','피자','고구마','초콜릿','딸기','블루베리','벌꿀'];
   for(const name of names){
     await page.getByRole('button',{name:/전체 청소/}).click();
     const emptySlot=region.locator('[data-mold-hit="0"]');
     if(viewport.width<=1024)await emptySlot.tap();else await emptySlot.click();
     await chooser.waitFor();
     assert.equal(await chooser.getByRole('button').count(),9);
     // A backdrop click must not dismiss a pending selection.
     await page.mouse.click(1,1);
     await chooser.waitFor();
     const flavor=chooser.getByRole('button',{name,exact:true});
     if(viewport.width<500)await flavor.tap();else await flavor.click();
     await chooser.waitFor({state:'detached'});
     await region.getByRole('button',{name:new RegExp('^1번 틀.*'+name+'.*굽는 중')}).waitFor();
   }
   await page.getByRole('button',{name:/전체 청소/}).click();
   await region.getByRole('button',{name:/^1번 틀.*빈 틀$/}).click();
   await chooser.getByRole('button',{name:'취소',exact:true}).click();
   await chooser.waitFor({state:'detached'});
   await region.getByRole('button',{name:/^1번 틀.*빈 틀$/}).waitFor();
   await page.screenshot({path:'test-results/offline-'+viewport.width+'.png',fullPage:true});
   assert.deepEqual(errors,[],'Uncaught browser exceptions');
   console.log('PASS',viewport.width,'cooking, view toggle, offline restart');
   await context.close();
 }
}finally{await browser.close();}
