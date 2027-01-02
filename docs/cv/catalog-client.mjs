const BASE="https://efem360.github.io";
const EDGE="https://efem360-portfolio-preview.kemalkalender18.workers.dev/api";
export const DEFAULT_PERSON="kemal";
export function safePerson(value){let s=String(value??"").trim().toLowerCase();return /^[a-z0-9][a-z0-9-]{0,39}$/.test(s)?s:null}
export function safeLang(value){let s=String(value??"").trim().toLowerCase();if(s==="kh")s="km";return /^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/.test(s)?s:null}
const safeText=(v,max=160)=>typeof v==="string"&&v.trim()&&v.trim().length<=max?v.trim():null;
const safeId=v=>typeof v==="string"&&/^[a-f0-9]{32}$/.test(v)?v:null;
// Optional bounded browser cache of publisher-provided WebP only. The live
// API must confirm the opaque render revision on EACH new open before reuse.
const CACHE_NAME="portfolio-raster-v1",CACHE_TTL=24*60*60*1000;
async function rasterCache(key){
 if(typeof globalThis.caches==="undefined"||typeof globalThis.location==="undefined")return null;
 try{
  const c=await caches.open(CACHE_NAME),url=new URL("/cv/.viewer-cache/"+key,location.origin).href;
  let saved=null;try{
   const response=await c.match(url);
   if(response){const raw=await response.text();if(raw.length<=12*1024*1024){const x=JSON.parse(raw);
    if(safeId(x.revision)&&Number.isFinite(x.savedAt)&&Date.now()-x.savedAt>=0&&Date.now()-x.savedAt<CACHE_TTL)saved=x;
   }}
  }catch{}
  if(!saved)await c.delete(url);
  return {saved,clear:()=>c.delete(url).catch(()=>{}),write:async value=>{try{
   const body=JSON.stringify({...value,savedAt:Date.now()});if(body.length>12*1024*1024)return;
   await c.delete(url);await c.put(url,new Response(body,{headers:{"content-type":"application/json"}}));
   const keys=await c.keys();for(const old of keys.slice(0,Math.max(0,keys.length-12)))await c.delete(old);
  }catch{}}};
 }catch{return null}
}
export function apiBase(config){
 const value=config?.protectedScriptEndpoint;
 if(value===EDGE)return EDGE;
 if(typeof value!=="string"||!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(value))throw Error("Protected API not configured");
 return config?.edgeEnabled===true&&config?.edgeEndpoint===EDGE?EDGE:value;
}
export function safeDocumentCategory(value){return ['technical','participation','certificate','honor','other'].includes(value)?value:'other'}
export function safeInstitutionIcon(x){
 if(!x||typeof x!=="object"||!(/^(?:[1-9][0-9]{0,5}|other-[123])$/).test(x.code))return null;
 if(/^other-[123]$/.test(x.code)&&x.src===undefined)return {code:x.code};
 if(typeof x.src!=="string"||x.src.length>23000)return null;
 if(x.src==="/assets/badges/institutions/"+x.code+".webp"||/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(x.src))return {code:x.code,src:x.src};
 return null;
}
export function normalizeCatalogue(cat){
 if(!cat||cat.schemaVersion!==3||!Array.isArray(cat.cvs)||cat.cvs.length>500||!Array.isArray(cat.certificates)||cat.certificates.length>500)throw Error("Invalid protected catalogue");
 const cvs=[],certificates=[],seen=new Set();
 const rejectRaw=x=>["url","mediaUrl","previewUrl","drivePublicApiKey","fileId","mediaKind"].some(k=>k in (x||{}));
 for(const x of cat.cvs){
  if(!x||rejectRaw(x)||x.kind!=="cv")throw Error("Unsafe CV catalogue");
  const id=safeId(x.id),personId=safePerson(x.personId),language=safeLang(x.language),displayName=safeText(x.displayName,90),title=safeText(x.title);
  if(!id||!personId||!language||!displayName||!title)continue;
  const key=personId+"|"+language;if(seen.has(key)||seen.has(id))throw Error("Duplicate CV");
  seen.add(key);seen.add(id);cvs.push({id,personId,language,displayName,title,description:safeText(x.description,1000)||""});
 }
 for(const x of cat.certificates){
  if(!x||rejectRaw(x)||x.kind!=="document")throw Error("Unsafe document catalogue");
  const id=safeId(x.id),title=safeText(x.title);
  if(!id||!title||seen.has(id))continue;
  seen.add(id);certificates.push({id,title,description:safeText(x.description,1000)||"",category:safeDocumentCategory(x.category),icon:safeInstitutionIcon(x.icon),institution:safeText(x.institution,120)||""});
 }
 return {cvs,certificates};
}
function endpoint(base,op,args={}){
 const u=new URL(apiBase({protectedScriptEndpoint:base}));
 u.searchParams.set("op",op);
 for(const [k,v] of Object.entries(args))u.searchParams.set(k,String(v));
 return u.href;
}
async function getJSON(url,max=512000){
 const r=await fetch(url,{credentials:"omit",cache:"no-store",redirect:"follow",referrerPolicy:"no-referrer"});
 if(r.url){const u=new URL(r.url);if(u.protocol!=="https:"||(!["script.google.com","script.googleusercontent.com"].includes(u.hostname)&&u.origin+u.pathname!==EDGE))throw Error("Unexpected API redirect")}
 if(!r.ok||!/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""))throw Error("Protected API unavailable");
 const raw=await r.text();if(raw.length>max)throw Error("Response too large");
 const data=JSON.parse(raw);if(data?.ok!==true)throw Error("Protected API unavailable");return data;
}
// Some consumers only retain the selected API base, not the complete config.
// During an edge transport failure, read the fixed, same-origin public config
// and attempt the exact allowlisted protected raster origin once.
async function getRasterJSON(base,op,args,max){
 try{return await getJSON(endpoint(base,op,args),max)}
 catch(err){
  if(base!==EDGE||!["manifest","page","preview","bundle"].includes(op)||
     (!(err instanceof TypeError)&&err?.message!=="Protected API unavailable"))throw err;
  const configURL=BASE+"/cv/sources.json";
  const response=await fetch(configURL,{credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"});
  if(!response.ok||(response.url&&response.url!==configURL)||
     !/^application\/json(?:;|$)/i.test(response.headers.get("content-type")||""))throw err;
  const text=await response.text();if(text.length>8192)throw err;
  const config=JSON.parse(text),origin=config.protectedScriptEndpoint;
  if(config.edgeEnabled!==true||config.edgeEndpoint!==EDGE||typeof origin!=="string"||
     !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(origin))throw err;
  return getJSON(endpoint(origin,op,args),max);
 }
}
export async function loadCatalog(config,{documentCategories=false}={}){
 const base=apiBase(config);try{
 const cat=normalizeCatalogue(await getJSON(endpoint(base,"catalog",documentCategories?{documentCategories:1}:{}),2000000));return {...cat,base};
 }catch(err){if(base===EDGE&&config.edgeEnabled===true)return loadCatalog({...config,edgeEnabled:false},{documentCategories});throw err}
}
export function pageURL(base,id,n){
 if(!safeId(id)||!Number.isInteger(n)||n<1||n>1000)throw Error("Invalid protected page");
 return endpoint(base,"page",{id,n});
}
function checkedManifest(m){
 if(!m||!Number.isInteger(m.pages)||m.pages<1||m.pages>1000||!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<1||m.height<1||m.width*m.height>12500000)throw Error("Invalid dimensions");
 return {pages:m.pages,width:m.width,height:m.height};
}
export async function loadManifest(base,id){
 if(!safeId(id))throw Error("Invalid source");
 return checkedManifest(await getRasterJSON(base,"manifest",{id},4000));
}
function rasterBlob(r){
 if(!r||r.mime!=="image/webp"||typeof r.data!=="string"||r.data.length>16*1024*1024)throw Error("Invalid raster page");
 const raw=atob(r.data),h=Uint8Array.from(raw,c=>c.charCodeAt(0));
 if(h.length<12||h.length>12*1024*1024||String.fromCharCode(...h.slice(0,4))!=="RIFF"||String.fromCharCode(...h.slice(8,12))!=="WEBP")throw Error("Unexpected content");
 return new Blob([h],{type:"image/webp"});
}
export async function loadPage(base,id,n){
 pageURL(base,id,n); // Validate the same public page coordinates before either request.
 return rasterBlob(await getRasterJSON(base,"page",{id,n},17*1024*1024));
}
function decodeBundle(result){
 const manifest=checkedManifest(result.manifest);
 if(result.mode==="individual")return null;
 if(result.mode!=="bundle"||manifest.pages>16||!Array.isArray(result.pages)||result.pages.length!==manifest.pages)throw Error("Invalid document bundle");
 let total=0;
 const blobs=result.pages.map((page,i)=>{
  if(page?.n!==i+1)throw Error("Invalid bundle page order");
  const blob=rasterBlob(page);total+=blob.size;if(total>8*1024*1024)throw Error("Document too large");return blob;
 });
 return {manifest,blobs};
}
// Optional newer API: one protected request returns the same cached raster set.
export async function loadBundle(base,id){
 if(!safeId(id))throw Error("Invalid source");
 let result;
 try{result=await getRasterJSON(base,"bundle",{id},12*1024*1024)}
 catch(err){if(err?.message==="Protected API unavailable")return null;throw err}
 return decodeBundle(result);
}
function onlyKeys(value,allowed){
 return value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).every(key=>allowed.includes(key));
}
function checkedOpenCatalogue(raw){
 if(!onlyKeys(raw,["schemaVersion","cvs","certificates"])||!Array.isArray(raw.cvs)||!Array.isArray(raw.certificates))throw Error("Invalid protected catalogue");
 if(raw.cvs.some(row=>!onlyKeys(row,["id","kind","title","description","personId","language","displayName"]))||
    raw.certificates.some(row=>!onlyKeys(row,["id","kind","title","description"])))throw Error("Unsafe CV catalogue");
 return normalizeCatalogue(raw);
}
// Optional combined opening: route selection, sanitized catalogue and exact
// raster bundle in one protected API round trip. Never trust an unmatched ID.
export async function loadOpenDocument(config,person,language){
 if(config?.documentOpenEnabled!==true)return null;
 const base=apiBase(config),personId=safePerson(person),lang=safeLang(language);
 if(!personId||!lang)throw Error("Invalid route");
 let result;const cache=await rasterCache("cv-"+personId+"-"+lang);
 const args={personId,lang,...(cache?{cache:1,...(cache.saved?{known:cache.saved.revision}:{})}:{})};
 try{result=await getJSON(endpoint(base,"open",args),14*1024*1024)}
 catch(err){await cache?.clear();if(base===EDGE&&config.edgeEnabled===true)return loadOpenDocument({...config,edgeEnabled:false},person,language);if(err?.message==="Protected API unavailable")return null;throw err}
 if(!onlyKeys(result,["ok","mode","catalog","id","manifest","pages","revision"]))throw Error("Unsafe opening response");
 const catalog={...checkedOpenCatalogue(result.catalog),base};
 const matches=catalog.cvs.filter(row=>row.personId===personId&&row.language===lang);
 if(result.mode==="not-found"){
  if(matches.length||"id" in result||"manifest" in result||"pages" in result)throw Error("Invalid missing document response");
  return {mode:"not-found",catalog,row:null,packed:null};
 }
 if(matches.length!==1||result.id!==matches[0].id)throw Error("Invalid opening source");
 if(!onlyKeys(result.manifest,["pages","width","height"]))throw Error("Invalid opening manifest");
 if(result.mode==="cached"){
  if(!cache?.saved||result.revision!==cache.saved.revision||!safeId(result.revision)||result.id!==cache.saved.id||"pages" in result)throw Error("Invalid cached opening");
  const expected=checkedManifest(result.manifest),cached=cache.saved;
  if(JSON.stringify(expected)!==JSON.stringify(cached.manifest))throw Error("Changed cached geometry");
  try{return {mode:"bundle",catalog,row:matches[0],revision:result.revision,packed:decodeBundle({mode:"bundle",manifest:expected,pages:cached.pages})}}
  catch(err){await cache.clear();return loadOpenDocument({...config,documentOpenEnabled:true},person,language)}
 }
 if(result.mode==="individual"){
  if("pages" in result)throw Error("Invalid individual opening");
  checkedManifest(result.manifest);
  return {mode:"individual",catalog,row:matches[0],packed:null};
 }
 if(result.mode!=="bundle"||!Array.isArray(result.pages)||result.pages.some(page=>!onlyKeys(page,["n","mime","data"])))throw Error("Invalid document bundle");
 const packed=decodeBundle(result);
 if(cache&&safeId(result.revision))await cache.write({id:result.id,revision:result.revision,manifest:packed.manifest,pages:result.pages});
 return {mode:"bundle",catalog,row:matches[0],revision:safeId(result.revision),packed};
}
// Dedicated bounded raster metadata, no catalogue/manifest fan-out. Unsupported deployments return null.
export async function loadRouteCover(config,person,language,requestedPage=1){
 if(config?.documentOpenEnabled!==true)return null;
 const base=apiBase(config),personId=safePerson(person),lang=safeLang(language);
 if(!personId||!lang)throw Error("Invalid route");
 const requested=Number.isSafeInteger(requestedPage)&&requestedPage>0?Math.min(1000,requestedPage):1;
 let result;try{result=await getJSON(endpoint(base,"cover",{personId,lang,n:requested}),17*1024*1024)}
 catch(err){if(base===EDGE&&config.edgeEnabled===true)return loadRouteCover({...config,edgeEnabled:false},person,language,requested);if(err?.message==="Protected API unavailable")return null;throw err}
 if(!onlyKeys(result,["ok","mode","id","revision","title","manifest","n","mime","data"])||result.mode!=="cover"||!safeId(result.id)||!safeId(result.revision)||!safeText(result.title)||!onlyKeys(result.manifest,["pages","width","height"]))throw Error("Invalid route cover");
 const manifest=checkedManifest(result.manifest),index=Math.min(manifest.pages,requested)-1;
 if(result.n!==index+1)throw Error("Invalid cover page");
 return {id:result.id,revision:result.revision,title:result.title,manifest,page:rasterBlob(result),index};
}
// Load the first requested page and its independently protected manifest together.
// Other page numbers must still be clamped against the manifest before requesting.
export async function loadOpeningPage(base,id,requestedPage=1){
 const requested=Number.isSafeInteger(requestedPage)&&requestedPage>0?requestedPage:1;
 if(requested===1){
  const [manifest,page]=await Promise.all([loadManifest(base,id),loadPage(base,id,1)]);
  return {manifest,page,index:0};
 }
 const manifest=await loadManifest(base,id),index=Math.min(manifest.pages,requested)-1;
 return {manifest,page:await loadPage(base,id,index+1),index};
}
// A compact preview needs only the first raster and its protected geometry.
export async function loadDocumentPreview(base,id){
 if(!safeId(id))throw Error("Invalid source");
 let packed;const cache=await rasterCache("doc-"+id),args={id,...(cache?{cache:1,...(cache.saved?{known:cache.saved.revision}:{})}:{})};
 try{packed=await getRasterJSON(base,"preview",args,17*1024*1024)}
 catch(err){await cache?.clear();if(err?.message==="Protected API unavailable")return loadOpeningPage(base,id,1);throw err}
 if(packed.mode==="cached"){
  if(!onlyKeys(packed,["ok","mode","manifest","revision"])||!cache?.saved||packed.revision!==cache.saved.revision||!safeId(packed.revision))throw Error("Invalid cached preview");
  const manifest=checkedManifest(packed.manifest);if(JSON.stringify(manifest)!==JSON.stringify(cache.saved.manifest))throw Error("Changed cached geometry");
  try{return {manifest,page:rasterBlob(cache.saved),index:0}}
  catch(err){await cache.clear();return loadDocumentPreview(base,id)}
 }
 if(!onlyKeys(packed,["ok","manifest","mime","data","revision"])||
    !onlyKeys(packed.manifest,["pages","width","height"]))throw Error("Invalid protected preview");
 const manifest=checkedManifest(packed.manifest),page=rasterBlob(packed);
 if(cache&&safeId(packed.revision))await cache.write({revision:packed.revision,manifest,mime:packed.mime,data:packed.data});
 return {manifest,page,index:0};
}
export async function loadInstitutionSummary(config){
 const base=apiBase(config);let result;try{result=await getJSON(endpoint(base,"institutions"),600000)}catch(err){if(base===EDGE&&config.edgeEnabled===true)return loadInstitutionSummary({...config,edgeEnabled:false});throw err}
 if(!onlyKeys(result,["ok","schemaVersion","institutions"])||result.schemaVersion!==1||!Array.isArray(result.institutions)||result.institutions.length>100)throw Error("Invalid institution summary");
 const seen=new Set(),out=[];
 for(const item of result.institutions){
  if(!onlyKeys(item,["institution","icon"]))throw Error("Invalid institution summary");
  const institution=safeText(item.institution,120),icon=safeInstitutionIcon(item.icon);
  if(!institution||!icon?.src||!(/^[1-9][0-9]{0,5}$/).test(icon.code)||seen.has(icon.code))throw Error("Invalid institution summary");
  seen.add(icon.code);out.push({institution,icon});
 }
 return out;
}
export async function loadBadges(config){return getJSON(endpoint(apiBase({...config,edgeEnabled:false}),"badges"))}
export function genericRoute(person,lang){const p=safePerson(person),l=safeLang(lang);if(!p||!l)throw Error("Invalid route");return "/cv/?person="+encodeURIComponent(p)+"&lang="+encodeURIComponent(l)}
export function routeFor(person,lang,legacy=false){const p=safePerson(person),l=safeLang(lang);return legacy&&p===DEFAULT_PERSON&&["tr","en"].includes(l)?"/cv/"+l+"/":genericRoute(p,l)}
export function shareURL(person,lang,page,legacy=false){return BASE+routeFor(person,lang,legacy)+"#page="+Math.max(1,Number(page)||1)}
