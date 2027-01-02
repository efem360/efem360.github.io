const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const props=new Map(),nonces=new Map();
const O={getProperty:k=>props.get(k),getProperties:()=>Object.fromEntries(props),setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)};
const sandbox={Utilities:{DigestAlgorithm:{SHA_256:'sha'},Charset:{UTF_8:'utf8'},computeDigest:(_,s)=>[...crypto.createHash('sha256').update(s).digest()],computeHmacSha256Signature:(s,k)=>[...crypto.createHmac('sha256',k).update(s).digest()]},PropertiesService:{getScriptProperties:()=>O},ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},CacheService:{getScriptCache:()=>({get:k=>nonces.get(k),put:(k,v)=>nonces.set(k,v)})},console};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(__dirname+'/Code.gs','utf8'),sandbox);
const originalListActive=sandbox.listActive;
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
 sandbox.listActive=kind=>{catalogueReads++;assert.equal(kind,"cv");return active.filter(r=>r.kind==="cv")};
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
 assert.equal(result.catalog.schemaVersion,3);assert.equal(result.catalog.cvs.length,2);assert.equal(result.catalog.certificates.length,0);
 assert.equal(result.catalog.cvs[0].description,'[link]');
 const cachedOpen=q=>sandbox.doGet({parameter:{op:'open',personId:'kemal',lang:'tr',cache:'1',...q}});
 const initial=cachedOpen({});assert.match(initial.revision,/^[a-f0-9]{32}$/);
 const beforeCached=pageReads;const cached=cachedOpen({known:initial.revision});
 assert.equal(cached.mode,'cached');assert.equal(cached.revision,initial.revision);assert(!('pages' in cached));assert.equal(pageReads,beforeCached);
 sourceActive=false;assert.equal(cachedOpen({known:initial.revision}).ok,false);sourceActive=true;
 const changed=cachedOpen({known:'0'.repeat(32)});assert.equal(changed.mode,'bundle');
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
 // Dedicated route cover does not resolve unrelated CVs/certificates or call the full catalogue.
 active=[source,another,certificate];let routeReads=0,resolveReads=0;const oldRows=sandbox.rows,oldResolve=sandbox.resolve;
 sandbox.rows=kind=>{assert.equal(kind,'cv');routeReads++;return active.filter(r=>r.kind==='cv')};
 sandbox.resolve=r=>{resolveReads++;assert.equal(r.id,id);return r};
 const cover=(args={})=>sandbox.doGet({parameter:{op:'cover',personId:'kemal',lang:'tr',n:'1',...args}});
 pageReads=0;const beforeCatalogue=catalogueReads,first=cover();
 assert.equal(first.ok,true);assert.equal(first.mode,'cover');assert.equal(first.id,id);assert.equal(first.n,1);assert.equal(first.revision,initial.revision);
 assert.equal(routeReads,1);assert.equal(resolveReads,1);assert.equal(pageReads,1);assert.equal(catalogueReads,beforeCatalogue);assert(!('catalog' in first));
 assert(Buffer.from(first.data,'base64').equals(raster(1)));
 assert.equal(cover({n:'999'}).n,3);
 for(const q of [{n:'0'},{n:'1001'},{n:'1.2'},{n:'1e2'},{personId:'../'},{lang:'en'}])assert.equal(cover(q).ok,false);
 sourceActive=false;assert.equal(cover().ok,false);sourceActive=true;
 changedReady=true;assert.equal(cover().ok,false);changedReady=false;
 badFolder=true;assert.equal(cover().ok,false);badFolder=false;
 badPage=true;assert.equal(cover().ok,false);badPage=false;
 active=[source,{...source}];assert.equal(cover().ok,false);
 for(const secret of [folder,'private-source-file','another-private-file','no-raw-object','drive.google.com','"f":','"version":','"link":'])assert(!JSON.stringify(first).includes(secret));
 sandbox.rows=oldRows;sandbox.resolve=oldResolve;
 console.log('PASS: dedicated CV cover one active route/raster, no catalogue, clamped page, final recheck, revoked/invalid/duplicate denied');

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

// Performance gates: fresh metadata only; reject revoked/public/invalid files;
// a batch parser failure falls back to the original DriveApp checks.
{
 const privatePermissions=[{type:'user',role:'owner'},{type:'user',role:'reader'}];
 const input=Array.from({length:61},(_,i)=>({...rows([cv],[])[0],id:('0'.repeat(30)+i.toString(16).padStart(2,'0')),link:{file:'fixture-only-file-'+i},kind:i<2?'cv':'document'}));
 const sample=r=>({id:r.link.file,ownedByMe:true,trashed:false,mimeType:'application/pdf',size:'12345',modifiedTime:'2027-01-01T01:02:03.456Z',permissions:privatePermissions});
 let batchCalls=0,directCalls=0,requestedKind;
 sandbox.rows=kind=>{requestedKind=kind;return input.filter(r=>!kind||r.kind===kind)};
 sandbox.resolve=row=>{directCalls++;return {...row,mime:'application/pdf',version:'a'.repeat(24)}};
 sandbox.ScriptApp={getOAuthToken:()=> 'fixture-token'};
 sandbox.Utilities.getUuid=()=> 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
 const pack=(items,boundary='batch_test')=>items.map(([idx,status,meta])=>['--'+boundary,'Content-Type: application/http','Content-ID: <response-p'+idx+'>','','HTTP/1.1 '+status+' OK','Content-Type: application/json','',JSON.stringify(meta),''].join('\r\n')).join('')+'--'+boundary+'--\r\n';
 sandbox.UrlFetchApp={fetch:(url,opts)=>{
  batchCalls++;assert.equal(url,'https://www.googleapis.com/batch/drive/v3');assert.equal(opts.followRedirects,false);
  assert.equal(opts.headers.Authorization,'Bearer fixture-token');
  const ids=[...opts.payload.matchAll(/GET \/drive\/v3\/files\/([^?]+)\?/g)].map(x=>decodeURIComponent(x[1]));
  assert.equal(ids.length,61);assert(!opts.payload.includes('alt=media'));
  const parts=ids.map((id,i)=>[i,200,sample({link:{file:id}})]);
  return {getResponseCode:()=>200,getAllHeaders:()=>({'Content-Type':'multipart/mixed; boundary="batch_test"'}),getContentText:()=>pack(parts)};
 }};
 const data=sandbox.batchCatalogue();assert.equal(data.length,61);assert.equal(batchCalls,1);assert.equal(directCalls,0);
 assert.equal(data[0].version,sandbox.digest(input[0].link.file+':'+Date.parse(sample(input[0]).modifiedTime)+':12345').slice(0,24));
 const small=originalListActive('cv');assert.equal(requestedKind,'cv');assert.equal(small.length,2);assert.equal(directCalls,2);
 assert.equal(sandbox.metadataRow(input[0],{...sample(input[0]),permissions:[...privatePermissions,{type:'anyone',role:'reader'}]}),null);
 assert.equal(sandbox.metadataRow(input[0],{...sample(input[0]),permissions:[...privatePermissions,{type:'domain',role:'reader'}]}),null);
 assert.equal(sandbox.metadataRow(input[0],{...sample(input[0]),trashed:true}),null);
 assert.equal(sandbox.metadataRow(input[0],{...sample(input[0]),ownedByMe:false}),undefined);
 assert.equal(sandbox.metadataRow(input[0],{...sample(input[0]),id:'different'}),undefined);
 assert.equal(sandbox.metadataRow(input[0],{...sample(input[0]),permissions:[]}),undefined);
 const parsed=sandbox.parseMetadataBatch('multipart/mixed; boundary=batch_test',pack([[1,404,{}],[0,200,sample(input[0])]]),2);
 assert.equal(parsed[0].status,200);assert.equal(parsed[1].status,404);
 assert.throws(()=>sandbox.parseMetadataBatch('multipart/mixed; boundary=batch_test',pack([[0,200,{}],[0,200,{}]]),2));
 assert.throws(()=>sandbox.parseMetadataBatch('application/json','{}',1));
 sandbox.UrlFetchApp.fetch=()=>({getResponseCode:()=>403});
 directCalls=0;assert.equal(sandbox.batchCatalogue().length,61);assert.equal(directCalls,61);
}
console.log('PASS: CV scope 2/61; fresh 61-file metadata in one batch; fail-closed sharing, mismatched IDs, duplicate/incomplete/disabled API fallback');

// One preview request, not two; retain the same source, folder, byte and
// version checks before returning anything.
{
 const id='f'.repeat(32),version='b'.repeat(24),folder='fixture-folder',source={id,version,kind:'document'};
 const ready={folder,version,pages:3,width:1000,height:1400};
 let checks=0,revoked=false,changed=false,bad=false;
 sandbox.activeSource=(requested,ver,kind)=>{assert.equal(requested,id);assert.equal(kind,'document');checks++;if(ver&&revoked)throw Error('revoked');return source};
 sandbox.manifest=()=>ready;
 sandbox.checkedFolder=()=>({getName:()=> 'pv-'+id+'-'+version+'-'+'a'.repeat(24)});
 sandbox.readReady=()=>changed?{...ready,folder:'changed'}:ready;
 sandbox.singleFile=(_,name)=>{assert.equal(name,'page-0001.webp');return {getSize:()=>15,getMimeType:()=> 'image/webp',getBlob:()=>({getBytes:()=>[...Buffer.from(bad?'%PDF-1.7':'RIFF1234WEBPabc')]})}};
 sandbox.Utilities.base64Encode=bytes=>Buffer.from(bytes).toString('base64');
 const get=()=>sandbox.doGet({parameter:{op:'preview',id}});
 const result=get();assert.equal(result.ok,true);assert.equal(result.manifest.pages,3);assert.equal(checks,2);assert(!JSON.stringify(result).includes(folder));
 const cache=q=>sandbox.doGet({parameter:{op:'preview',id,cache:'1',...q}});
 const first=cache({});assert.match(first.revision,/^[a-f0-9]{32}$/);
 const warm=cache({known:first.revision});assert.equal(warm.mode,'cached');assert(!('data' in warm));
 revoked=true;assert.equal(cache({known:first.revision}).ok,false);revoked=false;
 changed=true;assert.equal(cache({known:first.revision}).ok,false);changed=false;
 revoked=true;assert.equal(get().ok,false);revoked=false;
 changed=true;assert.equal(get().ok,false);changed=false;
 bad=true;assert.equal(get().ok,false);
}
console.log('PASS: one combined preview, no private metadata; revocation, render change and invalid image rejected');

// Fast logo hints reuse publication choices only, with no document metadata.
{
 const doc=rows([],[[...docFixture(),'Sertifika','Fixture institution']])[0];
 function docFixture(){return ['Fixture doc','https://drive.google.com/file/d/TESTonly1234567890124/view',true,'pdf','Private fixture description']}
 sandbox.rows=kind=>{assert.equal(kind,'document');return [doc,doc]};
 sandbox.institutionRegistry=()=>new Map([['Fixture institution',{code:'1',name:'Fixture institution',link:'https://efem360.github.io/assets/badges/institutions/1.webp'}]]);
 const result=sandbox.doGet({parameter:{op:'institutions'}});
 assert.equal(result.ok,true);assert.equal(result.institutions.length,1);assert.equal(result.institutions[0].icon.src,'/assets/badges/institutions/1.webp');
 for(const hidden of ['Fixture doc','Private fixture description','TESTonly','fileId','description'])assert(!JSON.stringify(result).includes(hidden));
}
console.log('PASS: immediate institution hint is deduplicated public branding only, no document contents/metadata');
{
 const id='e'.repeat(32),version='b'.repeat(24),folder='fixture-private-folder',r={...rows([cv],[])[0],id,version,f:{private:'value'}};
 const ready={folder,version,pages:1,width:1000,height:1400};let changed=false;
 sandbox.listActive=()=>[r];
 sandbox.institutionRegistry=()=>new Map();
 sandbox.readReady=()=>changed?{...ready,version:'c'.repeat(24)}:ready;
 sandbox.checkedFolder=()=>({getName:()=> 'pv-'+id+'-'+version+'-'+'a'.repeat(24)});
 sandbox.activeSource=(requested,ver)=>{if(requested!==id||ver&&ver!==version)throw Error('changed');return r};
 sandbox.manifest=()=>ready;
 sandbox.singleFile=()=>({getMimeType:()=> 'image/webp',getSize:()=>15,getBlob:()=>({getBytes:()=>[...Buffer.from('RIFF1234WEBPabc')]})});
 const records=sandbox.edgeCatalogue(),revision=records[0].revision;assert.match(revision,/^[a-f0-9]{32}$/);
 assert(!JSON.stringify(records).includes(folder));assert(!JSON.stringify(records).includes('drive.google.com'));assert(!JSON.stringify(records).includes('"f":'));
 const proof=sandbox.doGet({parameter:{op:'publicationRevision'}});assert.deepEqual(Object.keys(proof).sort(),['digest','ok','schemaVersion']);assert.match(proof.digest,/^[a-f0-9]{64}$/);assert.equal(proof.digest,sandbox.publicationDigest(records));assert(!JSON.stringify(proof).includes(id));
 assert.equal(sandbox.edgePage({id,revision,n:1}).mime,'image/webp');
 assert.throws(()=>sandbox.edgePage({id,revision:'0'.repeat(32),n:1}));
 changed=true;assert.throws(()=>sandbox.edgePage({id,revision,n:1}));assert.notEqual(sandbox.doGet({parameter:{op:'publicationRevision'}}).digest,proof.digest);
 assert.equal(sandbox.doPost({postData:{contents:JSON.stringify({op:'edgeCatalog'})}}).ok,false);
}
console.log('PASS: signed edge sync records contain only public metadata and opaque revisions; changed render and unauthenticated POST denied');

{
 // Existing onEdit/onChange handler must also refresh institution metadata.
 let requests=[];props.clear();props.set('PORTFOLIO_EDGE_ENABLED','1');
 sandbox.rows=()=>[];sandbox.privateRoot=()=>({getFolders:()=>({hasNext:()=>false})});
 sandbox.listActive=()=>[];sandbox.dispatch=reason=>requests.push(reason);
 const edit=name=>({range:{getSheet:()=>({getName:()=>name})}});
 sandbox.portfolioChanged(edit('Özet'));assert.equal(requests.length,0);
 for(const name of ['CV','Belgeler','Kurum İkonları'])sandbox.portfolioChanged(edit(name));
 assert.deepEqual(requests,['render','render','render']);
 sandbox.portfolioChanged({changeType:'REMOVE_ROW'});assert.equal(requests.length,4);
 props.set('PORTFOLIO_EDGE_ENABLED','0');sandbox.portfolioChanged(edit('Kurum İkonları'));assert.equal(requests.length,4);
}
console.log('PASS: existing sheet edit/change trigger includes institution icons, unrelated tab skipped, disabled edge unchanged.');
