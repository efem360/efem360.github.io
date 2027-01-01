import assert from 'node:assert/strict';
import {resolveObjectURL} from 'node:buffer';
import {loadDocumentSession} from '../../docs/cv/session-pages.mjs';
import {loadOpenDocument} from '../../docs/cv/catalog-client.mjs';
const base='https://script.google.com/macros/s/TEST_DEPLOYMENT/exec',id='f'.repeat(32),image={ok:true,mime:'image/webp',data:btoa('RIFF1234WEBP')};
const manifest={ok:true,pages:7,width:1000,height:1400};
const json=value=>new Response(JSON.stringify(value),{headers:{'content-type':'application/json'}});
let requests=[],active=0,maxActive=0,progress=[];
let invalidLimitFetches=0;
globalThis.fetch=async url=>{invalidLimitFetches++;return json(new URL(url).searchParams.get('op')==='manifest'?manifest:image)};
for(const limits of [{concurrency:0},{maxBytes:0}]){
 await assert.rejects(()=>loadDocumentSession(base,id,1,limits),{message:'Invalid document session limits'});
 assert.equal(invalidLimitFetches,0);
}

globalThis.fetch=async url=>{const q=new URL(url).searchParams;if(q.get('op')==='manifest')return json(manifest);
 const page=Number(q.get('n'));requests.push(page);active++;maxActive=Math.max(active,maxActive);await new Promise(r=>setTimeout(r,5));active--;return json(image)};
const session=await loadDocumentSession(base,id,1,{onProgress:(done,total)=>progress.push([done,total])});
assert.equal(session.manifest.pages,7);assert.equal(session.index,0);assert.deepEqual([...requests].sort((a,b)=>a-b),[1,2,3,4,5,6,7]);
assert.equal(maxActive,4);assert.deepEqual(progress,Array.from({length:8},(_,i)=>[i,7]));
const urls=await Promise.all(Array.from({length:7},(_,i)=>session.ensure(i)));
assert(urls.every(url=>resolveObjectURL(url)?.type==='image/webp'));
session.prune([6]);assert.equal(await session.ensure(0),urls[0]);assert.equal(await session.ensure(6),urls[6]);assert.equal(requests.length,7);
session.close();session.close();for(const url of urls)assert.equal(resolveObjectURL(url),undefined);
await assert.rejects(()=>session.ensure(0));
requests=[];const deep=await loadDocumentSession(base,id,99);assert.equal(deep.index,6);assert.equal(requests[0],7);assert.equal(requests.length,7);deep.close();
globalThis.fetch=async url=>{const q=new URL(url).searchParams;return json(q.get('op')==='manifest'?manifest:Number(q.get('n'))===4?{ok:false}:image)};
await assert.rejects(()=>loadDocumentSession(base,id));
globalThis.fetch=async url=>json(new URL(url).searchParams.get('op')==='manifest'?manifest:image);
await assert.rejects(()=>loadDocumentSession(base,id,1,{maxBytes:20}),{message:'Document too large'});
console.log('PASS: all 7 pages before open, bounded 4 concurrent fetches, stable session URLs after pruning, no refetch, close release, deep-link clamp, failure and memory bounds');

// Enabled only after the Apps Script deployment supports the new operation.
{
 const pages=Array.from({length:7},(_,i)=>({n:i+1,mime:'image/webp',data:btoa('RIFF1234WEBP'+(i+1))}));
 const bundle={ok:true,mode:'bundle',manifest,pages};
 let calls=[];
 globalThis.fetch=async url=>{const op=new URL(url).searchParams.get('op');calls.push(op);return json(bundle)};
 const packed=await loadDocumentSession(base,id,99,{bundleEnabled:true});
 assert.deepEqual(calls,['bundle']);assert.equal(packed.index,6);
 const urls=await Promise.all(pages.map((_,i)=>packed.ensure(i)));
 for(let i=0;i<7;i++)assert.equal(await resolveObjectURL(urls[i]).text(),'RIFF1234WEBP'+(i+1));
 packed.prune([6]);assert.equal(await packed.ensure(0),urls[0]);packed.close();
 for(const url of urls)assert.equal(resolveObjectURL(url),undefined);
 await assert.rejects(()=>loadDocumentSession(base,id,1,{bundleEnabled:true,maxBytes:20}),{message:'Document too large'});
 for(const refused of [{ok:true,mode:'individual',manifest},{ok:false,error:'unavailable'}]){
  calls=[];globalThis.fetch=async url=>{const op=new URL(url).searchParams.get('op');calls.push(op);return json(op==='bundle'?refused:op==='manifest'?manifest:image)};
  const session=await loadDocumentSession(base,id,1,{bundleEnabled:true});
  assert.equal(calls[0],'bundle');assert.equal(calls.filter(op=>op==='page').length,7);session.close();
 }
 for(const invalid of [{...bundle,pages:[...pages].reverse()},{...bundle,pages:pages.slice(0,6)},{...bundle,pages:pages.map(p=>({...p,mime:'application/pdf'}))}]){
  calls=[];globalThis.fetch=async url=>{calls.push(new URL(url).searchParams.get('op'));return json(invalid)};
  await assert.rejects(()=>loadDocumentSession(base,id,1,{bundleEnabled:true}));
  assert.deepEqual(calls,['bundle']); // malformed bundle is rejected, not silently accepted
 }
}
console.log('PASS: optional single-request bundle exact raster bytes, stable navigation, cleanup, fallback, memory and malformed response guards');

{
 const pages=Array.from({length:7},(_,i)=>({n:i+1,mime:'image/webp',data:btoa('RIFF1234WEBP'+(i+1))}));
 const catalogue={schemaVersion:3,cvs:[{kind:'cv',id,personId:'kemal',language:'tr',displayName:'Test',title:'Test'}],certificates:[]};
 const config={protectedScriptEndpoint:base,documentOpenEnabled:true,documentBundleEnabled:true};
 const openingManifest={pages:manifest.pages,width:manifest.width,height:manifest.height};
 let calls=[];
 globalThis.fetch=async url=>{const op=new URL(url).searchParams.get('op');calls.push(op);return json({ok:true,mode:'bundle',id,catalog:catalogue,manifest:openingManifest,pages})};
 const opening=await loadOpenDocument(config,'kemal','tr');
 const session=await loadDocumentSession(opening.catalog.base,opening.row.id,6,{preparedBundle:opening.packed,bundleEnabled:true});
 assert.deepEqual(calls,['open']);assert.equal(session.index,5);
 const urls=await Promise.all(pages.map((_,i)=>session.ensure(i)));
 for(let i=0;i<7;i++)assert.equal(await resolveObjectURL(urls[i]).text(),'RIFF1234WEBP'+(i+1));
 session.prune([6]);assert.equal(await session.ensure(0),urls[0]);assert.deepEqual(calls,['open']);
 session.close();for(const url of urls)assert.equal(resolveObjectURL(url),undefined);
 await assert.rejects(()=>loadDocumentSession(base,id,1,{preparedBundle:opening.packed,maxBytes:20}),{message:'Document too large'});
 await assert.rejects(()=>loadDocumentSession(base,'bad',1,{preparedBundle:opening.packed}),{message:'Invalid source'});
 // Server's explicit bound fallback never re-tries the bundled endpoint.
 calls=[];
 globalThis.fetch=async url=>{const op=new URL(url).searchParams.get('op');calls.push(op);
  return json(op==='open'?{ok:true,mode:'individual',id,catalog:catalogue,manifest:openingManifest}:op==='manifest'?manifest:image)};
 const individual=await loadOpenDocument(config,'kemal','tr');
 const legacy=await loadDocumentSession(individual.catalog.base,individual.row.id,1,{preparedBundle:individual.packed,bundleEnabled:individual.mode!=='individual'});
 assert.equal(calls[0],'open');assert(!calls.includes('catalog'));assert(!calls.includes('bundle'));assert.equal(calls.filter(op=>op==='page').length,7);legacy.close();
}
console.log('PASS: prepared opening consumes one API request total, same exact pages, retained URL lifecycle, fallback without redundant catalogue/bundle');
