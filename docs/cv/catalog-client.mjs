const BASE="https://efem360.github.io";
export const DEFAULT_PERSON="kemal";
export function safePerson(value){let s=String(value??"").trim().toLowerCase();return /^[a-z0-9][a-z0-9-]{0,39}$/.test(s)?s:null}
export function safeLang(value){let s=String(value??"").trim().toLowerCase();if(s==="kh")s="km";return /^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/.test(s)?s:null}
const safeText=(v,max=160)=>typeof v==="string"&&v.trim()&&v.trim().length<=max?v.trim():null;
const safeId=v=>typeof v==="string"&&/^[a-f0-9]{32}$/.test(v)?v:null;
export function apiBase(config){
 const value=config?.secureApiBase;
 if(typeof value!=="string"||!value)throw Error("Protected API not configured");
 const u=new URL(value);
 if(u.protocol!=="https:"||u.username||u.password||u.search||u.hash||!u.hostname.endsWith(".run.app")||u.pathname!=="/"||u.port)throw Error("Invalid secure API");
 return u.origin;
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
  seen.add(id);certificates.push({id,title,description:safeText(x.description,1000)||""});
 }
 return {cvs,certificates};
}
async function getJSON(url,max=512000){
 const r=await fetch(url,{credentials:"omit",cache:"no-store",redirect:"error"});
 if(!r.ok||!/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""))throw Error("Protected API unavailable");
 const raw=await r.text();if(raw.length>max)throw Error("Response too large");return JSON.parse(raw);
}
export async function loadCatalog(config){
 const base=apiBase(config);const cat=normalizeCatalogue(await getJSON(base+"/v1/catalog"));return {...cat,base};
}
export function pageURL(base,id,n){
 if(!safeId(id)||!Number.isInteger(n)||n<1||n>1000)throw Error("Invalid protected page");
 return apiBase({secureApiBase:base})+"/v1/doc/"+id+"/pages/"+n;
}
export async function loadManifest(base,id){
 if(!safeId(id))throw Error("Invalid source");
 const m=await getJSON(apiBase({secureApiBase:base})+"/v1/doc/"+id+"/manifest",4000);
 if(!Number.isInteger(m.pages)||m.pages<1||m.pages>1000||!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<1||m.height<1||m.width*m.height>12500000)throw Error("Invalid dimensions");
 return {pages:m.pages,width:m.width,height:m.height};
}
export async function loadPage(base,id,n){
 const r=await fetch(pageURL(base,id,n),{credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer"});
 if(!r.ok||!/^image\/webp(?:;|$)/i.test(r.headers.get("content-type")||""))throw Error("Raster page unavailable");
 const b=await r.blob();if(!b.size||b.size>16000000)throw Error("Invalid raster page");
 const h=new Uint8Array(await b.slice(0,12).arrayBuffer());
 if(h.length<12||String.fromCharCode(...h.slice(0,4))!=="RIFF"||String.fromCharCode(...h.slice(8,12))!=="WEBP")throw Error("Unexpected content");
 return b;
}
export async function loadBadges(config){return getJSON(apiBase(config)+"/v1/badges")}
export function genericRoute(person,lang){const p=safePerson(person),l=safeLang(lang);if(!p||!l)throw Error("Invalid route");return "/cv/?person="+encodeURIComponent(p)+"&lang="+encodeURIComponent(l)}
export function routeFor(person,lang,legacy=false){const p=safePerson(person),l=safeLang(lang);return legacy&&p===DEFAULT_PERSON&&["tr","en"].includes(l)?"/cv/"+l+"/":genericRoute(p,l)}
export function shareURL(person,lang,page,legacy=false){return BASE+routeFor(person,lang,legacy)+"#page="+Math.max(1,Number(page)||1)}
