import {loadManifest,loadPage,loadBundle} from './catalog-client.mjs?v=bundle7';

// Blobs are held in this page's memory only. Keep the full document available
// for navigation, but bound parallelism and compressed memory on mobile.
export async function loadDocumentSession(base,id,requestedPage=1,{concurrency=4,maxBytes=96*1024*1024,onProgress=()=>{},bundleEnabled=false}={}){
 if(!Number.isInteger(concurrency)||concurrency<1||concurrency>4||!Number.isSafeInteger(maxBytes)||maxBytes<1)throw Error('Invalid document session limits');
 const requested=Number.isSafeInteger(requestedPage)&&requestedPage>0?requestedPage:1;
 if(bundleEnabled===true){
  const packed=await loadBundle(base,id);
  if(packed){
   const {manifest,blobs}=packed;
   const total=blobs.reduce((sum,blob)=>sum+blob.size,0);
   if(total>maxBytes)throw Error('Document too large');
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
