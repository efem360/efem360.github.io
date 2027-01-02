// SPDX-License-Identifier: GPL-3.0-or-later
// Public GET returns only metadata/raster JSON. Worker POST requires HMAC.
const MAX_BYTES=25*1024*1024, MAX_PAGES=1000, MAX_PIXELS=12500000;
// Bound each bundled response; larger documents retain the protected per-page route.
const MAX_BUNDLE_PAGES=16, MAX_BUNDLE_BYTES=8*1024*1024;
const P=()=>PropertiesService.getScriptProperties();
const json=x=>ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
function fail(){return json({ok:false,error:'unavailable'})}
const validId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const validVersion=x=>typeof x==='string'&&/^[a-f0-9]{24}$/.test(x);
const validRun=x=>typeof x==='string'&&/^[a-f0-9]{24}$/.test(x);
const clean=(x,n=160)=>typeof x==='string'&&x.trim()&&x.trim().length<=n&&!x.startsWith('=')?x.trim():null;
const enabled=x=>x===true||typeof x==='string'&&x.trim().toUpperCase()==='TRUE';
function hex(bytes){return bytes.map(b=>((b+256)%256).toString(16).padStart(2,'0')).join('')}
function digest(s){return hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8))}
function driveLink(x){
 if(typeof x!=='string'||x.startsWith('='))return null;
 const m=x.trim().match(/^https:\/\/drive\.google\.com\/(?:file\/d\/([A-Za-z0-9_-]{15,150})(?:\/(?:view|preview)\/?)?|open\?id=([A-Za-z0-9_-]{15,150}))(?:[?&][^#]*)?$/);
 if(!m)return null;const k=x.match(/[?&]resourcekey=([A-Za-z0-9_-]+)/i);return {file:m[1]||m[2],key:k?k[1]:null};
}
function sheetId(){const id=P().getProperty('PORTFOLIO_SHEET_ID');if(!id)throw Error('configuration');return id}
function sheetRows(sheet,width){
 const end=sheet.getLastRow();if(end<2)return [];
 if(end>10001)throw Error('row limit');
 const r=sheet.getRange(2,1,end-1,width),v=r.getValues(),f=r.getFormulas(),rich=r.getRichTextValues();
 const linkIndex=sheet.getName()==='CV'?2:1;
 return v.filter((row,i)=>{if(f[i].some(Boolean))return false;const link=rich[i][linkIndex];if(link&&link.getLinkUrl())row[linkIndex]=link.getLinkUrl();return true});
}
function documentCategory(value){
 const categories={'Teknik belge':'technical','Katılım belgesi':'participation','Sertifika':'certificate','Onur belgesi':'honor','Diğer belge':'other'};
 return Object.prototype.hasOwnProperty.call(categories,value)?categories[value]:'other';
}
function parseRows(cvs,docs){
 const out=[],seen={};
 function add(key,r){seen[key]=(seen[key]||0)+1;out.push([key,r])}
 for(const r of cvs){
  if(!enabled(r[3]))continue;
  let language=(clean(r[0],20)||'').toLowerCase();if(language==='kh')language='km';
  const personId=(clean(r[4],40)||'').toLowerCase(),title=clean(r[1]),displayName=clean(r[5],90),link=driveLink(r[2]);
  if(!/^[a-z0-9][a-z0-9-]{0,39}$/.test(personId)||!/^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/.test(language)||!title||!displayName||!link)continue;
  add('cv:'+personId+':'+language,{id:digest('cv:'+link.file+':'+personId+':'+language).slice(0,32),kind:'cv',personId,language,title,displayName,description:clean(r[6],1000)||'',link,want:'pdf'});
 }
 for(const r of docs){
  if(!enabled(r[2]))continue;
  const title=clean(r[0]),link=driveLink(r[1]),want=(clean(r[3],12)||'auto').toLowerCase();
  if(!title||!link||!['pdf','image','auto'].includes(want))continue;
  add('document:'+link.file,{id:digest('doc:'+link.file).slice(0,32),kind:'document',title,description:clean(r[4],1000)||'',category:documentCategory(r[5]),iconChoice:clean(r[6],120)||'',link,want});
 }
 return out.filter(([key])=>seen[key]===1).map(([,r])=>r);
}
function rows(kind){
 const ss=SpreadsheetApp.openById(sheetId()),cv=kind==='document'?null:ss.getSheetByName('CV'),docs=kind==='cv'?null:ss.getSheetByName('Belgeler');
 if((kind!=='document'&&!cv)||(kind!=='cv'&&!docs))throw Error('sheets');
 return parseRows(cv?sheetRows(cv,Math.min(7,cv.getMaxColumns())):[],docs?sheetRows(docs,Math.min(7,docs.getMaxColumns())):[]);
}
function resolve(row){
 const f=row.link.key?DriveApp.getFileByIdAndResourceKey(row.link.file,row.link.key):DriveApp.getFileById(row.link.file);
 const mime=f.getMimeType(),size=f.getSize();
 if(f.isTrashed()||f.getSharingAccess()!==DriveApp.Access.PRIVATE||size<1||size>MAX_BYTES)throw Error('unapproved source');
 const image=['image/png','image/jpeg','image/webp'].includes(mime);
 if(row.want==='pdf'?mime!=='application/pdf':row.want==='image'?!image:!image&&mime!=='application/pdf')throw Error('type');
 return {...row,f,mime,version:digest(row.link.file+':'+f.getLastUpdated().getTime()+':'+size).slice(0,24)};
}
function activeSource(id,ver,kind){
 if(!validId(id))throw Error('id');
 const row=rows(kind).find(x=>x.id===id);if(!row)throw Error('inactive');
 const r=resolve(row);if(ver&&r.version!==ver)throw Error('changed');
 return r;
}
function listActive(kind){
 const out=[];for(const r of rows(kind)){try{out.push(resolve(r))}catch(_){}}
 return out;
}
// Metadata-only acceleration for the catalogue. No caching of permission
// decisions: each request reads current sheet rows and fresh Drive metadata.
// The original DriveApp checks remain authoritative for every raster/worker.
function batchCatalogue(kind){
 const requested=rows(kind);
 const direct=row=>{try{return resolve(row)}catch(_){return null}};
 if(requested.length<8)return requested.map(direct).filter(Boolean);
 let token;
 try{token=ScriptApp.getOAuthToken()}catch(_){return requested.map(direct).filter(Boolean)}
 const out=[];
 for(let i=0;i<requested.length;i+=80){
  const chunk=requested.slice(i,i+80);let responses;
  try{responses=driveMetadataBatch(chunk,token)}catch(_){return out.concat(requested.slice(i).map(direct).filter(Boolean))}
  for(let j=0;j<chunk.length;j++){
   const row=chunk[j];let result;
   try{if(responses[j]?.status===200)result=metadataRow(row,responses[j].data)}catch(_){}
   // Unknown or incomplete fields, non-owner items, and per-file errors are
   // checked by the original implementation, never guessed as public-ready.
   if(result===undefined)result=direct(row);
   if(result)out.push(result);
  }
 }
 return out;
}
// Google Drive batch is one HTTP request (up to 100 metadata operations).
// No document bytes are sent or fetched here. Keep the original file access
// check as the fallback if the Drive API is disabled or the response is invalid.
function driveMetadataBatch(chunk,token){
 const fields='id,ownedByMe,trashed,mimeType,size,modifiedTime,permissions(type,role,view)';
 const boundary='portfolio_'+Utilities.getUuid().replace(/-/g,'');
 const body=chunk.map((r,i)=>[
  '--'+boundary,'Content-Type: application/http','Content-ID: <p'+i+'>','',
  'GET /drive/v3/files/'+encodeURIComponent(r.link.file)+'?fields='+encodeURIComponent(fields)+' HTTP/1.1',
  ...(r.link.key?['X-Goog-Drive-Resource-Keys: '+r.link.file+'/'+r.link.key]:[]),'',''
 ].join('\r\n')).join('')+'--'+boundary+'--\r\n';
 const response=UrlFetchApp.fetch('https://www.googleapis.com/batch/drive/v3',{
  method:'post',contentType:'multipart/mixed; boundary='+boundary,payload:body,
  headers:{Authorization:'Bearer '+token},muteHttpExceptions:true,followRedirects:false
 });
 if(response.getResponseCode()!==200)throw Error('metadata unavailable');
 const headers=response.getAllHeaders(),key=Object.keys(headers).find(k=>k.toLowerCase()==='content-type');
 return parseMetadataBatch(String(headers[key]||''),response.getContentText(),chunk.length);
}
function parseMetadataBatch(type,body,count){
 const m=type.match(/^multipart\/mixed\s*;[^\r\n]*boundary=(?:"([A-Za-z0-9_.-]+)"|([A-Za-z0-9_.-]+))/i);
 if(!m||body.length>2000000)throw Error('batch format');
 const boundary=m[1]||m[2],parts=body.replace(/\r\n/g,'\n').split('\n--'+boundary);
 // The first boundary may be at the beginning rather than after a newline.
 const first=parts[0];if(first.startsWith('--'+boundary+'\n'))parts[0]=first.slice(boundary.length+2);
 else if(first.trim()!=='')throw Error('batch preamble');
 const result=new Array(count);
 for(let part of parts){
  part=part.trim();if(!part||part==='--')continue;
  const divider=part.indexOf('\n\n');if(divider<0)throw Error('batch part');
  const head=part.slice(0,divider),id=head.match(/^Content-ID:\s*<response-p(\d+)>\s*$/im);
  if(!id)throw Error('batch id');
  const index=Number(id[1]);if(index<0||index>=count||result[index])throw Error('batch order');
  const rest=part.slice(divider+2),sep=rest.indexOf('\n\n'),status=rest.match(/^HTTP\/1\.[01] (\d{3})(?: |\n)/);
  if(sep<0||!status)throw Error('batch response');
  result[index]={status:Number(status[1]),data:Number(status[1])===200?JSON.parse(rest.slice(sep+2)):null};
 }
 if(result.filter(Boolean).length!==count)throw Error('batch incomplete');
 return result;
}
function metadataRow(row,m){
 // Only an authoritative owner response with complete permissions is usable.
 if(!m||m.id!==row.link.file||m.ownedByMe!==true||typeof m.trashed!=='boolean'||!Array.isArray(m.permissions)||
    !m.permissions.some(p=>p.type==='user'&&p.role==='owner')||
    m.permissions.some(p=>!['user','group','domain','anyone'].includes(p.type)||typeof p.role!=='string'))return undefined;
 if(m.trashed||m.permissions.some(p=>['domain','anyone'].includes(p.type)||p.view==='published'))return null;
 const size=Number(m.size),updated=Date.parse(m.modifiedTime),mime=m.mimeType;
 if(!Number.isSafeInteger(size)||!Number.isFinite(updated)||typeof mime!=='string')return undefined;
 const image=['image/png','image/jpeg','image/webp'].includes(mime);
 if(size<1||size>MAX_BYTES||(row.want==='pdf'?mime!=='application/pdf':row.want==='image'?!image:!image&&mime!=='application/pdf'))return null;
 return {...row,mime,version:digest(row.link.file+':'+updated+':'+size).slice(0,24)};
}
function privateRoot(){
 const id=P().getProperty('PORTFOLIO_CACHE_FOLDER_ID');if(!id)throw Error('configuration');
 const f=DriveApp.getFolderById(id);if(f.isTrashed()||f.getSharingAccess()!==DriveApp.Access.PRIVATE)throw Error('cache sharing');return f;
}
function readReady(id){
 try{const x=JSON.parse(P().getProperty('READY_'+id)||'null');return x&&validVersion(x.version)&&typeof x.folder==='string'&&Number.isInteger(x.pages)&&x.pages>=1&&x.pages<=MAX_PAGES&&Number.isInteger(x.width)&&Number.isInteger(x.height)&&x.width>0&&x.height>0&&x.width*x.height<=MAX_PIXELS?x:null}catch(_){return null}
}
function folderName(id,version,run){
 if(!validId(id)||!validVersion(version)||!validRun(run))throw Error('run');
 return 'pv-'+id+'-'+version+'-'+run;
}
function checkedFolder(fid){
 const root=privateRoot(),f=DriveApp.getFolderById(fid);
 if(f.isTrashed()||f.getSharingAccess()!==DriveApp.Access.PRIVATE||!/^pv-[a-f0-9]{32}-[a-f0-9]{24}-[a-f0-9]{24}$/.test(f.getName()))throw Error('folder');
 let ok=false;const par=f.getParents();while(par.hasNext())if(par.next().getId()===root.getId())ok=true;
 if(!ok)throw Error('outside cache');return f;
}
function stageFolder(id,version,run,create){
 const root=privateRoot(),name=folderName(id,version,run),it=root.getFoldersByName(name);
 if(it.hasNext()){const f=it.next();if(it.hasNext())throw Error('duplicate');return checkedFolder(f.getId())}
 if(!create)throw Error('staging missing');
 return checkedFolder(root.createFolder(name).getId());
}
function singleFile(folder,name){
 const it=folder.getFilesByName(name);if(!it.hasNext())throw Error('missing');
 const f=it.next();if(it.hasNext()||f.isTrashed())throw Error('duplicate');return f;
}
function trashCache(fid){try{checkedFolder(fid).setTrashed(true)}catch(_){}}
function pending(r){const m=readReady(r.id);return !m||m.version!==r.version}
function badgeState(){try{return JSON.parse(P().getProperty('BADGE_META')||'null')}catch(_){return null}}
const BADGE_INTERVAL_MS=24*60*60*1000;
function badgeDue(){const b=badgeState(),attempt=Number(P().getProperty('BADGE_ATTEMPT_AT')||0),last=Math.max(Number.isFinite(b?.at)?b.at:0,Number.isFinite(attempt)?attempt:0);return !last||Date.now()-last>=BADGE_INTERVAL_MS}
// Claim refresh atomically when an authenticated worker starts. Render jobs
// also call work, so checking only the visitor dispatch counter is insufficient.
function claimBadgeRefresh(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(500))return false;
 try{if(!badgeDue())return false;P().setProperty('BADGE_ATTEMPT_AT',String(Date.now()));return true}finally{lock.releaseLock()}
}
function badgeData(){
 try{const b=badgeState();if(!b||!b.file)return {schemaVersion:1,google:null,github:null};
  const root=privateRoot(),file=DriveApp.getFileById(b.file),parents=file.getParents();let parent=false;
  while(parents.hasNext())if(parents.next().getId()===root.getId())parent=true;
  if(!parent||file.getName()!=='portfolio-public-badges.json'||file.isTrashed())throw Error('badges');
  return JSON.parse(file.getBlob().getDataAsString());
 }catch(_){return {schemaVersion:1,google:null,github:null}}
}
function dispatch(reason){
 if(!['render','badges'].includes(reason))return;
 const lock=LockService.getScriptLock();if(!lock.tryLock(500))return;
 try{
  const props=P(),repo=props.getProperty('PORTFOLIO_WORKER_REPO'),token=props.getProperty('PORTFOLIO_ACTIONS_TOKEN');
  // Only the original public portfolio repository; never dispatch a paid private runner.
  if(repo!=='efem360/efem360.github.io'||!token)return;
  const now=Date.now(),day=new Date(now).toISOString().slice(0,10);
  let s;try{s=JSON.parse(props.getProperty('DISPATCH_STATE')||'{}')}catch(_){s={}}
  if(s.day!==day)s={day,render:0,badges:0,last:0};
  if(now-(s.last||0)<60000||reason==='badges'&&s.badges>=1||reason==='render'&&s.render>=30)return;
  s.last=now;s[reason]=(s[reason]||0)+1;props.setProperty('DISPATCH_STATE',JSON.stringify(s));
  const repository=UrlFetchApp.fetch('https://api.github.com/repos/'+repo,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},muteHttpExceptions:true,followRedirects:false});
  if(repository.getResponseCode()!==200)return;const meta=JSON.parse(repository.getContentText());
  if(meta.full_name!==repo||meta.private!==false||meta.visibility!=='public'||meta.default_branch!=='main')return;
  const response=UrlFetchApp.fetch('https://api.github.com/repos/'+repo+'/actions/workflows/portfolio-render.yml/dispatches',{method:'post',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},contentType:'application/json',payload:JSON.stringify({ref:'main'}),muteHttpExceptions:true,followRedirects:false});
  if(![200,204].includes(response.getResponseCode()))console.warn('Worker dispatch unavailable: '+response.getResponseCode());
 }catch(_){console.warn('Worker dispatch failed')}finally{lock.releaseLock()}
}
function publicRow(r){
 const redact=x=>x.replace(/https?:\/\/[^\s<>]+/gi,'[link]');
 const o={id:r.id,kind:r.kind,title:redact(r.title),description:redact(r.description)};
 if(r.kind==='cv')Object.assign(o,{personId:r.personId,language:r.language,displayName:redact(r.displayName)});
 return o;
}
function manifest(r){
 const m=readReady(r.id);if(!m||m.version!==r.version){dispatch('render');throw Error('pending')}
 return m;
}
function pageName(n){return 'page-'+String(n).padStart(4,'0')+'.webp'}
function webp(bytes){
 return bytes.length>=12&&[82,73,70,70].every((v,i)=>(bytes[i]&255)===v)&&[87,69,66,80].every((v,i)=>(bytes[8+i]&255)===v)
}
// Only explicitly published public branding assets; certificate source links stay private.
function registryRows(values){
 const names=new Map(),codes=new Map();
 for(const row of values){
  const code=String(row[0]??'').trim(),name=clean(row[1],120),link=clean(row[2],500);
  if(!name||!link||!enabled(row[3])||!/^(?:[1-9][0-9]{0,5}|other-[123])$/.test(code))continue;
  const record={code,name,link};names.set(name,names.has(name)?null:record);codes.set(code,codes.has(code)?null:record);
 }
 return new Map([...names].filter(([,r])=>r&&codes.get(r.code)===r));
}
function institutionRegistry(){
 try{const sheet=SpreadsheetApp.openById(sheetId()).getSheetByName('Kurum İkonları');if(!sheet||sheet.getLastRow()<2||sheet.getLastRow()>1001)return new Map();
  const range=sheet.getRange(2,1,sheet.getLastRow()-1,5),values=range.getValues(),formulas=range.getFormulas(),rich=range.getRichTextValues();
  return registryRows(values.filter((r,i)=>{if(formulas[i].some(Boolean))return false;const l=rich[i][2];if(l&&l.getLinkUrl())r[2]=l.getLinkUrl();return true}));
 }catch(_){return new Map()}
}
function institutionIcon(record){
 if(!record)return null;
 if(/^other-[123]$/.test(record.code)&&record.link==='Hazır tasarım')return {code:record.code};
 const staticPath='/assets/badges/institutions/'+record.code+'.webp';
 if(record.link==='https://efem360.github.io'+staticPath)return {code:record.code,src:staticPath};
 // New logos may be explicitly published from Drive. A small checked raster is
 // cached server-side and returned inline, not as a private Drive URL.
 const link=driveLink(record.link);if(!link)return null;
 try{
  const key='logo:'+digest(record.link).slice(0,32),cache=CacheService.getScriptCache(),cached=cache.get(key);
  if(cached)return {code:record.code,src:cached};
  const file=link.key?DriveApp.getFileByIdAndResourceKey(link.file,link.key):DriveApp.getFileById(link.file);
  const mime=file.getMimeType();if(file.isTrashed()||!['image/png','image/webp'].includes(mime)||file.getSize()<12||file.getSize()>16384)return null;
  const bytes=file.getBlob().getBytes();if(bytes.length>16384)return null;
  const png=[137,80,78,71,13,10,26,10].every((v,i)=>(bytes[i]&255)===v);
  if(mime==='image/png'?!png:!webp(bytes))return null;
  const src='data:'+mime+';base64,'+Utilities.base64Encode(bytes);cache.put(key,src,600);return {code:record.code,src};
 }catch(_){return null}
}
// Fast, non-sensitive logo hint only: published institution names and marks,
 // never document titles, source IDs, contents or a claim of verified access.
function publishedInstitutions(){
 const registry=institutionRegistry(),seen=new Set(),result=[];
 for(const doc of rows('document')){
  const record=registry.get(doc.iconChoice);if(!record||seen.has(record.code)||!/^([1-9][0-9]{0,5})$/.test(record.code))continue;
  seen.add(record.code);const icon=institutionIcon(record);if(icon?.src)result.push({institution:record.name,icon});
  if(result.length>=100)break;
 }
 return result;
}
function publicCatalogue(all,withCategories=false,registry=new Map()){
 const icons=new Map();let iconBudget=500000;
 return {schemaVersion:3,cvs:all.filter(r=>r.kind==='cv').map(publicRow),certificates:all.filter(r=>r.kind==='document').map(r=>{
  const row=publicRow(r);if(!withCategories)return row;row.category=r.category||'other';
  const record=registry.get(r.iconChoice);if(!record)return row;
  if(!icons.has(record.code))icons.set(record.code,institutionIcon(record));
  const icon=icons.get(record.code);if(icon){const size=icon.src?.length||0;if(size<=iconBudget){iconBudget-=size;row.icon=icon;row.institution=record.name}}
  return row;
 })};
}
function activeCatalogue(kind,batched=false){const all=batched?batchCatalogue(kind):listActive(kind);if(all.some(pending))dispatch('render');return all}
function bundleData(r,m,f){
 if(!f.getName().startsWith('pv-'+r.id+'-'+r.version+'-'))throw Error('folder mismatch');
 const meta={pages:m.pages,width:m.width,height:m.height};
 const check=()=>{
  activeSource(r.id,r.version,r.kind); // source still active and unchanged
  const ready=readReady(r.id);
  if(!ready||ready.version!==r.version||ready.folder!==m.folder)throw Error('render changed');
 };
 const individual=()=>{check();return {mode:'individual',manifest:meta}};
 if(m.pages>MAX_BUNDLE_PAGES)return individual();
 // Bound aggregate compressed bytes before allocating and preserve exact WebP.
 const images=[];let total=0;
 for(let n=1;n<=m.pages;n++){
  const image=singleFile(f,pageName(n)),size=image.getSize();
  if(image.getMimeType()!=='image/webp'||!Number.isSafeInteger(size)||size<12||size>12*1024*1024)throw Error('invalid page');
  total+=size;if(total>MAX_BUNDLE_BYTES)return individual();
  images.push(image);
 }
 const pages=[];total=0;
 for(let i=0;i<images.length;i++){
  const bytes=images[i].getBlob().getBytes();
  if(!webp(bytes)||bytes.length>12*1024*1024)throw Error('invalid raster');
  total+=bytes.length;if(total>MAX_BUNDLE_BYTES)return individual();
  pages.push({n:i+1,mime:'image/webp',data:Utilities.base64Encode(bytes)});
 }
 check();
 return {mode:'bundle',manifest:meta,pages};
}
function viewRevision(r,m){return digest("view:"+r.id+":"+r.version+":"+m.folder).slice(0,32)}
function openDocument(q){
 // Canonical route identifiers only (client normalizes language aliases).
 if(typeof q.personId!=='string'||!/^[a-z0-9][a-z0-9-]{0,39}$/.test(q.personId)||typeof q.lang!=='string'||!/^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/.test(q.lang))throw Error('route');
 // CV reader only uses CV routes. Do not validate unrelated certificates on its critical path.
 const all=activeCatalogue('cv'),catalog=publicCatalogue(all.filter(r=>r.kind==='cv'));
 // Match the client's existing catalogue limits; the combined response is bounded.
 if(catalog.cvs.length>500||catalog.certificates.length>500||JSON.stringify(catalog).length>2000000)throw Error('catalogue limit');
 const matches=all.filter(r=>r.kind==='cv'&&r.personId===q.personId&&r.language===q.lang);
 if(matches.length>1)throw Error('duplicate route');
 if(!matches.length)return {mode:'not-found',catalog};
 // listActive already resolved/validated a private active source. Re-use it
 // rather than repeating the initial catalogue/Drive lookup in another request.
 const r=matches[0],m=manifest(r),f=checkedFolder(m.folder);
 if(!f.getName().startsWith('pv-'+r.id+'-'+r.version+'-'))throw Error('folder mismatch');
 const revision=viewRevision(r,m);
 if(q.cache==='1'&&q.known===revision){
  activeSource(r.id,r.version,r.kind);
  const ready=readReady(r.id);if(!ready||ready.version!==r.version||viewRevision(r,ready)!==revision)throw Error('render changed');
  return {id:r.id,catalog,mode:'cached',revision,manifest:{pages:m.pages,width:m.width,height:m.height}};
 }
 const payload=bundleData(r,m,f);
 return {id:r.id,catalog,...payload,...(q.cache==='1'?{revision}:{})};
}
// One authorized CV route, one prepared raster. No unrelated catalogue or logo read.
function coverDocument(q){
 if(typeof q.personId!=='string'||!/^[a-z0-9][a-z0-9-]{0,39}$/.test(q.personId)||typeof q.lang!=='string'||!/^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/.test(q.lang))throw Error('route');
 const requested=Number(q.n);if(typeof q.n!=='string'||!/^[1-9][0-9]{0,3}$/.test(q.n)||requested>MAX_PAGES)throw Error('page');
 const matches=rows('cv').filter(r=>r.kind==='cv'&&r.personId===q.personId&&r.language===q.lang);if(matches.length!==1)throw Error('route');
 const r=resolve(matches[0]),m=manifest(r),f=checkedFolder(m.folder);
 if(!f.getName().startsWith('pv-'+r.id+'-'+r.version+'-'))throw Error('folder mismatch');
 const n=Math.min(requested,m.pages),image=singleFile(f,pageName(n)),size=image.getSize();
 if(image.getMimeType()!=='image/webp'||!Number.isSafeInteger(size)||size<12||size>12*1024*1024)throw Error('invalid page');
 const bytes=image.getBlob().getBytes();if(!webp(bytes)||bytes.length>12*1024*1024)throw Error('invalid raster');
 activeSource(r.id,r.version,'cv');
 const ready=readReady(r.id);if(!ready||ready.version!==r.version||ready.folder!==m.folder)throw Error('render changed');
 return {mode:'cover',id:r.id,revision:viewRevision(r,m),title:publicRow(r).title,manifest:{pages:m.pages,width:m.width,height:m.height},n,mime:'image/webp',data:Utilities.base64Encode(bytes)};
}
function doGet(e){
 try{
  const q=e&&e.parameter||{},op=q.op||'catalog';
  if(op==='catalog')return json({ok:true,...publicCatalogue(activeCatalogue(undefined,true),q.documentCategories==='1',q.documentCategories==='1'?institutionRegistry():new Map())});
  if(op==='publicationRevision')return json({ok:true,schemaVersion:1,digest:publicationDigest(edgeCatalogue())});
  if(op==='institutions')return json({ok:true,schemaVersion:1,institutions:publishedInstitutions()});
  if(op==='badges'){if(badgeDue())dispatch('badges');return json({ok:true,...badgeData()})}
  if(op==='open')return json({ok:true,...openDocument(q)});
  if(op==='cover')return json({ok:true,...coverDocument(q)});
  if(!['manifest','page','bundle','preview'].includes(op))return fail();
  const kind=op==='preview'?'document':undefined;
  const r=activeSource(q.id,undefined,kind),m=manifest(r),f=checkedFolder(m.folder);
  if(!f.getName().startsWith('pv-'+r.id+'-'+r.version+'-'))return fail();
  if(op==='manifest')return json({ok:true,pages:m.pages,width:m.width,height:m.height});
  if(op==='bundle')return json({ok:true,...bundleData(r,m,f)});
  const revision=op==='preview'&&q.cache==='1'?viewRevision(r,m):null;
  if(revision&&q.known===revision){
   activeSource(r.id,r.version,kind);
   const ready=readReady(r.id);if(!ready||ready.version!==r.version||viewRevision(r,ready)!==revision)return fail();
   return json({ok:true,mode:'cached',revision,manifest:{pages:m.pages,width:m.width,height:m.height}});
  }
  const n=op==='preview'?1:Number(q.n);if(!Number.isInteger(n)||n<1||n>m.pages)return fail();
  const image=singleFile(f,pageName(n));if(image.getMimeType()!=='image/webp'||image.getSize()>12*1024*1024)return fail();
  const bytes=image.getBlob().getBytes();if(!webp(bytes))return fail();
  activeSource(q.id,r.version,kind); // recheck active state and source version just before return
  const ready=readReady(r.id);if(!ready||ready.version!==r.version||ready.folder!==m.folder)return fail();
  return json({ok:true,...(op==='preview'?{manifest:{pages:m.pages,width:m.width,height:m.height},...(revision?{revision}:{})}:{}),mime:'image/webp',data:Utilities.base64Encode(bytes)});
 }catch(_){return fail()}
}
function constantEqual(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
function verifyEnvelope(e){
 const raw=e&&e.postData&&e.postData.contents;if(typeof raw!=='string'||raw.length>18*1024*1024)throw Error('body');
 const envelope=JSON.parse(raw),{ts,nonce,data,mac}=envelope;
 if(!Number.isInteger(ts)||Math.abs(Date.now()/1000-ts)>180||typeof nonce!=='string'||!/^[a-f0-9]{32}$/.test(nonce)||typeof data!=='string'||typeof mac!=='string'||!/^[a-f0-9]{64}$/.test(mac))throw Error('auth');
 const secret=P().getProperty('PORTFOLIO_WORKER_SECRET');if(!secret||!/^[a-f0-9]{64}$/.test(secret))throw Error('secret');
 const expected=hex(Utilities.computeHmacSha256Signature(ts+'\n'+nonce+'\n'+data,secret,Utilities.Charset.UTF_8));
 if(!constantEqual(mac,expected))throw Error('auth');
 const lock=LockService.getScriptLock();if(!lock.tryLock(3000))throw Error('lock');
 try{const cache=CacheService.getScriptCache(),k='nonce:'+nonce;if(cache.get(k))throw Error('replay');cache.put(k,'1',240)}finally{lock.releaseLock()}
 return JSON.parse(data);
}
function geometry(x){return Number.isInteger(x.pages)&&x.pages>0&&x.pages<=MAX_PAGES&&Number.isInteger(x.width)&&x.width>0&&Number.isInteger(x.height)&&x.height>0&&x.width*x.height<=MAX_PIXELS}
function commitBadges(x){
 const out={schemaVersion:1,google:null,github:null};
 const old=badgeData();
 for(const p of ['google','github']){
  if(!Array.isArray(x[p])){out[p]=old[p]||null;continue}
  const result=[];for(const item of x[p]){
   if(!item||item.platform!==p||!clean(item.id,100)||!clean(item.title,160)||typeof item.image!=='string')continue;
   const pattern=p==='github'?/^https:\/\/github\.githubassets\.com\/assets\/[A-Za-z0-9_.-]+\.(png|webp|svg)$/:/^https:\/\/(?:www\.gstatic\.com|developers\.google\.com)\/(?:googledevelopers\/)?profile\/badges\/[A-Za-z0-9_./-]+\.(svg|png|webp)$/;
   if(!pattern.test(item.image)||item.image.includes('..'))continue;
   const saved={platform:p,id:item.id,title:item.title,description:clean(item.description,200)||item.title,image:item.image};
   if(p==='github'){
    if(typeof item.tier==='string'&&/^x[1-9][0-9]{0,3}$/.test(item.tier))saved.tier=item.tier;
    // Retain a previously verified date only for the same achievement and tier.
    const prior=Array.isArray(old.github)?old.github.find(b=>b.id===item.id&&(b.tier||'')===(saved.tier||'')):null;
    const validDate=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===v};
    const date=validDate(item.earnedDate)?item.earnedDate:prior&&validDate(prior.earnedDate)?prior.earnedDate:null;
    if(date)saved.earnedDate=date;
   }
   if(p==='google'&&Number.isInteger(item.counter)&&item.counter>0&&item.counter<=9999)saved.counter=item.counter;
   result.push(saved);
  }
  if(result.length===x[p].length)out[p]=result;else out[p]=old[p]||null;
 }
 const root=privateRoot();let f;const it=root.getFilesByName('portfolio-public-badges.json');
 if(it.hasNext()){f=it.next();if(it.hasNext())throw Error('badge duplicate');f.setContent(JSON.stringify(out))}
 else f=root.createFile('portfolio-public-badges.json',JSON.stringify(out),MimeType.PLAIN_TEXT);
 P().setProperty('BADGE_META',JSON.stringify({at:Date.now(),file:f.getId()}));
}
// HMAC-authenticated synchronization of already published render derivatives.
// It never transfers originals or source URLs to the edge.
// Anonymous freshness proof: digest only, no row data, IDs, URLs or PDF bytes.
function canonicalPublication(x){if(Array.isArray(x))return '['+x.map(canonicalPublication).join(',')+']';if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonicalPublication(x[k])).join(',')+'}';return JSON.stringify(x)}
// Store repeated logo payloads once in the digest input; full bytes still
// participate, so a logo change cannot accidentally renew an old catalogue.
function compactPublication(records){const logos=[],seen=new Map();const source=[...records].sort((a,b)=>a.id.localeCompare(b.id)).map(r=>{const {available,bundled,uploadedAt,...row}=r;if(typeof row.icon?.src==='string'){const src=row.icon.src;if(!seen.has(src)){seen.set(src,logos.length);logos.push(src)}row.icon={...row.icon,srcIndex:seen.get(src)};delete row.icon.src}return row});return {source,logos}}
function publicationDigest(records){return digest(canonicalPublication(compactPublication(records)))}
function edgeCatalogue(){
 const all=listActive(),registry=institutionRegistry(),publicRows=publicCatalogue(all,true,registry),byId=new Map([...publicRows.cvs,...publicRows.certificates].map(r=>[r.id,r])),records=[];
 for(const r of all){
  const m=readReady(r.id);if(!m||m.version!==r.version)continue;
  try{const f=checkedFolder(m.folder);if(!f.getName().startsWith('pv-'+r.id+'-'+r.version+'-'))continue;
   records.push({...byId.get(r.id),revision:viewRevision(r,m),manifest:{pages:m.pages,width:m.width,height:m.height}});
  }catch(_){}
 }
 return records;
}
function edgePage(x){
 const r=activeSource(x.id),m=manifest(r),f=checkedFolder(m.folder);
 if(!validId(x.revision)||x.revision!==viewRevision(r,m)||!f.getName().startsWith('pv-'+r.id+'-'+r.version+'-')||!Number.isInteger(x.n)||x.n<1||x.n>m.pages)throw Error('revision');
 const image=singleFile(f,pageName(x.n));if(image.getMimeType()!=='image/webp'||image.getSize()>12*1024*1024)throw Error('raster');
 const bytes=image.getBlob().getBytes();if(!webp(bytes)||bytes.length>12*1024*1024)throw Error('raster');
 activeSource(r.id,r.version,r.kind);const ready=readReady(r.id);if(!ready||ready.version!==r.version||viewRevision(r,ready)!==x.revision)throw Error('changed');
 return {mime:'image/webp',data:Utilities.base64Encode(bytes)};
}
function doPost(e){
 try{
  const x=verifyEnvelope(e);if(!x||typeof x.op!=='string')return fail();
  if(x.op==='edgeCatalog')return json({ok:true,records:edgeCatalogue()});
  if(x.op==='edgePage')return json({ok:true,...edgePage(x)});
  if(x.op==='work')return json({ok:true,items:listActive().filter(pending).map(r=>({id:r.id,version:r.version,mime:r.mime})),badgesDue:claimBadgeRefresh()});
  if(x.op==='badges'){commitBadges(x);return json({ok:true})}
  if(x.op==='abort'){
   const f=stageFolder(x.id,x.version,x.run,false),m=readReady(x.id);if(!m||m.folder!==f.getId())trashCache(f.getId());return json({ok:true})
  }
  if(!['source','begin','put','finish'].includes(x.op)||!validVersion(x.version))return fail();
  const r=activeSource(x.id,x.version);
  if(x.op==='source'){
   const raw=r.f.getBlob().getBytes();if(raw.length>MAX_BYTES)throw Error('size');activeSource(x.id,x.version);
   return json({ok:true,mime:r.mime,data:Utilities.base64Encode(raw)}); // authenticated worker only
  }
  if(x.op==='begin'){
   if(!geometry(x))throw Error('geometry');const f=stageFolder(x.id,x.version,x.run,true);
   const it=f.getFilesByName('draft.json');if(it.hasNext())throw Error('already started');
   f.createFile('draft.json',JSON.stringify({pages:x.pages,width:x.width,height:x.height}),MimeType.PLAIN_TEXT);
   return json({ok:true});
  }
  const f=stageFolder(x.id,x.version,x.run,false),m=JSON.parse(singleFile(f,'draft.json').getBlob().getDataAsString());if(!geometry(m))throw Error('geometry');
  if(x.op==='put'){
   if(!Number.isInteger(x.n)||x.n<1||x.n>m.pages||typeof x.data!=='string'||x.data.length>16*1024*1024)throw Error('image');
   const bytes=Utilities.base64Decode(x.data);if(bytes.length>12*1024*1024||!webp(bytes))throw Error('invalid raster');
   if(f.getFilesByName(pageName(x.n)).hasNext())throw Error('duplicate page');
   f.createFile(Utilities.newBlob(bytes,'image/webp',pageName(x.n)));return json({ok:true})
  }
  for(let n=1;n<=m.pages;n++){const g=singleFile(f,pageName(n));if(g.getMimeType()!=='image/webp')throw Error('incomplete')}
  const lock=LockService.getScriptLock();if(!lock.tryLock(3000))throw Error('lock');
  let old;try{activeSource(x.id,x.version);old=readReady(x.id);P().setProperty('READY_'+x.id,JSON.stringify({...m,version:x.version,folder:f.getId()}))}finally{lock.releaseLock()}
  if(old&&old.folder!==f.getId())trashCache(old.folder);
  return json({ok:true});
 }catch(_){return fail()}
}
function portfolioChanged(e){
 if(e&&e.range&&!['CV','Belgeler','Kurum İkonları'].includes(e.range.getSheet().getName()))return;
 try{
  const active=new Set(rows().map(r=>r.id)),props=P(),saved=props.getProperties();
  for(const key of Object.keys(saved)){if(key.startsWith('READY_')&&!active.has(key.slice(6))){const m=readReady(key.slice(6));props.deleteProperty(key);if(m)trashCache(m.folder)}}
  const folders=privateRoot().getFolders();while(folders.hasNext()){const f=folders.next(),match=f.getName().match(/^pv-([a-f0-9]{32})-[a-f0-9]{24}-[a-f0-9]{24}$/);if(match&&!active.has(match[1]))trashCache(f.getId())}
  if(P().getProperty('PORTFOLIO_EDGE_ENABLED')==='1'||listActive().some(pending))dispatch('render');
 }catch(_){console.warn('Portfolio change unavailable')}
}
function installPortfolioTriggers(){
 const ss=SpreadsheetApp.openById(sheetId());privateRoot();
 for(const t of ScriptApp.getProjectTriggers())if(t.getHandlerFunction()==='portfolioChanged')ScriptApp.deleteTrigger(t);
 ScriptApp.newTrigger('portfolioChanged').forSpreadsheet(ss).onEdit().create();
 ScriptApp.newTrigger('portfolioChanged').forSpreadsheet(ss).onChange().create();
 // No scheduled trigger; initial render is dispatched only by an explicit user action or a visit.
}
function requestInitialRender(){if(listActive().some(pending))dispatch('render')}
