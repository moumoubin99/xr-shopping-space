const {chromium}=require('playwright');
const {pathToFileURL}=require('url'),fs=require('fs'),path=require('path');process.chdir(path.dirname(__dirname));
module.exports=async function(fn,opts={}){
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,downloadsPath:path.resolve('check/downloads'),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking','--disable-extensions']});
try{const page=await browser.newPage({acceptDownloads:true,viewport:{width:opts.w||1360,height:opts.h||850}});page.setDefaultTimeout(50000);
page.on('pageerror',e=>console.log('ERROR',String(e).slice(0,220),String(e.stack).slice(0,300)));page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,250))});
if(opts.init)await opts.init(page);
await page.goto(pathToFileURL(opts.path||'docs/index.html').href,{timeout:60000});await page.waitForFunction(()=>window.shopDemo,null,{polling:100,timeout:48000});
const go=id=>page.evaluate(id=>shopDemo.action(id),id),sleep=n=>page.waitForTimeout(n);
const shot=async(n,t=600)=>{await sleep(t);await page.screenshot({path:'check/'+n+'.jpg',quality:91})};
await fn({p:page,go,shot,sleep})
}finally{await browser.close()}}
