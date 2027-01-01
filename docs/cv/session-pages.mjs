import {loadOpeningPage,loadPage} from './catalog-client.mjs?v=loading4';

// Blobs are held in this page's memory only. Keep the full document available
// for navigation, but bound parallelism and compressed memory on mobile.
export async function loadDocumentSession(base,id,requestedPage=1,{concurrency=3,maxBytes=96*1024*1024,onProgress=()=>{}}={}){
 if(!Number.isInteger(concurrency)||concurrency<1||concurrency>4||!Number.isSafeInteger(maxBytes)||maxBytes<1)throw Error('Invalid document session limits');
 const opening=await loadOpeningPage(base,id,requestedPage),{manifest,index}=opening;
 const blobs=new Array(manifest.pages);blobs[index]=opening.page;
 let bytes=opening.page.size,completed=1,cursor=0,failure;
 if(bytes>maxBytes)throw Error('Document too large');
 onProgress(completed,manifest.pages);
 const remaining=Array.from({length:manifest.pages},(_,i)=>i).filter(i=>i!==index);
 async function worker(){
  while(!failure&&cursor<remaining.length){
   const i=remaining[cursor++];
   try{
    const blob=await loadPage(base,id,i+1);
    if(failure)return;
    if(bytes+blob.size>maxBytes)throw Error('Document too large');
    bytes+=blob.size;blobs[i]=blob;onProgress(++completed,manifest.pages);
   }catch(e){failure??=e;return;}
  }
 }
 await Promise.all(Array.from({length:Math.min(concurrency,remaining.length)},worker));
 if(failure)throw failure;
 const urls=[];
 try{for(const blob of blobs)urls.push(URL.createObjectURL(blob))}catch(e){for(const url of urls)URL.revokeObjectURL(url);throw e}
 let closed=false;
 function close(){if(closed)return;closed=true;for(const url of urls)URL.revokeObjectURL(url);urls.length=0}
 async function ensure(i){if(closed||!Number.isInteger(i)||i<0||i>=urls.length)throw Error('Invalid session page');return urls[i]}
 // Older reader builds invoke prune during page flips and reading-mode changes.
 // All pages are intentionally retained until the document is closed instead.
 return {manifest,index,ensure,close,prune(){}};
}
