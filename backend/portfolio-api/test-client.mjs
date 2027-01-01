import assert from "node:assert/strict";
import {test} from "node:test";
import {normalizeCatalogue,loadCatalog,loadManifest,loadPage,apiBase,routeFor} from "../../docs/cv/catalog-client.mjs";
const base="https://portfolio-test.run.app",id="a".repeat(32);
const row={kind:"cv",id,personId:"kemal",language:"tr",displayName:"Test",title:"Test CV"};
const cat={schemaVersion:3,cvs:[row],certificates:[]};
test("legacy raw-PDF catalogue rejected",()=>{
 assert.throws(()=>normalizeCatalogue({schemaVersion:2,cvs:[],certificates:[]}));
 assert.throws(()=>normalizeCatalogue({...cat,cvs:[{...row,url:"https://drive.google.com/file/d/test/view"}]}));
 assert.throws(()=>apiBase({secureApiBase:"https://drive.google.com"}));
});
test("protected catalogue, manifest and raster only",async()=>{
 const old=globalThis.fetch;
 const reqs=[];
 globalThis.fetch=async(u,opts)=>{reqs.push([u,opts]);if(u.endsWith("/catalog"))return Response.json(cat);if(u.endsWith("/manifest"))return Response.json({pages:15,width:100,height:150});return new Response(new Uint8Array([82,73,70,70,0,0,0,0,87,69,66,80]),{headers:{"Content-Type":"image/webp"}})};
 try{
  assert.equal((await loadCatalog({secureApiBase:base})).cvs.length,1);
  assert.equal((await loadManifest(base,id)).pages,15);
  assert.equal((await loadPage(base,id,15)).type,"image/webp");
  assert.ok(reqs.every(([url,opts])=>url.startsWith(base+"/v1/")&&opts.cache==="no-store"&&opts.credentials==="omit"));
  assert.equal(routeFor("kemal","tr",true),"/cv/tr/");
  assert.equal(routeFor("gulsen","en",true),"/cv/?person=gulsen&lang=en");
 }finally{globalThis.fetch=old}
});
test("page API rejects PDF content even when provider claims image",async()=>{
 const old=globalThis.fetch;
 try{globalThis.fetch=async()=>new Response("%PDF-1.7 fake",{headers:{"content-type":"image/webp"}});await assert.rejects(loadPage(base,id,1));}finally{globalThis.fetch=old}
});
