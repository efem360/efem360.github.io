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

export async function openPdf(url){const lib=await import(new URL("pdf.min.mjs",vendor));lib.GlobalWorkerOptions.workerSrc=new URL("pdf.worker.min.mjs",vendor).href;let input={url};if(new URL(url).hostname==="www.googleapis.com"){const response=await fetch(url,{credentials:"omit",referrerPolicy:"strict-origin-when-cross-origin",cache:"no-store",redirect:"follow"});if(!response.ok){const error=new Error("Drive media request failed");error.status=response.status;try{const j=await response.json(),reason=j?.error?.details?.find(x=>x?.reason)?.reason||j?.error?.errors?.[0]?.reason||j?.error?.status;if(typeof reason==="string"&&/^[A-Za-z0-9_]{1,100}$/.test(reason))error.reason=reason}catch{}throw error}if(!/^application\/pdf(?:;|$)/i.test(response.headers.get("content-type")||""))throw Error("Drive media is not a PDF");const buffer=await response.arrayBuffer();if(buffer.byteLength>80000000)throw Error("PDF exceeds browser limit");input={data:new Uint8Array(buffer)}}return lib.getDocument({...input,withCredentials:false,cMapUrl:vendor.href,cMapPacked:true,standardFontDataUrl:new URL("standard_fonts/",vendor).href,wasmUrl:new URL("wasm/",vendor).href,iccUrl:new URL("iccs/",vendor).href,BinaryDataFactory:LocalBinaryDataFactory,useWorkerFetch:false,disableWorkerRendering:true,enableXfa:false,useSystemFonts:true}).promise}
