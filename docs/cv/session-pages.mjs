import {apiBase,loadManifest,loadPage,loadBundle} from './catalog-client.mjs?v=2e115edf1f9227e9';

// Blobs are held in this page's memory only. Keep the full document available
// for navigation, but bound parallelism and compressed memory on mobile.
export async function loadDocumentSession(base,id,requestedPage=1,{concurrency=4,maxBytes=96*1024*1024,onProgress=()=>{},bundleEnabled=false,preparedBundle=null}={}){
 if(!Number.isInteger(concurrency)||concurrency<1||concurrency>4||!Number.isSafeInteger(maxBytes)||maxBytes<1)throw Error('Invalid document session limits');
 const requested=Number.isSafeInteger(requestedPage)&&requestedPage>0?requestedPage:1;
 if(preparedBundle||bundleEnabled===true){
  if(preparedBundle){apiBase({protectedScriptEndpoint:base});if(typeof id!=="string"||!/^[a-f0-9]{32}$/.test(id))throw Error("Invalid source")}
  const packed=preparedBundle||await loadBundle(base,id);
  if(packed){
   const {manifest,blobs}=packed;
   if(!manifest||!Number.isInteger(manifest.pages)||manifest.pages<1||manifest.pages>16||
      !Number.isInteger(manifest.width)||!Number.isInteger(manifest.height)||manifest.width<1||manifest.height<1||manifest.width*manifest.height>12500000||
      !Array.isArray(blobs)||blobs.length!==manifest.pages||blobs.some(blob=>!(blob instanceof Blob)||blob.type!=="image/webp"||blob.size<12||blob.size>12*1024*1024))throw Error("Invalid document bundle");
   const total=blobs.reduce((sum,blob)=>sum+blob.size,0);
   if(total>Math.min(maxBytes,8*1024*1024))throw Error('Document too large');
   onProgress(0,manifest.pages);onProgress(manifest.pages,manifest.pages);
   return sessionFor(manifest,Math.min(manifest.pages,requested)-1,blobs);
  }
 }
 // Start page 1 beside the manifest, but let the remaining pool begin as soon
 // as the manifest is known, rather than waiting for page 1 to finish.
 const eager=requested===1?loadPage(base,id,1).then(blob=>({blob}),error=>({error})):null;
 const manifest=await loadManifest(base,id),index=Math.min(manifest.pages,requested)-1;
 const blobs=new Array(manifest.pages);
 let bytes=0,completed=0,cursor=0,failure;
 onProgress(0,manifest.pages);
 const order=[index,...Array.from({length:manifest.pages},(_,i)=>i).filter(i=>i!==index)];
 async function worker(){
  while(!failure&&cursor<order.length){
   const i=order[cursor++];
   try{
    let blob;
    if(i===0&&eager){const ready=await eager;if(ready.error)throw ready.error;blob=ready.blob}
    else blob=await loadPage(base,id,i+1);
    if(failure)return;
    if(bytes+blob.size>maxBytes)throw Error('Document too large');
    bytes+=blob.size;blobs[i]=blob;onProgress(++completed,manifest.pages);
   }catch(e){failure??=e;return;}
  }
 }
 await Promise.all(Array.from({length:Math.min(concurrency,order.length)},worker));
 if(failure)throw failure;
 return sessionFor(manifest,index,blobs);
}
function sessionFor(manifest,index,blobs){
 const urls=[];
 try{for(const blob of blobs)urls.push(URL.createObjectURL(blob))}catch(e){for(const url of urls)URL.revokeObjectURL(url);throw e}
 let closed=false;
 function close(){if(closed)return;closed=true;for(const url of urls)URL.revokeObjectURL(url);urls.length=0}
 async function ensure(i){if(closed||!Number.isInteger(i)||i<0||i>=urls.length)throw Error('Invalid session page');return urls[i]}
 // Older reader builds invoke prune during page flips and reading-mode changes.
 // All pages are intentionally retained until the document is closed instead.
 return {manifest,index,ensure,close,prune(){}};
}
