const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../docs');
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
async function serve(){const s=http.createServer(async(req,res)=>{try{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(p.endsWith('/'))p+='index.html';const f=path.resolve(root,'.'+p);if(!f.startsWith(root+path.sep))throw Error('bad path');const data=await fs.readFile(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data)}catch{res.writeHead(404);res.end()}});await new Promise(r=>s.listen(0,'127.0.0.1',r));return {s,origin:'http://127.0.0.1:'+s.address().port}}
const fixtures={ok:true,schemaVersion:1,google:[{platform:'google',id:'gemini-test',title:'Gemini Agent Ready',counter:1,earnedDate:'2027-01-02',description:'Controlled example',image:'https://www.gstatic.com/googledevelopers/profile/badges/test.svg'}],github:[{platform:'github',id:'pull-shark',title:'Pull Shark',tier:'x2',earnedDate:'2026-12-09',description:'Controlled example',image:'https://github.githubassets.com/assets/test.png'}]};
async function mock(ctx,origin){await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin===origin)return route.continue();const op=u.searchParams.get('op');if(op==='badges')return route.fulfill({json:fixtures,headers:{'Access-Control-Allow-Origin':'*'}});if(op==='catalog')return route.fulfill({json:{ok:true,schemaVersion:3,cvs:[],certificates:[]},headers:{'Access-Control-Allow-Origin':'*'}});if(op==='institutions')return route.fulfill({json:{ok:true,schemaVersion:1,institutions:[]},headers:{'Access-Control-Allow-Origin':'*'}});return route.abort()})}
function luminance(rgb){return rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)}
const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
test('all 60 static languages use the localized theme control, logo sources, and prepaint script',async()=>{
 let pages=['index.html'];for(const e of await fs.readdir(root,{withFileTypes:true}))if(e.isDirectory()&&e.name!=='cv'){const f=e.name+'/index.html';try{await fs.access(path.join(root,f));pages.push(f)}catch{}}
 assert.equal(pages.length,60);
 for(const f of pages){const h=await fs.readFile(path.join(root,f),'utf8');assert.equal((h.match(/class="theme-mode"/g)||[]).length,1,f);assert.match(h,/data-label="[^"]+" data-dark="[^"]+" data-system="[^"]+" data-light="[^"]+"/);assert.ok(h.indexOf('/assets/theme.js?v=')<h.indexOf('rel="stylesheet"'),f);assert.equal((h.match(/class="profile-n profile-brand profile-brand-/g)||[]).length,4,f);assert.doesNotMatch(h,/<span class="profile-n">0[1-4]<\/span>/)}
 const css=await fs.readFile(path.join(root,'assets/theme.css'),'utf8');assert.match(css,/radial-gradient\(340px/);assert.match(css,/pointer-events:none/);assert.match(css,/prefers-reduced-motion:reduce/);
 assert.ok(contrast([20,40,59],[241,246,251])>=4.5);assert.ok(contrast([66,93,114],[241,246,251])>=4.5);assert.ok(contrast([8,123,120],[255,255,255])>=4.5);
});
test('real Chromium full-page native modes and pointer; desktop and mobile in TR and EN',async()=>{
 const {s,origin}=await serve();let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-background-networking']});
 for(const lang of ['tr','en'])for(const mobile of [false,true]){
 const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile,colorScheme:'light',reducedMotion:'no-preference'});await mock(ctx,origin);await ctx.addInitScript(()=>{const samples=[];window.__themePaintSamples=samples;requestAnimationFrame(()=>samples.push(document.documentElement.dataset.theme));});const page=await ctx.newPage();
 try {
 const url=origin+(lang==='tr'?'/tr/':'/');await page.goto(url);const toggle=page.locator('.theme-mode');await toggle.waitFor();
 const read=()=>page.evaluate(()=>({mode:document.documentElement.dataset.themeMode,theme:document.documentElement.dataset.theme,bg:getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),text:getComputedStyle(document.documentElement).getPropertyValue('--text').trim()}));
 assert.deepEqual(await read(),{mode:'dark',theme:'dark',bg:'#08121f',text:'#f4f8ff'});
 assert.match(await toggle.getAttribute('aria-label'),lang==='tr'?/Koyu.*Sistemi/:/Dark.*Follow system/);
 await toggle.click();assert.equal((await read()).mode,'system');assert.equal((await read()).theme,'light');
 await page.emulateMedia({colorScheme:'dark'});await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark');
 await toggle.click();assert.equal((await read()).mode,'light');assert.equal((await read()).theme,'light');
 await page.reload();await toggle.waitFor();assert.equal((await read()).theme,'light');assert.equal((await read()).mode,'light');assert.ok((await page.evaluate(()=>window.__themePaintSamples)).every(x=>x==='light'),'no dark first animation frame after reload');
 await page.emulateMedia({colorScheme:'dark'});assert.equal((await read()).theme,'light');
 const marks=page.locator('.profile-brand img');assert.equal(await marks.count(),4);await page.waitForFunction(()=>[...document.querySelectorAll('.profile-brand img')].every(e=>e.complete&&e.naturalWidth>0));
 assert.equal(await page.locator('.profile-link').count(),4);
 const brandStyles=()=>page.locator('.profile-brand').evaluateAll(es=>es.map(e=>({bg:getComputedStyle(e).backgroundColor,border:getComputedStyle(e).borderTopColor,filter:getComputedStyle(e.querySelector('img')).filter})));
 const lightBrands=await brandStyles();assert.ok(lightBrands.every(x=>x.bg==='rgba(0, 0, 0, 0)'&&x.border==='rgba(0, 0, 0, 0)'&&x.filter==='none'));
 await toggle.click();assert.equal((await read()).theme,'dark');const darkBrands=await brandStyles();assert.ok(darkBrands.every(x=>x.bg==='rgba(0, 0, 0, 0)'&&x.border==='rgba(0, 0, 0, 0)'));assert.match(darkBrands[0].filter,/invert/);assert.equal(darkBrands[1].filter,'none');assert.equal(darkBrands[2].filter,'none');assert.match(darkBrands[3].filter,/invert/);
 await toggle.click();await toggle.click();assert.equal((await read()).theme,'light');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow');
 const section=page.locator('.profile-link').first();await section.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 if(!mobile){const b=await section.boundingBox();await page.mouse.move(b.x+25,b.y+15);await page.waitForFunction(()=>document.querySelector('.profile-link').hasAttribute('data-spot-active'));const v=await section.evaluate(e=>e.style.getPropertyValue('--spot-x'));await page.mouse.move(b.x+80,b.y+22);await page.waitForFunction(v=>document.querySelector('.profile-link').style.getPropertyValue('--spot-x')!==v,v);assert.equal(await section.evaluate(e=>getComputedStyle(e,'::after').pointerEvents),'none');await page.mouse.move(2,2);await page.waitForFunction(()=>!document.querySelector('.profile-link').hasAttribute('data-spot-active'));await page.emulateMedia({reducedMotion:'reduce'});await page.mouse.move(b.x+40,b.y+20);assert.equal(await section.evaluate(e=>getComputedStyle(e,'::after').display),'none')}else{assert.equal(await section.evaluate(e=>getComputedStyle(e,'::after').display),'none')}
 await page.locator('.profile-stat-toggle').first().click();await page.locator('.profile-stat-panel').first().waitFor({state:'visible'});await page.locator('.profile-stat-close').first().click();
 await page.locator('.language-switch summary').click();await page.locator('.language-menu').waitFor({state:'visible'});await page.locator('.language-switch summary').click();
 await page.locator('.verified-badges').waitFor({timeout:10000});assert.equal(await page.locator('.verified-badges-tab[data-filter="google"]').getAttribute('aria-pressed'),'true');
 if(mobile)await page.locator('.verified-badges-select').selectOption('github');else await page.locator('.verified-badges-tab[data-filter="github"]').click();
 await page.waitForFunction(()=>document.querySelectorAll('.verified-badge.github').length===1);await page.locator('.verified-badge.github').click();await page.locator('.verified-badge-popover.github').waitFor();await page.keyboard.press('Escape');
 assert.equal(await page.locator('.theme-mode').count(),1);
 await toggle.click();assert.equal((await read()).theme,'dark');
 await page.goto(origin+(lang==='en'?'/tr/':'/'));await page.locator('.theme-mode').waitFor();assert.equal((await read()).mode,'dark');
 console.log(lang+' '+(mobile?'mobile':'desktop')+' PASS: default dark, system change, fixed light/reload, contrast tokens, logo assets, viewport, pointer safety, badge and language/stat interactions');
 }finally{await ctx.close()}
 }
 }finally{await browser?.close();await new Promise(r=>s.close(r))}
});
