const vendor=new URL("vendor/",import.meta.url);
function decode(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
const maps=new Map();
class LocalBinaryDataFactory{
 constructor({standardFontDataUrl,wasmUrl}){this.standardFontDataUrl=standardFontDataUrl;this.wasmUrl=wasmUrl}
 async fetch({kind,filename}){
  if(typeof filename!=="string"||!/^[A-Za-z0-9_.-]+$/.test(filename)||filename.includes(".."))throw new Error("Invalid local runtime asset");
  if(kind==="cMapUrl"){
   const k=[...filename].reduce((a,c)=>a+c.charCodeAt(0),0)%4;
   if(!maps.has(k))maps.set(k,fetch(new URL("cmaps-"+k+".json",vendor),{credentials:"omit"}).then(r=>{if(!r.ok)throw Error("CMap unavailable");return r.json()}));
   const data=(await maps.get(k))[filename];if(!data)throw Error("CMap unavailable");return decode(data);
  }
  const dir=kind==="standardFontDataUrl"?this.standardFontDataUrl:kind==="wasmUrl"?this.wasmUrl:null;
  if(!dir)throw new Error("Unknown local runtime asset");
  const r=await fetch(new URL(filename,dir),{credentials:"omit"});if(!r.ok)throw Error("Runtime asset unavailable");return new Uint8Array(await r.arrayBuffer());
 }
}

export async function openPdf(url){const lib=await import(new URL("pdf.min.mjs",vendor));lib.GlobalWorkerOptions.workerSrc=new URL("pdf.worker.min.mjs",vendor).href;return lib.getDocument({url,withCredentials:false,cMapUrl:vendor.href,cMapPacked:true,standardFontDataUrl:new URL("standard_fonts/",vendor).href,wasmUrl:new URL("wasm/",vendor).href,iccUrl:new URL("iccs/",vendor).href,BinaryDataFactory:LocalBinaryDataFactory,useWorkerFetch:false,disableWorkerRendering:true,enableXfa:false,useSystemFonts:true}).promise}
