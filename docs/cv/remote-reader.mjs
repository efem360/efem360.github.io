const $=id=>document.getElementById(id);
const lang=document.body.dataset.lang==="tr"?"tr":"en";
const messages=lang==="tr"?{
 pending:"PDF bağlantısı henüz yapılandırılmadı.",load:"Belge yükleniyor…",fail:"PDF açılamadı. Doğrudan PDF bağlantısının herkese erişilebilir ve CORS izinli olması gerekir.",page:"Bu sayfa şu anda görüntülenemiyor."
}:{pending:"The PDF source has not been configured yet.",load:"Loading the document…",fail:"Unable to open the PDF. A publicly accessible, CORS-enabled direct PDF URL is required.",page:"This page could not be rendered."};
const base=new URL(".",import.meta.url);
const vendor=new URL("vendor/",base);
const showState=message=>{$("source-message").textContent=message;$("source-state").hidden=false;document.querySelector(".reader").hidden=true;};
function script(path){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=new URL(path,base).href;s.onload=resolve;s.onerror=reject;document.head.append(s)})}
function directURL(value){if(value===null||value==="")return null;if(typeof value!=="string")throw new TypeError("Invalid configured source");const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.hash)throw new TypeError("Only direct HTTPS PDF URLs, without username/password/hash, are supported");return u.href;}
function mediaURL(value,key){
 const src=directURL(value);if(!src)return null;
 const u=new URL(src),m=u.hostname==="drive.google.com"?u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)\/(?:view|preview)\/?$/):null;
 if(!m)return src;if(typeof key!=="string"||!/^[A-Za-z0-9_-]{20,150}$/.test(key))throw Error("Drive viewer link requires approved restricted public Drive API key");
 const target=new URL("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(m[1]));target.searchParams.set("alt","media");target.searchParams.set("key",key);return target.href;
}
async function configuredSource(config){
 if(config.catalogEndpoint){
  const endpoint=directURL(config.catalogEndpoint);const r=await fetch(endpoint,{credentials:"omit",cache:"no-store",redirect:"follow"});
  if(!r.ok)throw Error("Catalogue unavailable");const raw=await r.text();if(raw.length>131072)throw Error("Catalogue too large");const cat=JSON.parse(raw);
  if(cat.schemaVersion!==1||!Array.isArray(cat.cvs)||cat.cvs.length>2)throw Error("Invalid catalogue");
  const rows=cat.cvs.filter(x=>x&&x.language===lang);if(rows.length!==1)throw Error("Active source missing or duplicated");
  const row=rows[0];if(row.mediaKind&&row.mediaKind!=="pdf")throw Error("Unsupported media source");
  return mediaURL(row.mediaUrl||row.url,config.drivePublicApiKey);
 }
 return mediaURL(config[lang]??null,config.drivePublicApiKey);
}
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
function note(){let n=$("render-message");if(!n){n=document.createElement("p");n.id="render-message";n.setAttribute("role","status");n.className="render-message";document.querySelector(".stage").append(n)}n.textContent=messages.page;setTimeout(()=>n.remove(),4000);}
function makeProvider(pdf,width,height){
 const cached=new Map(),pending=new Map();let queue=Promise.resolve();
 async function render(i){
  const page=await pdf.getPage(i+1);const unit=page.getViewport({scale:1}),scale=Math.min(300/72,width/unit.width,height/unit.height),vp=page.getViewport({scale});
  const canvas=document.createElement("canvas");canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
  const context=canvas.getContext("2d",{alpha:false});if(!context)throw Error("Canvas unavailable");
  context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);await page.render({canvas,canvasContext:context,viewport:vp,background:"#fff"}).promise;
  let flat=canvas;
  if(canvas.width!==width||canvas.height!==height){flat=document.createElement("canvas");flat.width=width;flat.height=height;const c=flat.getContext("2d",{alpha:false});c.fillStyle="#fff";c.fillRect(0,0,width,height);c.drawImage(canvas,Math.floor((width-canvas.width)/2),Math.floor((height-canvas.height)/2));}
  const blob=await new Promise((resolve,reject)=>flat.toBlob(b=>b?resolve(b):reject(Error("Render unavailable")),"image/webp",.96));
  canvas.width=0;canvas.height=0;if(flat!==canvas){flat.width=0;flat.height=0}page.cleanup();return URL.createObjectURL(blob)
 }
 function ensure(i){
  if(!Number.isInteger(i)||i<0||i>=pdf.numPages)return Promise.reject(Error("Invalid page"));
  if(cached.has(i))return Promise.resolve(cached.get(i));
  if(pending.has(i))return pending.get(i);
  const job=queue.then(()=>render(i)).then(url=>{cached.set(i,url);return url}).catch(e=>{note();throw e}).finally(()=>pending.delete(i));
  pending.set(i,job);queue=job.catch(()=>{});return job;
 }
 function prune(keep){
  const set=new Set(keep);for(const [i,url] of cached){if(!set.has(i)){for(const el of document.querySelectorAll(".paper img[data-page]"))if(Number(el.dataset.page)===i+1&&el.getAttribute("src")===url)el.removeAttribute("src");URL.revokeObjectURL(url);cached.delete(i)}}
 }
 addEventListener("pagehide",()=>{for(const url of cached.values())URL.revokeObjectURL(url);cached.clear();pdf.destroy().catch(()=>{})},{once:true});
 return {ensure,prune};
}
(async()=>{
 try{
  const config=await fetch(new URL("sources.json",base),{cache:"no-store",credentials:"omit"});if(!config.ok)throw Error("Config unavailable");
  const value=await configuredSource(await config.json());if(!value){showState(messages.pending);return}
  showState(messages.load);
  const pdfjs=await import(new URL("pdf.min.mjs",vendor));pdfjs.GlobalWorkerOptions.workerSrc=new URL("pdf.worker.min.mjs",vendor).href;
  const task=pdfjs.getDocument({url:value,withCredentials:false,cMapUrl:vendor.href,cMapPacked:true,standardFontDataUrl:new URL("standard_fonts/",vendor).href,wasmUrl:new URL("wasm/",vendor).href,iccUrl:new URL("iccs/",vendor).href,BinaryDataFactory:LocalBinaryDataFactory,useWorkerFetch:false,disableWorkerRendering:true,enableXfa:false,useSystemFonts:true});
  const pdf=await task.promise;if(!Number.isInteger(pdf.numPages)||pdf.numPages<1||pdf.numPages>1000)throw Error("Unsupported page count");
  const page=await pdf.getPage(1),unit=page.getViewport({scale:1}),s=Math.min(300/72,Math.sqrt(12000000/(unit.width*unit.height))),width=Math.max(1,Math.ceil(unit.width*s)),height=Math.max(1,Math.ceil(unit.height*s));page.cleanup();
  const provider=makeProvider(pdf,width,height);window.cvPageProvider=provider;
  const book=$("book"),label=document.body.dataset.pageLabel,title=document.querySelector("h1").textContent;
  for(let i=1;i<=pdf.numPages;i++){const box=document.createElement("div");box.className="paper";const image=document.createElement("img");image.dataset.page=String(i);image.width=width;image.height=height;image.alt=title+" – "+label+" "+i;image.draggable=false;box.append(image);book.append(box);}
  const deep=location.hash.match(/^#page=([1-9][0-9]*)$/),wanted=deep?Math.max(0,Math.min(pdf.numPages-1,Number(deep[1])-1)):0;
  // First visible document page only; remaining pages are rendered when needed.
  book.children[wanted].querySelector("img").src=await provider.ensure(wanted);
  await script("vendor/page-flip.2.0.7.min.js");await script("vendor/qrcode.js");
  $("source-state").hidden=true;document.querySelector(".reader").hidden=false;
  await script("reader.js?v=remote1");
 }catch(err){showState(messages.fail);console.warn("CV source unavailable",err?.name||"Error");}
})();
