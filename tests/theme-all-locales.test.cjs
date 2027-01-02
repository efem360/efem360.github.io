const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../docs');
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
async function serve(){const s=http.createServer(async(req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(p.endsWith('/'))p+='index.html';const f=path.resolve(root,'.'+p);if(!f.startsWith(root+path.sep))throw Error('bad path');const data=await fs.readFile(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data)}catch{res.writeHead(404);res.end()}});await new Promise(r=>s.listen(0,'127.0.0.1',r));return {s,origin:'http://127.0.0.1:'+s.address().port}}
const fixtures={ok:true,schemaVersion:1,google:[{platform:'google',id:'gemini-test',title:'Gemini Agent Ready',counter:1,earnedDate:'2027-01-02',description:'Controlled example',image:'https://www.gstatic.com/googledevelopers/profile/badges/test.svg'}],github:[{platform:'github',id:'pull-shark',title:'Pull Shark',tier:'x2',earnedDate:'2026-12-09',description:'Controlled example',image:'https://github.githubassets.com/assets/test.png'}]};
async function mock(ctx,origin){await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin===origin)return route.continue();const op=u.searchParams.get('op');if(op==='badges')return route.fulfill({json:fixtures,headers:{'Access-Control-Allow-Origin':'*'}});if(op==='catalog')return route.fulfill({json:{ok:true,schemaVersion:3,cvs:[],certificates:[]},headers:{'Access-Control-Allow-Origin':'*'}});if(op==='institutions')return route.fulfill({json:{ok:true,schemaVersion:1,institutions:[]},headers:{'Access-Control-Allow-Origin':'*'}});return route.abort()})}

const getPaths=async()=>{const paths=['/'];for(const e of await fs.readdir(root,{withFileTypes:true}))if(e.isDirectory()&&e.name!=='cv')try{await fs.access(path.join(root,e.name,'index.html'));paths.push('/'+e.name+'/')}catch{}return paths.sort()};
test('all 60 locale routes render real theme control, four brands and consistent interaction in 120 native viewport checks',async()=>{
 const {s,origin}=await serve();let browser;
 try{
  const urls=await getPaths();assert.equal(urls.length,60);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-background-networking']});
  let count=0,rtl=0;const failures=[];
  for(const mobile of [false,true]){
   const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile,colorScheme:'light',reducedMotion:'no-preference'});
   await mock(ctx,origin);const page=await ctx.newPage();
   try{
    for(const p of urls){
     try{
      await page.goto(origin+p,{waitUntil:'domcontentloaded'});const toggle=page.locator('.theme-mode');await toggle.waitFor({timeout:10000});
      const mode=()=>page.locator('html').getAttribute('data-theme-mode');
      if(await mode()!=='dark'){for(let i=0;i<3&&await mode()!=='dark';i++)await toggle.click()}
      assert.equal(await mode(),'dark');
      const labels=await toggle.evaluate(e=>[e.dataset.label,e.dataset.dark,e.dataset.system,e.dataset.light]);assert.ok(labels.every(v=>v?.length));assert.ok(new Set(labels.slice(1)).size===3);
      await toggle.click();assert.equal(await mode(),'system');assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
      await toggle.click();assert.equal(await mode(),'light');assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
      await page.waitForFunction(()=>[...document.querySelectorAll('.profile-brand img')].length===4&&[...document.querySelectorAll('.profile-brand img')].every(e=>e.complete&&e.naturalWidth>0));
      const result=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,dir:document.documentElement.dir,spot:getComputedStyle(document.querySelector('.hero-art'),'::after').display,hit:getComputedStyle(document.querySelector('.hero-art'),'::after').pointerEvents,html:document.documentElement.lang,visible:document.querySelector('.theme-mode').getBoundingClientRect().width}));
      assert.ok(result.visible>=30);assert.ok(result.width<=result.viewport+1,'overflow '+result.width+' > '+result.viewport);assert.equal(result.hit,'none');assert.equal(result.spot==='none',mobile);if(result.dir==='rtl')rtl++;
      await toggle.click();assert.equal(await mode(),'dark');count++;
     }catch(e){failures.push({route:p,device:mobile?'mobile':'desktop',error:e.message.slice(0,180)});console.log('FAIL',JSON.stringify(failures.at(-1)))}
    }
   }finally{await ctx.close()}
  }
  console.log('Native successful viewport checks:',count,'of 120; RTL successes:',rtl);
  assert.deepEqual(failures,[]);assert.equal(count,120);assert.ok(rtl>=6);
 }finally{await browser?.close();await new Promise(r=>s.close(r))}
});
