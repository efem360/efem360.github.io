const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const props=new Map(),nonces=new Map();
const O={getProperty:k=>props.get(k),getProperties:()=>Object.fromEntries(props),setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)};
const sandbox={Utilities:{DigestAlgorithm:{SHA_256:'sha'},Charset:{UTF_8:'utf8'},computeDigest:(_,s)=>[...crypto.createHash('sha256').update(s).digest()],computeHmacSha256Signature:(s,k)=>[...crypto.createHmac('sha256',k).update(s).digest()]},PropertiesService:{getScriptProperties:()=>O},ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},CacheService:{getScriptCache:()=>({get:k=>nonces.get(k),put:(k,v)=>nonces.set(k,v)})},console};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(__dirname+'/Code.gs','utf8'),sandbox);
const link='https://drive.google.com/file/d/TESTonly1234567890123/view?usp=sharing';
const second='https://drive.google.com/file/d/TESTonly1234567890124/view';
const cv=['tr','Test CV',link,true,'kemal','Test name',''],doc=['Test document',second,true,'','Description'];
const rows=(c,d)=>sandbox.parseRows(c,d);
assert.equal(rows([cv],[doc]).length,2);
assert.equal(rows([[...cv.slice(0,3),false,...cv.slice(4)]],[doc]).length,1);
assert.equal(rows([cv],[[doc[0],'',true,'pdf','']]).length,1);
assert.equal(rows([cv,cv],[]).length,0);
assert.equal(rows([],[['Invalid','https://example.org/file',true,'pdf','']]).length,0);
assert.equal(sandbox.doGet({parameter:{op:'source',id:'0'.repeat(32)}}).ok,false);
assert.equal(sandbox.doPost({postData:{contents:JSON.stringify({op:'source'})}}).ok,false);
let secret='a'.repeat(64);props.set('PORTFOLIO_WORKER_SECRET',secret);
const ts=Math.floor(Date.now()/1000),nonce='a'.repeat(32),data=JSON.stringify({op:'work'}),mac=crypto.createHmac('sha256',secret).update(ts+'\n'+nonce+'\n'+data).digest('hex');
const e={postData:{contents:JSON.stringify({ts,nonce,data,mac})}};
assert.equal(sandbox.verifyEnvelope(e).op,'work');
assert.throws(()=>sandbox.verifyEnvelope(e));
const pub=sandbox.publicRow(rows([cv],[])[0]);assert(!JSON.stringify(pub).includes('drive.google.com'));assert(!('link' in pub));
console.log('PASS: activation, deletion, duplicates, invalid links, public raw request denied, HMAC and replay guard, metadata redaction');

// Badge refresh is a single globally claimed attempt per rolling 24-hour window.
const DAY=24*60*60*1000;
props.delete('BADGE_META');props.delete('BADGE_ATTEMPT_AT');
assert.equal(sandbox.badgeDue(),true);assert.equal(sandbox.claimBadgeRefresh(),true);
assert.equal(sandbox.claimBadgeRefresh(),false);assert.equal(sandbox.badgeDue(),false);
props.set('BADGE_ATTEMPT_AT',String(Date.now()-DAY-1000));assert.equal(sandbox.badgeDue(),true);
props.set('BADGE_META',JSON.stringify({at:Date.now()-60*60*1000}));assert.equal(sandbox.claimBadgeRefresh(),false);
props.set('BADGE_META',JSON.stringify({at:Date.now()-DAY-1000}));assert.equal(sandbox.claimBadgeRefresh(),true);
console.log('PASS: daily badge attempt guard including render workers and existing successful badge data');

// Bundle reads the same raster bytes, checks the source before and after, and
// falls back without reading blobs if the bounded response would be too large.
{
 const id='f'.repeat(32),version='b'.repeat(24),folder='private-render-folder';
 const source={id,version},ready={folder,version,pages:3,width:1000,height:1400};
 const raster=n=>Buffer.from('RIFF1234WEBP'+n);
 let reads=0,checks=0,sourceActive=true,failRecheck=false,folderMatches=true,bytesOverride,reportedSize,changedReady=false;
 sandbox.Utilities.base64Encode=bytes=>Buffer.from(bytes).toString('base64');
 sandbox.activeSource=(requested,ver)=>{checks++;if(requested!==id||!sourceActive||ver&&(ver!==version||failRecheck))throw Error('inactive');return source};
 sandbox.manifest=()=>ready;
 sandbox.checkedFolder=()=>({getName:()=>folderMatches?'pv-'+id+'-'+version+'-'+'a'.repeat(24):'pv-'+'0'.repeat(32)+'-'+version+'-'+'a'.repeat(24)});
 sandbox.readReady=()=>changedReady?{...ready,folder:'new-version-folder'}:ready;
 sandbox.singleFile=(_,name)=>{let n=Number(name.match(/page-(\d+)\.webp/)[1]);const bytes=bytesOverride||raster(n);return {getMimeType:()=> 'image/webp',getSize:()=>reportedSize??bytes.length,getBlob:()=>{reads++;return {getBytes:()=>[...bytes]}}}};
 const get=()=>sandbox.doGet({parameter:{op:'bundle',id}});
 const data=get();
 assert.equal(data.ok,true);assert.equal(data.mode,'bundle');assert.equal(data.manifest.pages,3);
 assert.deepEqual(data.pages.map(p=>p.n),[1,2,3]);
 assert(data.pages.every(p=>Buffer.from(p.data,'base64').equals(raster(p.n))));
 assert.equal(reads,3);assert.equal(checks,2);assert(!JSON.stringify(data).includes(folder));
 reportedSize=4*1024*1024;reads=0;assert.equal(get().mode,'individual');assert.equal(reads,0);
 reportedSize=undefined;ready.pages=17;assert.equal(get().mode,'individual');assert.equal(reads,0);
 ready.pages=3;bytesOverride=Buffer.from('%PDF-1.7 no raster');assert.equal(get().ok,false);bytesOverride=undefined;
 folderMatches=false;assert.equal(get().ok,false);folderMatches=true;
 failRecheck=true;assert.equal(get().ok,false);failRecheck=false;
 changedReady=true;assert.equal(get().ok,false);changedReady=false;
 sourceActive=false;reads=0;assert.equal(get().ok,false);assert.equal(reads,0);
}
console.log('PASS: bundle exact bytes/order, no source metadata, bounded fallback, private folder binding, final source and render-version recheck');

// Badge date preservation must not reuse a lower-tier unlock date.
{
 let saved;
 sandbox.badgeData=()=>saved||{schemaVersion:1,github:null,google:null};
 const file={getId:()=>'badge-fixture',setContent:x=>{saved=JSON.parse(x)}};
 sandbox.privateRoot=()=>({getFilesByName:()=>({hasNext:()=>false}),createFile:(_name,contents)=>{saved=JSON.parse(contents);return file}});
 sandbox.MimeType={PLAIN_TEXT:'text/plain'};
 const badge={platform:'github',id:'pull-shark',title:'Pull Shark · x2',image:'https://github.githubassets.com/assets/pull-shark.png',tier:'x2',earnedDate:'2026-12-09'};
 sandbox.commitBadges({github:[badge]});assert.equal(saved.github[0].earnedDate,'2026-12-09');
 sandbox.commitBadges({github:[{...badge,earnedDate:'2026-02-30'}]});assert.equal(saved.github[0].earnedDate,'2026-12-09');
 sandbox.commitBadges({github:[{...badge,title:'Pull Shark · x3',tier:'x3',earnedDate:null}]});assert(!('earnedDate' in saved.github[0]));
 sandbox.commitBadges({github:[{...badge,title:'Pull Shark · x3',tier:'x3',earnedDate:'2027-01-01'}]});assert.equal(saved.github[0].earnedDate,'2027-01-01');
}
console.log('PASS: verified badge dates retain only same-tier history; invalid and stale-tier dates rejected');

// Combined route opening uses the public active catalogue and exact same raster
// path, with a single active-source recheck just before publishing the bytes.
{
 const id='c'.repeat(32),version='b'.repeat(24),folder='private-render-folder';
 const source={id,version,kind:'cv',personId:'kemal',language:'tr',title:'Test CV',displayName:'Test name',description:'https://drive.google.com/private-reference',link:{file:'private-source-file'},f:{secret:'no-raw-object'}};
 const another={...source,id:'d'.repeat(32),personId:'other',language:'en',title:'Other CV'};
 const certificate={id:'e'.repeat(32),version,kind:'document',title:'Certificate',description:'Test',link:{file:'another-private-file'}};
 const ready={folder,version,pages:3,width:1000,height:1400};
 const raster=n=>Buffer.from('RIFF1234WEBP'+n);
 let catalogueReads=0,rechecks=0,pageReads=0,active=[source,another,certificate],sourceActive=true,changedReady=false,oversize=false,badPage=false,badFolder=false;
 sandbox.listActive=()=>{catalogueReads++;return active};
 sandbox.activeSource=(requested,ver)=>{rechecks++;if(requested!==id||ver!==version||!sourceActive)throw Error('inactive');return source};
 sandbox.manifest=()=>ready;
 sandbox.readReady=()=>changedReady?{...ready,folder:'changed-folder'}:ready;
 sandbox.checkedFolder=()=>({getName:()=>badFolder?'pv-'+'9'.repeat(32)+'-'+version+'-'+'a'.repeat(24):'pv-'+id+'-'+version+'-'+'a'.repeat(24)});
 sandbox.singleFile=(_,name)=>{const n=Number(name.match(/page-(\d+)\.webp/)[1]),bytes=badPage?Buffer.from('%PDF-1.7'):raster(n);return {getMimeType:()=> 'image/webp',getSize:()=>oversize?4*1024*1024:bytes.length,getBlob:()=>{pageReads++;return {getBytes:()=>[...bytes]}}}};
 sandbox.Utilities.base64Encode=bytes=>Buffer.from(bytes).toString('base64');
 const open=(personId='kemal',lang='tr')=>sandbox.doGet({parameter:{op:'open',personId,lang}});
 const result=open();
 assert.equal(result.ok,true);assert.equal(result.mode,'bundle');assert.equal(result.id,id);
 assert.equal(catalogueReads,1);assert.equal(rechecks,1);assert.equal(pageReads,3);
 assert.equal(result.catalog.schemaVersion,3);assert.equal(result.catalog.cvs.length,2);assert.equal(result.catalog.certificates.length,1);
 assert.equal(result.catalog.cvs[0].description,'[link]');
 for(let i=0;i<result.pages.length;i++)assert(Buffer.from(result.pages[i].data,'base64').equals(raster(i+1)));
 const serialized=JSON.stringify(result);
 for(const secret of [folder,'private-source-file','another-private-file','no-raw-object','drive.google.com','"f":','"version":','"link":'])assert(!serialized.includes(secret));
 pageReads=0;const absent=open('kemal','en');assert.equal(absent.mode,'not-found');assert(!('pages' in absent));assert(!('id' in absent));assert.equal(pageReads,0);
 const before=catalogueReads;
 for(const args of [['../../','tr'],['kemal','x'],['KEMAL','tr'],['kemal','tr/../en'],['', 'tr']])assert.equal(open(...args).ok,false);
 assert.equal(catalogueReads,before);assert.equal(pageReads,0);
 active=[source,{...source,id:'f'.repeat(32)}];assert.equal(open().ok,false);assert.equal(pageReads,0);
 active=[source,another,certificate];
 oversize=true;const large=open();assert.equal(large.mode,'individual');assert(!('pages' in large));assert.equal(pageReads,0);oversize=false;
 sourceActive=false;assert.equal(open().ok,false);sourceActive=true;
 changedReady=true;assert.equal(open().ok,false);changedReady=false;
 badFolder=true;assert.equal(open().ok,false);badFolder=false;
 badPage=true;assert.equal(open().ok,false);badPage=false;
 active=Array.from({length:501},(_,i)=>({...source,personId:'person'+i}));assert.equal(open('person1','tr').ok,false);
}
console.log('PASS: one-request exact bundled bytes, sanitized complete catalogue, strict route/no-match/duplicate handling, limits and final source/render recheck');

for(const [label,expected] of [['Teknik belge','technical'],['Katılım belgesi','participation'],['Sertifika','certificate'],['Onur belgesi','honor'],['Diğer belge','other'],['', 'other'],['__proto__','other']]){
 const r=rows([],[[...doc,label]])[0];assert.equal(r.category,expected);const legacy=sandbox.publicCatalogue([r]);assert.equal('category' in legacy.certificates[0],false);const modern=sandbox.publicCatalogue([r],true);assert.equal(modern.certificates[0].category,expected);assert(!JSON.stringify(modern).includes('drive.google.com'));
}
console.log('PASS: document category allowlist, legacy catalogue unchanged, no private link');

const institution=sandbox.registryRows([['1','Atatürk Üniversitesi','https://efem360.github.io/assets/badges/institutions/1.webp',true],['2','Not public','secret',false],['other-2','Diğer 2 – Teknik','Hazır tasarım',true]]);
const source=rows([],[[...doc,'Onur belgesi','Atatürk Üniversitesi']])[0];
assert.equal(sandbox.publicCatalogue([source],true,institution).certificates[0].icon.src,'/assets/badges/institutions/1.webp');
assert.equal(sandbox.publicCatalogue([source]).certificates[0].icon,undefined);
assert.equal(institution.has('Not public'),false);
assert.equal(sandbox.registryRows([['1','A','x',true],['1','B','x',true]]).size,0);
console.log('PASS: named registry, published only, duplicate codes excluded, no legacy changes');
