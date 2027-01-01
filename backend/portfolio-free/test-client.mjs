import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {apiBase,loadCatalog,loadManifest,loadPage,loadOpeningPage} from '../../docs/cv/catalog-client.mjs';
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
// A valid raster must not bypass invalid manifest dimensions.
globalThis.fetch=async url=>response(new URL(url).searchParams.get('op')==='manifest'?{...manifest,pages:0}:image);
await assert.rejects(()=>loadOpeningPage(endpoint,id,1),{message:'Invalid dimensions'});
globalThis.fetch=async url=>response(new URL(url).searchParams.get('op')==='manifest'?{...manifest,width:0}:image);
await assert.rejects(()=>loadOpeningPage(endpoint,id,1),{message:'Invalid dimensions'});
for(const file of ['index.html','tr/index.html','en/index.html']){
 const html=readFileSync(new URL('../../docs/cv/'+file,import.meta.url),'utf8');
 assert.match(html,/id="source-state" class="source-state" data-state="loading"/);
 assert.match(html,/class="loading-dots" aria-hidden="true"><i><\/i><i><\/i><i><\/i>/);
 assert.doesNotMatch(html,/source has not been configured|bağlantısı henüz yapılandırılmadı/i);
}
console.log('PASS: concurrent opening page, deep-link clamp, failure closed, three initial loading states');
