const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('@playwright/test');
const {spawn} = require('node:child_process');
async function main() {
  const preview=process.argv.includes('--preview');
  const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'dev','--hostname','127.0.0.1','--port','3013'],{cwd:path.resolve(__dirname,'..'),windowsHide:true,env:{...process.env,NEXT_DIST_DIR:'.next-locale-smoke',...(preview?{NEXT_PUBLIC_LOCAL_PREVIEW:'1',NEXT_PUBLIC_API_BASE:'/api'}:{})}});
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Development server startup timed out')),30000);
    server.stdout.on('data',data=>{if(data.toString().includes('Ready')){clearTimeout(timer);resolve();}});
    server.once('exit',code=>{clearTimeout(timer);reject(new Error('Server exited: '+code));});
  });
  const browser = await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-proxy-server']});
  const results=[];
  try {
    for(const route of (process.argv.includes('--quick')?['/membership','/profile/view']:preview?['/dashboard','/account','/profile/view','/profile/edit','/history','/membership','/pricing','/panel','/report','/reading/9001','/reports/9001']:['/', '/liuyao', '/pricing', '/account', '/analysis/start', '/terms', '/privacy'])) {
      const page=await browser.newPage();
      const errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      try {
        const response=await page.goto('http://127.0.0.1:3013'+route,{waitUntil:'domcontentloaded',timeout:60000});
        await page.waitForTimeout(preview?1500:800);
        results.push({route,status:response.status(),url:page.url(),lang:await page.locator('html').getAttribute('lang'),title:await page.title(),headings:await page.locator('h1').allTextContents(),text:(await page.locator('body').innerText()),errors});
      } catch(e) {results.push({route,error:e.message,errors});}
      await page.close();
    }
  } finally { await browser.close(); server.kill(); }
  fs.writeFileSync(path.resolve(__dirname,process.argv.includes('--quick')?'../../docs/localization-preview-check.json':preview?'../../docs/localization-preview-results.json':'../../docs/localization-browser-results.json'),JSON.stringify(results,null,2));
  console.log(JSON.stringify(results.map(({text,...r})=>r),null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
