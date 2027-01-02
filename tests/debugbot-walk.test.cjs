const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('docs/assets/debug-bot.js','utf8');
const css=fs.readFileSync('docs/assets/debug-bot.css','utf8');
const motion=source.slice(source.indexOf('  function stopWalk()'),source.indexOf('  function preloadPoses()'));
const geometry=source.slice(source.indexOf('  function within('),source.indexOf('  function placeSpeech('));
function fixture({width=1200,height=800,x=500,y=640,size=76,hidden=false,obstacles=[],targets=[],reduced=false,modeValue='active',goal=0}={}){
 let pos={x,y},nextTimer=0;const timers=new Map(),classes=new Set(['no-travel']),properties=new Map();
 function element(initial){return {hidden:initial,dataset:{pose:'idle'},style:{get transform(){return properties.get('transform')},set transform(v){const m=v.match(/translate3d\(([-\d.]+)px,([-\d.]+)px,0\)/);if(m)pos={x:Number(m[1]),y:Number(m[2])};properties.set('transform',v)},setProperty:(k,v)=>properties.set(k,v),removeProperty:k=>properties.delete(k)},classList:{add:(...a)=>a.forEach(t=>classes.add(t)),remove:(...a)=>a.forEach(t=>classes.delete(t)),contains:t=>classes.has(t)},getBoundingClientRect:()=>({left:pos.x,top:pos.y,right:pos.x+size,bottom:pos.y+size,width:size,height:size})};}
 const shell=element(hidden),dock=element(true),panel={dataset:{}},bubble={hidden:true};
 const context={shell,dock,panel,bubble,innerWidth:width,innerHeight:height,media:{matches:reduced},document:{querySelector:()=>({getBoundingClientRect:()=>({bottom:70})}),querySelectorAll:selector=>selector==='main>section'?[]:targets.map(r=>({hidden:false,getClientRects:()=>[r],getBoundingClientRect:()=>r}))},getComputedStyle:()=>({visibility:'visible',getPropertyValue:()=>`${size}px`}),blockers:()=>obstacles,schedule:()=>{},resumeRoaming:()=>{},setTimeout:(fn,ms)=>{timers.set(++nextTimer,{fn,ms});return nextTimer},clearTimeout:id=>timers.delete(id),modeValue,goal};
 vm.createContext(context);vm.runInContext(`let mode=modeValue,goalIndex=goal,lastKnown=null,lastTravelFrom=null,walkTimer=0,timer=0,bubbleTimer=0,sequenceTimer=0,speechUntil=0,catchupTimer=0,open=false,scrolling=false,pressState=null;\n${motion}\n${geometry}\nglobalThis.choose=choosePosition;globalThis.duration=walkDuration;globalThis.freeze=freeze;globalThis.safePath=pathSafe;`,context);
 return {context,shell,classes,properties,timers,position:()=>pos,choose:(moving,catchup)=>context.choose(moving,catchup)};
}
test('desktop walks a two-dimensional ground route with distance-matched foot timing',()=>{
 const f=fixture();const p=f.choose(true,false);assert.equal(p.travel,true);assert.equal(p.flight,false);assert.notEqual(p.y,640);assert.equal(p.duration,f.context.duration(500,p.x,105,640,p.y));assert.ok(['walk-left','walk-right'].includes(f.shell.dataset.pose));assert.ok(f.classes.has('walking'));assert.ok(!f.classes.has('flying'));assert.equal(f.properties.get('--walk-duration'),`${p.duration}ms`);const gait=[...f.timers.values()].find(t=>t.ms===p.duration+40);assert.ok(gait);gait.fn();assert.ok(!f.classes.has('walking'));
});
test('mobile ground route varies vertically while staying inside the viewport',()=>{
 const f=fixture({width:390,height:844,x:48,y:730,size:59,goal:1});const p=f.choose(true,false);assert.equal(p.travel,true);assert.notEqual(p.y,730);assert.ok(p.x>=4&&p.x+59<=386&&p.y>=4&&p.y+59<=840);assert.equal(p.flight,false);
});
test('two-dimensional ground path avoids real interactive blockers',()=>{
 const obstacles=[{left:400,right:480,top:630,bottom:740}];const f=fixture({x:600,y:640,obstacles});const p=f.choose(true,false);if(p.travel)assert.ok(f.context.safePath(600,640,p.x,p.y,76,obstacles,true));assert.equal(p.flight,false);
});
test('patrol visits varied meaningful targets without two-point oscillation',()=>{
 const target={left:700,right:850,top:350,bottom:380,width:150,height:30};const f=fixture({targets:[target]});const chosen=[];for(let i=0;i<7;i++){const p=f.choose(true,false);assert.ok(p.travel);chosen.push([p.x,p.y,p.semantic]);const t=[...f.timers.values()].find(t=>t.ms===p.duration+40);t?.fn();}assert.ok(new Set(chosen.map(x=>x.slice(0,2).join(','))).size>=5);assert.ok(new Set(chosen.map(x=>x[1])).size>=3);assert.ok(chosen.some(x=>x[2]));
});
test('initial positioning settles at the lowest safe ground line without travel',()=>{
 const f=fixture({x:-100,y:-100,hidden:true});const p=f.choose(false,false);assert.equal(p.travel,false);assert.equal(p.y,800-76-8);assert.ok(f.classes.has('no-travel'));assert.ok(!f.classes.has('walking'));
});
test('offscreen scrolling uses only the explicit, bounded catch-up flight',()=>{
 const f=fixture({x:500,y:-90});const p=f.choose(false,true);assert.equal(p.travel,true);assert.equal(p.flight,true);assert.ok(p.y>=76);assert.ok(!f.classes.has('walking'));assert.ok(f.classes.has('flying'));assert.equal(f.shell.dataset.pose,'jump');assert.ok(p.duration>=480&&p.duration<=950);const t=[...f.timers.values()].find(t=>t.ms===p.duration+40);assert.ok(t);t.fn();assert.ok(!f.classes.has('flying'));
});
test('visible ordinary placement never activates flight and reduced-motion offscreen settles',()=>{
 const f=fixture({x:500,y:640});assert.equal(f.choose(false,true).flight,false);const g=fixture({x:500,y:-90,reduced:true});assert.equal(g.choose(false,true).flight,false);assert.ok(!g.classes.has('flying'));
});
test('brief fleeing uses a faster grounded path without a flight',()=>{
 const f=fixture();const p=f.context.choose(true,false,true);assert.ok(p.travel);assert.equal(p.flight,false);assert.ok(f.classes.has('running'));assert.ok(p.duration<f.context.duration(500,p.x,105,640,p.y));
});
test('freezing a moving robot for drag stops gait and retains exact current position',()=>{
 const f=fixture();f.choose(true,false);const before=f.position();f.context.freeze();assert.deepEqual(f.position(),before);assert.ok(!f.classes.has('walking'));assert.ok(f.classes.has('no-travel'));assert.equal(f.timers.size,0);
});
test('reduced-motion mode never animates an initial placement',()=>{
 const f=fixture({x:-100,y:-100,hidden:true,reduced:true});const p=f.choose(false,false);assert.equal(p.travel,false);assert.ok(!f.classes.has('walking'));assert.ok(f.classes.has('no-travel'));
});
test('CSS alternates original two foot poses with stationary vertical baseline and rightward mirror',()=>{
 assert.match(css,/@keyframes debugbot-footsteps\{0%,49\.999%\{background-position:33\.333% 0\}50%,100%\{background-position:66\.666% 0\}\}/);
 assert.match(css,/\.debugbot-shell\.walking\[data-pose="walk-right"\] \.debugbot-sprite\{transform:scaleX\(-1\)\}/);
 assert.doesNotMatch(css,/@keyframes debugbot-run/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.debugbot-shell\.walking \.debugbot-sprite\{animation:none!important/);
});

test('borrow candidates allow only known inert decorative labels and reject interactive or arbitrary text',()=>{
 const chunk=source.slice(source.indexOf('  const borrowLabels='),source.indexOf('  function cancelBorrow()'));const ctx=vm.createContext({});vm.runInContext(chunk+'\nglobalThis.label=decorativeLabel;',ctx);const node=(text,kind,control=false,hidden=true)=>({textContent:text,closest:s=>s==='[aria-hidden="true"]'?(hidden?{}:null):(control?{}:null),matches:s=>s===kind});
 const hero='.hero-art .floating > span:last-child',number='.skill-number[aria-hidden="true"]';assert.equal(ctx.label(node('AI',hero)), 'AI');assert.equal(ctx.label(node('01',number)), '01');assert.equal(ctx.label(node('99',number)), '');assert.equal(ctx.label(node('PRIVATE VALUE',hero)), '');assert.equal(ctx.label(node('AI',hero,true)), '');assert.equal(ctx.label(node('AI','other')), '');assert.equal(ctx.label(node('AI',hero,false,false)), '');
});

test('borrow source stays in layout, excludes interactive controls and patrol has no timed return',()=>{
 assert.match(css,/\.debugbot-source-hidden\{visibility:hidden!important;pointer-events:none!important\}/);assert.doesNotMatch(css,/\.debugbot-source-hidden[^}]*display:none/);const patrol=source.slice(source.indexOf('  function patrolBorrow()'),source.indexOf('  function resumeRoaming'));assert.match(patrol,/setTimeout\(patrolBorrow,/);assert.doesNotMatch(patrol,/returnBorrow\(/);assert.match(source,/borrow\.node\.classList\.add\('debugbot-source-hidden'\)/);assert.match(source,/item\?\.node\?\.classList\.remove\('debugbot-source-hidden'\)/);
});

test('autonomous tip reading time is at least ten seconds and bounded by length',()=>{
 const part=source.slice(source.indexOf('  function readingDuration('),source.indexOf('  function dismissSpeech('));const ctx=vm.createContext({});vm.runInContext(part+'\nglobalThis.duration=readingDuration;',ctx);assert.equal(ctx.duration('Merhaba dünya!'),10000);assert.ok(ctx.duration('uzun metin '.repeat(15))>10000);assert.equal(ctx.duration('a '.repeat(1000)),22000);assert.match(source,/gap=interactive\?11:6/);assert.match(source,/overlap>=Math\.min\(12,/);
});

test('all 60 locales have 26 distinct public project facts and complete localized leads',()=>{
 const known=JSON.parse(fs.readFileSync('docs/assets/debug-bot-locales.json','utf8')),facts=JSON.parse(fs.readFileSync('docs/assets/debug-bot-facts.json','utf8'));assert.deepEqual(Object.keys(facts).sort(),Object.keys(known).sort());assert.equal(Object.keys(facts).length,60);const expected={2:'PDF',8:'Shorts',11:'SponsorBlock',12:'DeArrow',15:'Gmail',18:'Instagram',19:'Instagram',21:'Python',22:'Piper',23:'Edge TTS'};for(const [lang,lines] of Object.entries(facts)){assert.equal(lines.length,27,lang);assert.equal(new Set(lines.slice(1)).size,26,lang);assert.ok(lines.every(x=>typeof x==='string'&&x.trim()&&x.length<=85&&!/[<>]/.test(x)),lang);for(const [index,word] of Object.entries(expected))assert.ok(lines[index].includes(word),lang+' '+index);assert.match(lines[16],/YouTub/i);assert.doesNotMatch(lines.join(' '),/https?:|@|\b(?:0\.1\.\d|202[67])\b/)}assert.equal(facts.tr[0],'Bunu biliyor musun?');assert.equal(facts.tr[7],'Videoyu 5× hızlandırabilirsin.');assert.equal(facts.tr[26],'Yeni bir araç geliştiriliyor.');
});
test('shuffle uses all 26 facts exactly once and avoids the previous cycle boundary',()=>{
 const part=source.slice(source.indexOf('  const factProjects='),source.indexOf('  let factDeck='));const ctx=vm.createContext({});vm.runInContext(part+'\nglobalThis.deck=makeFactDeck;globalThis.project=projectForFact;',ctx);for(let i=0;i<20;i++){const first=ctx.deck(26,-1);assert.equal(new Set(first).size,26);assert.deepEqual(Array.from(first).sort((a,b)=>a-b),Array.from({length:26},(_,j)=>j));const second=ctx.deck(26,first[25]);assert.notEqual(second[0],first[25]);}assert.equal(ctx.project(0)[0],'gmh');assert.equal(ctx.project(6)[0],'ytmh');assert.equal(ctx.project(14)[0],'scripts');assert.equal(ctx.project(19)[0],'speech');assert.equal(ctx.project(25)[0],'instagram');
});
test('tail uses actual sprite mouth coordinates and compact three semantic blocks',()=>{
 const part=source.slice(source.indexOf('  const facePoints='),source.indexOf('  function placeSpeech('));const ctx=vm.createContext({});vm.runInContext(part+'\nglobalThis.anchor=faceAnchor;',ctx);const r={left:20,top:50,width:76,height:76};assert.equal(ctx.anchor(r,'inspect').y,50+76*93/192);assert.equal(ctx.anchor(r,'show-phone').y,50+76*71/192);assert.notEqual(ctx.anchor(r,'show-phone').y,50+76/2);assert.match(source,/if\(p.side==='below'\)return false/);assert.match(css,/max-width:min\(165px,calc\(100vw - 24px\)\)/);assert.match(source,/debugbot-fact-lead.*projectFactLabel\(fact\).*debugbot-fact-text/);
});

test('partially clipped scroll catchup walks back, fully offscreen alone flies, next action is walking',()=>{
 const f=fixture({x:500,y:-30});const p=f.choose(false,true);assert.ok(p.travel);assert.equal(p.flight,false);assert.ok(f.classes.has('walking'));assert.ok(!f.classes.has('flying'));assert.ok(p.y>=4);assert.match(source,/if\(blocked\|\|document.hidden\|\|open\)return;phase=0;/);
});

test('only four verified public repositories can be linked, Instagram remains plain text',()=>{
 const part=source.slice(source.indexOf('  const factProjects='),source.indexOf('  let factDeck='));const ctx=vm.createContext({});vm.runInContext(part+'\nglobalThis.project=projectForFact;',ctx);for(const [i,path] of [[0,'Google-Master-Hub'],[6,'YouTube-Master-Hub'],[14,'Tampermonkey-Scripts'],[19,'Turkish-Speech-Synthesizer']])assert.equal(ctx.project(i)[2],'https://github.com/efem360/'+path);assert.equal(ctx.project(25)[2],null);assert.match(source,/if\(!fact.url\)return make\('span','debugbot-fact-project'/);assert.match(source,/a.rel='noopener noreferrer'/);assert.match(css,/debugbot-fact-lead\{[^}]*color:#176052/);assert.match(css,/debugbot-fact-project\{[^}]*color:#3c2b1c/);assert.match(css,/focus-visible\{outline:2px solid #176052/);
});
test('speech hover or keyboard focus suspends reading and movement timers until release',()=>{
 const chunk=source.slice(source.indexOf('  function armSpeech('),source.indexOf('  bubble.addEventListener'));let timers=new Map(),n=0;const ctx=vm.createContext({bubble:{hidden:false},Date:{now:()=>1000},clearTimeout:k=>timers.delete(k),setTimeout:(fn,ms)=>{timers.set(++n,{fn,ms});return n},dismissSpeech:()=>{},schedule:()=>{}});vm.runInContext('let speechPaused=false,speechPointer=false,speechFocus=false,speechRemaining=0,speechUntil=11000,bubbleTimer=0,timer=0;'+chunk+'\nglobalThis.p=()=>{speechPointer=true;pauseSpeech();return [speechPaused,speechRemaining,speechUntil]};globalThis.r=()=>{speechPointer=false;resumeSpeech();return [speechPaused,speechUntil]};',ctx);assert.deepEqual(Array.from(ctx.p()),[true,10000,Infinity]);assert.equal(timers.size,0);assert.deepEqual(Array.from(ctx.r()),[false,11000]);assert.equal([...timers.values()][0].ms,10000);
});
