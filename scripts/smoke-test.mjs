
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
await mkdir('test-results',{recursive:true});
try{
 for(const viewport of [{width:1280,height:800},{width:1024,height:768},{width:390,height:844}]){
   const context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:viewport.width<500,serviceWorkers:'allow'});
   const page=await context.newPage();const errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.addInitScript(()=>{localStorage.setItem('bungeoppangJangsaTutorialSeen','true');sessionStorage.setItem('dailySpecialSeen_day1','true');});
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
   await canvas.click({position:{x:box.width*centers[0].x,y:box.height*centers[0].y}});
   await page.getByRole('dialog').waitFor();
   await page.getByRole('dialog').getByText('팥',{exact:true}).click();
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
   await page.screenshot({path:'test-results/offline-'+viewport.width+'.png',fullPage:true});
   assert.deepEqual(errors,[],'Uncaught browser exceptions');
   console.log('PASS',viewport.width,'cooking, view toggle, offline restart');
   await context.close();
 }
}finally{await browser.close();}
