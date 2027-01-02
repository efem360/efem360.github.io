import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {apiBase,loadCatalog,loadManifest,loadPage,loadOpeningPage,loadOpenDocument} from '../../docs/cv/catalog-client.mjs';
const endpoint='https://script.google.com/macros/s/TEST_DEPLOYMENT/exec',id='f'.repeat(32),conf={protectedScriptEndpoint:endpoint};
assert.throws(()=>apiBase({protectedScriptEndpoint:'https://evil.example/macros/s/TEST/exec'}));
const response=x=>new Response(JSON.stringify(x),{headers:{'content-type':'application/json'}});
globalThis.fetch=async()=> response({ok:true,schemaVersion:3,cvs:[{kind:'cv',id,personId:'kemal',language:'tr',displayName:'Test',title:'Test'}],certificates:[]});
assert.equal((await loadCatalog(conf)).cvs.length,1);
globalThis.fetch=async()=>response({ok:true,schemaVersion:3,cvs:[{kind:'cv',id,personId:'kemal',language:'tr',displayName:'Test',title:'Test',fileId:'private'}],certificates:[]});
await assert.rejects(()=>loadCatalog(conf));
globalThis.fetch=async()=>response({ok:true,pages:3,width:1000,height:1400});
assert.equal((await loadManifest(endpoint,id)).pages,3);
globalThis.fetch=async()=>response({ok:true,mime:'image/webp',data:btoa('RIFF1234WEBP')});
assert.equal((await loadPage(endpoint,id,1)).type,'image/webp');
globalThis.fetch=async()=>response({ok:true,mime:'image/webp',data:btoa('%PDF-1.7')});
await assert.rejects(()=>loadPage(endpoint,id,1));
globalThis.fetch=async()=>response({ok:false,error:'unavailable'});
await assert.rejects(()=>loadPage(endpoint,id,1));
console.log('PASS: public API allowlist, no raw metadata, PDF rejected, deleted source response fails closed');

// Prove the opening page and manifest are dispatched in the same turn, without
// allowing a failed manifest to expose a page or fetching extra pages.
const image={ok:true,mime:'image/webp',data:btoa('RIFF1234WEBP')};
const manifest={ok:true,pages:3,width:1000,height:1400};
let ops=[],releaseManifest;
globalThis.fetch=async url=>{const q=new URL(url).searchParams;ops.push([q.get('op'),q.get('n')]);
 if(q.get('op')==='manifest')return new Promise(resolve=>{releaseManifest=()=>resolve(response(manifest))});
 return response(image);};
const opening=loadOpeningPage(endpoint,id);
assert.deepEqual(ops,[['manifest',null],['page','1']]);
releaseManifest();
const first=await opening;assert.equal(first.index,0);assert.equal(first.page.type,'image/webp');assert.equal(first.manifest.pages,3);
ops=[];const deep=loadOpeningPage(endpoint,id,99);assert.deepEqual(ops,[['manifest',null]]);releaseManifest();
assert.equal((await deep).index,2);assert.deepEqual(ops,[['manifest',null],['page','3']]);
globalThis.fetch=async url=>response(new URL(url).searchParams.get('op')==='manifest'?{ok:false}:image);
await assert.rejects(()=>loadOpeningPage(endpoint,id,1));
globalThis.fetch=async url=>response(new URL(url).searchParams.get('op')==='manifest'?manifest:{ok:false});
await assert.rejects(()=>loadOpeningPage(endpoint,id,1));
for(const file of ['index.html','tr/index.html','en/index.html']){
 const html=readFileSync(new URL('../../docs/cv/'+file,import.meta.url),'utf8');
 assert.match(html,/id="source-state" class="source-state" data-state="loading"/);
 assert.match(html,/class="cv-loading-panel" aria-hidden="true"/);
 assert.match(html,/<span class="cv-loading-glyph">CV<\/span>/);
 assert.match(html,/<p role="status" id="source-message">(?:Preparing résumé…|Özgeçmiş hazırlanıyor…)<\/p>/);
 assert.doesNotMatch(html,/cv-progress-count|cv-loading-progress|cv-loading-metrics/);
 assert.match(html,/rel="icon" type="image\/png" sizes="64x64" href="\/assets\/cv-avatar\.png"/);
 assert.match(html,/assets\/flags\/tr\.svg/);assert.match(html,/assets\/flags\/gb\.svg/);assert.match(html,/class="reader-credit"><span>Designed by<\/span> <strong>Kemal Kalender<\/strong>/);
 assert.doesNotMatch(html,/source has not been configured|bağlantısı henüz yapılandırılmadı/i);
}
console.log('PASS: concurrent opening page, deep-link clamp, failure closed, three initial loading states');

// Combined response must bind the raster bundle to exactly the requested CV
// row. An old endpoint can use legacy protected paths; malformed data cannot.
{
 const on={...conf,documentOpenEnabled:true};
 const row={kind:'cv',id,personId:'kemal',language:'tr',displayName:'Test',title:'Test',description:''};
 const cat={schemaVersion:3,cvs:[row],certificates:[]};
 const pages=Array.from({length:3},(_,i)=>({n:i+1,mime:'image/webp',data:btoa('RIFF1234WEBP'+(i+1))}));
 const result={ok:true,mode:'bundle',catalog:cat,id,manifest:{pages:3,width:1000,height:1400},pages};
 let urls=[];globalThis.fetch=async url=>{urls.push(url);return response(result)};
 assert.equal(await loadOpenDocument(conf,'kemal','tr'),null);assert.equal(urls.length,0);
 await assert.rejects(()=>loadOpenDocument(on,'../bad','tr'),{message:'Invalid route'});assert.equal(urls.length,0);
 const ready=await loadOpenDocument(on,'kemal','tr');
 const q=new URL(urls[0]).searchParams;assert.deepEqual(Object.fromEntries(q),{op:'open',personId:'kemal',lang:'tr'});
 assert.equal(ready.row.id,id);assert.equal(ready.catalog.base,endpoint);assert.equal(ready.packed.blobs.length,3);
 for(let i=0;i<3;i++)assert.equal(await ready.packed.blobs[i].text(),'RIFF1234WEBP'+(i+1));
 const missing={ok:true,mode:'not-found',catalog:cat};
 globalThis.fetch=async()=>response(missing);
 const notFound=await loadOpenDocument(on,'kemal','en');assert.equal(notFound.row,null);assert.equal(notFound.packed,null);assert.equal(notFound.catalog.cvs.length,1);
 await assert.rejects(()=>loadOpenDocument(on,'kemal','tr'),{message:'Invalid missing document response'});
 globalThis.fetch=async()=>response({ok:true,mode:'individual',catalog:cat,id,manifest:result.manifest});
 assert.equal((await loadOpenDocument(on,'kemal','tr')).mode,'individual');
 globalThis.fetch=async()=>response({ok:false,error:'unavailable'});
 assert.equal(await loadOpenDocument(on,'kemal','tr'),null);
 for(const invalid of [
  {...result,id:'c'.repeat(32)}, {...result,catalog:{...cat,cvs:[row,{...row,id:'c'.repeat(32)}]}},
  {...result,catalog:{...cat,cvs:[{...row,link:'private'}]}},
  {...result,catalog:{...cat,folder:'private'}}, {...result,fileId:'private'},
  {...result,manifest:{...result.manifest,folder:'private'}},
  {...result,pages:[...pages].reverse()}, {...result,pages:pages.map(p=>({...p,mime:'application/pdf'}))},
  {...result,pages:pages.map(p=>({...p,url:'private'}))}, {...result,mode:'individual'},
  {...result,mode:'not-found'}, {...result,mode:'unknown'}
 ]){
  urls=[];globalThis.fetch=async url=>{urls.push(url);return response(invalid)};
  await assert.rejects(()=>loadOpenDocument(on,'kemal','tr'));assert.equal(urls.length,1);
 }
}
console.log('PASS: combined route opt-in, one request, exact bytes, unknown/duplicate route, unsupported/size fallback, malformed source and private metadata fail closed');

globalThis.fetch=async url=>{assert.equal(new URL(url).searchParams.get('documentCategories'),'1');return response({ok:true,schemaVersion:3,cvs:[],certificates:[{kind:'document',id,title:'Test',category:'honor'},{kind:'document',id:'a'.repeat(32),title:'Other',category:'https://bad.invalid'}]})};
assert.deepEqual((await loadCatalog(conf,{documentCategories:true})).certificates.map(x=>x.category),['honor','other']);
console.log('PASS: opt-in category catalogue and safe fallback');

const {safeInstitutionIcon}=await import('../../docs/cv/catalog-client.mjs');
assert.deepEqual(safeInstitutionIcon({code:'1',src:'/assets/badges/institutions/1.webp'}),{code:'1',src:'/assets/badges/institutions/1.webp'});
assert.equal(safeInstitutionIcon({code:'1',src:'https://drive.google.com/private'}),null);
assert.equal(safeInstitutionIcon({code:'1',src:'data:image/svg+xml;base64,AAAA'}),null);
assert.deepEqual(safeInstitutionIcon({code:'other-2'}),{code:'other-2'});
console.log('PASS: named institutional icon paths, safe logo content, generic choices');

{
 const {loadDocumentPreview}=await import('../../docs/cv/catalog-client.mjs');
 const exact={...image,manifest:{pages:3,width:1000,height:1400}};
 let calls=[];globalThis.fetch=async url=>{calls.push(new URL(url).searchParams.get('op'));return response(exact)};
 assert.equal((await loadDocumentPreview(endpoint,id)).manifest.pages,3);assert.deepEqual(calls,['preview']);
 calls=[];globalThis.fetch=async url=>{const op=new URL(url).searchParams.get('op');calls.push(op);return response(op==='preview'?{ok:false}:op==='manifest'?manifest:image)};
 assert.equal((await loadDocumentPreview(endpoint,id)).page.type,'image/webp');assert.deepEqual(calls,['preview','manifest','page']);
 calls=[];globalThis.fetch=async url=>{calls.push(new URL(url).searchParams.get('op'));return response({...exact,fileId:'private'})};
 await assert.rejects(()=>loadDocumentPreview(endpoint,id));assert.deepEqual(calls,['preview']);
 globalThis.fetch=async()=>response({...exact,data:btoa('%PDF-1.7')});
 await assert.rejects(()=>loadDocumentPreview(endpoint,id));
}
console.log('PASS: combined preview request, compatible fallback, strict schema and raster validation');

// Model browser cache storage; the network still validates the current revision.
{
 const map=new Map();globalThis.location={origin:'https://efem360.github.io'};
 globalThis.caches={open:async()=>({
  match:async k=>map.get(k)?.clone(),delete:async k=>map.delete(typeof k==='string'?k:k.url),
  put:async(k,v)=>map.set(k,v.clone()),keys:async()=>[...map.keys()].map(url=>({url}))
 })};
 const revision='b'.repeat(32),row={kind:'cv',id,personId:'kemal',language:'tr',displayName:'Test',title:'Test'},catalog={schemaVersion:3,cvs:[row],certificates:[]},geometry={pages:1,width:1000,height:1400},pages=[{n:1,mime:image.mime,data:image.data}];let transmitted=0,calls=0,revoked=false;
 globalThis.fetch=async url=>{const q=new URL(url).searchParams;calls++;if(revoked)return response({ok:false});assert.equal(q.get('cache'),'1');if(q.get('known')===revision)return response({ok:true,mode:'cached',catalog,id,revision,manifest:geometry});transmitted++;return response({ok:true,mode:'bundle',catalog,id,revision,manifest:geometry,pages})};
 const cfg={...conf,documentOpenEnabled:true};
 assert.equal((await loadOpenDocument(cfg,'kemal','tr')).packed.blobs.length,1);
 assert.equal((await loadOpenDocument(cfg,'kemal','tr')).packed.blobs.length,1);assert.equal(transmitted,1);assert.equal(calls,2);
 revoked=true;assert.equal(await loadOpenDocument(cfg,'kemal','tr'),null);assert.equal(map.size,0);revoked=false;
 const {loadDocumentPreview}=await import('../../docs/cv/catalog-client.mjs');transmitted=0;
 globalThis.fetch=async url=>{const q=new URL(url).searchParams;assert.equal(q.get('cache'),'1');if(q.get('known')===revision)return response({ok:true,mode:'cached',revision,manifest:geometry});transmitted++;return response({...image,revision,manifest:geometry})};
 assert.equal((await loadDocumentPreview(endpoint,id)).page.type,'image/webp');assert.equal((await loadDocumentPreview(endpoint,id)).page.type,'image/webp');assert.equal(transmitted,1);
 delete globalThis.caches;delete globalThis.location;
}
console.log("PASS: real revision check on every reopen, browser cache skips raster retransmission, revocation clears cached CV, cached preview");
{
 const {loadInstitutionSummary}=await import('../../docs/cv/catalog-client.mjs');
 const safe={ok:true,schemaVersion:1,institutions:[{institution:'Fixture institution',icon:{code:'1',src:'/assets/badges/institutions/1.webp'}}]};
 globalThis.fetch=async url=>{assert.equal(new URL(url).searchParams.get('op'),'institutions');return response(safe)};
 assert.equal((await loadInstitutionSummary(conf)).length,1);
 globalThis.fetch=async()=>response({...safe,institutions:[{...safe.institutions[0],fileId:'private'}]});
 await assert.rejects(()=>loadInstitutionSummary(conf));
}
console.log('PASS: public logo hint strict metadata schema; no private source fields');
{
 const edge='https://efem360-portfolio-preview.kemalkalender18.workers.dev/api',cfg={...conf,edgeEnabled:true,edgeEndpoint:edge};
 let calls=[];
 globalThis.fetch=async url=>{calls.push(new URL(url).origin);if(url.startsWith(edge))return response({ok:false});return response({ok:true,schemaVersion:3,cvs:[],certificates:[]})};
 assert.equal((await loadCatalog(cfg)).base,endpoint);assert.equal(calls.length,2);
 assert.equal(apiBase({...cfg,edgeEndpoint:'https://evil.example/api'}),endpoint);
}
console.log('PASS: opt-in exact edge host only; unavailable edge falls back to protected source');

{
// An edge catalogue can succeed and then the Worker can become unavailable.
// Every raster operation retries only the existing same-source protected API.
const edge='https://efem360-portfolio-preview.kemalkalender18.workers.dev/api';
const configURL='https://efem360.github.io/cv/sources.json', cfg={...conf,edgeEnabled:true,edgeEndpoint:edge};
const {loadDocumentPreview,loadBundle}=await import('../../docs/cv/catalog-client.mjs');
const geometry={pages:1,width:1000,height:1400}, raster={ok:true,mime:'image/webp',data:btoa('RIFF1234WEBP')};
const calls=[];
globalThis.fetch=async(url,options)=>{
 calls.push(String(url));assert.equal(options.credentials,'omit');
 if(url===configURL){assert.equal(options.redirect,'error');return response(cfg)}
 const q=new URL(url).searchParams;
 if(url.startsWith(edge)){if(q.get('op')==='page')throw new TypeError('network unavailable');return new Response('',{status:503})}
 assert.ok(url.startsWith(endpoint+'?'), 'Only configured protected origin may receive the request');
 assert.equal(q.get('id'),id);
 if(q.get('op')==='manifest')return response({ok:true,...geometry});
 if(q.get('op')==='page'){assert.equal(q.get('n'),'1');return response(raster)}
 if(q.get('op')==='preview')return response({...raster,manifest:geometry});
 if(q.get('op')==='bundle')return response({ok:true,mode:'bundle',manifest:geometry,pages:[{n:1,mime:raster.mime,data:raster.data}]});
 throw Error('Unexpected operation');
};
for(const [op,invoke] of [['manifest',()=>loadManifest(edge,id)],['page',()=>loadPage(edge,id,1)],['preview',()=>loadDocumentPreview(edge,id)],['bundle',()=>loadBundle(edge,id)]]){
 calls.length=0;assert.ok(await invoke());assert.equal(calls.length,3);
 assert.equal(calls[1],configURL);assert.equal(new URL(calls[0]).search,new URL(calls[2]).search);
 assert.equal(new URL(calls[2]).searchParams.get('op'),op);
}
calls.length=0;await assert.rejects(()=>loadPage(edge,id,0));assert.equal(calls.length,0);
calls.length=0;globalThis.fetch=async url=>{calls.push(String(url));if(url===configURL)return response({...cfg,protectedScriptEndpoint:'https://evil.example/exec'});throw new TypeError('network unavailable')};
await assert.rejects(()=>loadPage(edge,id,1));assert.equal(calls.length,2);
calls.length=0;globalThis.fetch=async url=>{calls.push(String(url));return response({...raster,data:btoa('%PDF-1.7')})};
await assert.rejects(()=>loadPage(edge,id,1));assert.equal(calls.length,1);
calls.length=0;globalThis.fetch=async url=>{calls.push(String(url));return response(raster)};
assert.equal((await loadPage(endpoint,id,1)).type,'image/webp');assert.equal(calls.length,1);
}
console.log('PASS: post-catalogue edge outage falls back once for four raster operations; untrusted origin, invalid page/PDF denied');
{
 const {loadRouteCover}=await import('../../docs/cv/catalog-client.mjs');
 const edge='https://efem360-portfolio-preview.kemalkalender18.workers.dev/api', cfg={...conf,documentOpenEnabled:true,edgeEnabled:true,edgeEndpoint:edge};
 const raster={ok:true,mode:'cover',id,revision:'b'.repeat(32),title:'Fixture',manifest:{pages:7,width:1000,height:1400},n:4,mime:'image/webp',data:btoa('RIFF1234WEBP')};
 let calls=[];
 globalThis.fetch=async url=>{calls.push(url);const q=new URL(url).searchParams;assert.equal(q.get('op'),'cover');assert.equal(q.get('personId'),'kemal');assert.equal(q.get('lang'),'tr');assert.equal(q.get('n'),'4');return response(raster)};
 assert.equal((await loadRouteCover(cfg,'kemal','tr',4)).index,3);assert.equal(calls.length,1);
 calls=[];globalThis.fetch=async url=>{calls.push(url);return url.startsWith(edge)?response({ok:false}):response(raster)};
 assert.equal((await loadRouteCover(cfg,'kemal','tr',4)).page.type,'image/webp');assert.equal(calls.length,2);
 globalThis.fetch=async()=>response({...raster,fileId:'private'});await assert.rejects(()=>loadRouteCover(cfg,'kemal','tr',4));
 globalThis.fetch=async()=>response({...raster,n:3});await assert.rejects(()=>loadRouteCover(cfg,'kemal','tr',4));
 globalThis.fetch=async()=>response({...raster,data:btoa('%PDF-1.7')});await assert.rejects(()=>loadRouteCover(cfg,'kemal','tr',4));
 globalThis.fetch=async()=>response({ok:false});assert.equal(await loadRouteCover(cfg,'kemal','tr',4),null);
 console.log('PASS: route cover one request, allowed fallback, private fields/PDF/wrong page rejected');
}
