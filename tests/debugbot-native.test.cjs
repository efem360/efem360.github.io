const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const assets=path.resolve(__dirname,'../docs/assets');
const fixture='<!doctype html><html lang="tr"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/debug-bot.css"><script defer src="/assets/debug-bot.js"></script><style>body{margin:0;background:#102030;min-height:220vh;color:white}header{height:60px}main{padding:20px}h1{font-size:20px}</style></head><body><header>Controlled mascot fixture</header><main><section><h1>Local test only</h1></section></main></body></html>';
const mime={'.css':'text/css','.js':'application/javascript','.json':'application/json','.webp':'image/webp'};
async function serve(){const server=http.createServer(async(req,res)=>{try{if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end(fixture);}const m=req.url.match(/^\/assets\/(debug-bot(?:-extra|-devices|-locales)?\.(?:css|js|json|webp))$/);if(!m)throw Error('not found');const file=path.join(assets,m[1]);res.writeHead(200,{'Content-Type':mime[path.extname(file)]});res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));return {server,origin:`http://127.0.0.1:${server.address().port}`};}
async function sample(page){return page.evaluate(()=>{const b=document.querySelector('.debugbot-shell'),sprite=b.querySelector('.debugbot-sprite'),r=b.getBoundingClientRect(),style=getComputedStyle(sprite);return {x:r.left,y:r.top,w:r.width,h:r.height,walking:b.classList.contains('walking'),pose:b.dataset.pose,frame:style.backgroundPosition,animation:style.animationName,mirror:style.transform};});}
async function controlled(browser,origin,options){const ctx=await browser.newContext(options);await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const page=await ctx.newPage();await page.goto(origin);await page.locator('.debugbot-shell:not([hidden])').waitFor({timeout:8000});return {ctx,page};}
test('real Chromium locally renders both foot frames, horizontal walking, interaction and reduced motion',async()=>{
 const {server,origin}=await serve();let browser;
 try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-background-networking']});
  for(const mobile of [false,true]){
   const viewport=mobile?{width:390,height:844}:{width:1200,height:800};const {ctx,page}=await controlled(browser,origin,{viewport,isMobile:mobile,hasTouch:mobile});
   try{await page.locator('.debugbot-shell.walking').waitFor({timeout:8000});const frames=[];for(let i=0;i<7;i++){frames.push(await sample(page));await page.waitForTimeout(55);}const walking=frames.filter(x=>x.walking);
    assert.ok(walking.length>=4);assert.ok(Math.max(...walking.map(x=>x.x))-Math.min(...walking.map(x=>x.x))>15);assert.ok(Math.max(...walking.map(x=>x.y))-Math.min(...walking.map(x=>x.y))<=1);assert.ok(new Set(walking.map(x=>x.frame)).size>=2);assert.ok(walking.every(x=>x.animation==='debugbot-footsteps'&&x.x>=4&&x.x+x.w<=viewport.width-4));
    await page.waitForFunction(()=>!document.querySelector('.debugbot-shell').classList.contains('walking'),{},{timeout:16000});
    const bot=page.locator('.debugbot-toggle');await bot.click();await page.locator('.debugbot-panel:not([hidden])').waitFor({timeout:5000});assert.equal(await bot.getAttribute('aria-expanded'),'true');await page.keyboard.press('Escape');await page.locator('.debugbot-panel').waitFor({state:'hidden'});assert.equal(await bot.getAttribute('aria-expanded'),'false');
    if(!mobile){const before=await sample(page),dx=before.x>viewport.width/2?-45:45;await page.mouse.move(before.x+before.w/2,before.y+before.h/2);await page.mouse.down();await page.mouse.move(before.x+before.w/2+dx,before.y+before.h/2,{steps:5});await page.mouse.up();const after=await sample(page);assert.ok(Math.abs(after.x-before.x)>=30);assert.ok(Math.abs(after.y-before.y)<=1);assert.equal(await bot.getAttribute('aria-expanded'),'false');}
    await page.evaluate(()=>window.scrollTo(0,200));await page.waitForTimeout(350);const afterScroll=await sample(page);assert.ok(afterScroll.y>=4&&afterScroll.y+afterScroll.h<=viewport.height-4);console.log(`${mobile?'mobile':'desktop'} native PASS: both foot frames, ground walking, panel, scroll${mobile?'':' and pointer drag'}`);
   }finally{await ctx.close();}
  }
  const {ctx,page}=await controlled(browser,origin,{viewport:{width:390,height:844},reducedMotion:'reduce'});try{const a=await sample(page);await page.waitForTimeout(1100);const b=await sample(page);assert.equal(a.x,b.x);assert.equal(a.y,b.y);assert.equal(b.walking,false);assert.equal(b.animation,'none');console.log('reduced-motion native PASS: no movement/animation');}finally{await ctx.close();}
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
});
