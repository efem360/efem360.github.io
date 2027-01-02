"""Publish only already approved WebP derivatives to an isolated Workers KV namespace.
No document files, source URLs, keys or payloads are written to disk/logs.
"""
import os, json, time, re, base64, hashlib
from urllib.parse import quote
import httpx
from worker import API

ACTIVE='edge:active:v1'
MAX_WRITES=200  # for a single run; Cloudflare free quota remains a hard cap
MAX_BUNDLE=8*1024*1024
TTL=3*86400
SNAPSHOT_MAX_AGE_MS=60*60*1000
def valid_id(v):return isinstance(v,str) and bool(re.fullmatch('[a-f0-9]{32}',v))
def stable(records):return sorted(records,key=lambda r:r['id'])
def publication_digest(records):
    logos=[];seen={};source=[]
    for record in stable(records):
        row={k:v for k,v in record.items() if k not in ('available','bundled','uploadedAt')}
        icon=row.get('icon')
        if isinstance(icon,dict) and isinstance(icon.get('src'),str):
            src=icon['src']
            if src not in seen:seen[src]=len(logos);logos.append(src)
            row['icon']={k:v for k,v in icon.items() if k!='src'};row['icon']['srcIndex']=seen[src]
        source.append(row)
    body=json.dumps({'source':source,'logos':logos},ensure_ascii=False,sort_keys=True,separators=(',',':')).encode('utf-8')
    return hashlib.sha256(body).hexdigest()

def key(row,part):return 'edge:r:'+row['id']+':'+row['revision']+':'+part

class Edge:
    def __init__(self,account,namespace,token):
        if not all(valid_id(x) for x in (account,namespace)) or not token or len(token)>256:raise ValueError('configuration')
        self.url=f'https://api.cloudflare.com/client/v4/accounts/{account}/storage/kv/namespaces/{namespace}/values/'
        self.client=httpx.Client(timeout=45,follow_redirects=False,headers={'Authorization':'Bearer '+token})
        self.writes=0
    def read(self,k):
        r=self.client.get(self.url+quote(k,safe=''))
        if r.status_code==404:return None
        if r.status_code!=200 or len(r.content)>2_000_000:raise RuntimeError('read')
        return r.json()
    def put(self,k,value,ttl=None):
        if self.writes>=MAX_WRITES:raise RuntimeError('write limit')
        body=json.dumps(value,separators=(',',':'),ensure_ascii=False).encode('utf-8')
        if len(body)>16*1024*1024:raise ValueError('value size')
        r=self.client.put(self.url+quote(k,safe=''),content=body,params={'expiration_ttl':ttl} if ttl else {},headers={'Content-Type':'application/octet-stream'})
        if r.status_code!=200 or r.json().get('success') is not True:raise RuntimeError('write')
        self.writes+=1

def sync(source,edge):
    first=stable(source.call('edgeCatalog')['records'])
    old=edge.read(ACTIVE) or {}
    prior={r['id']:r for r in old.get('records',[]) if isinstance(r,dict) and valid_id(r.get('id'))}
    now=int(time.time()*1000);ready=[]
    for row in first:
        if not valid_id(row.get('id')) or not valid_id(row.get('revision')):raise ValueError('id')
        m=row['manifest'];count=m['pages']
        if not isinstance(count,int) or not 1<=count<=1000:raise ValueError('pages')
        cached=prior.get(row['id'])
        if not cached or cached.get('revision')!=row['revision'] or cached.get('available') is False:
            cached=edge.read(key(row,'stage'))
        if cached and (cached.get('revision')!=row['revision'] or not isinstance(cached.get('uploadedAt'),int)):cached=None
        if cached and now-cached.get('uploadedAt',0)<48*3600*1000:
            ready.append({**row,'available':True,'bundled':cached.get('bundled') is True,'uploadedAt':cached['uploadedAt']});continue
        # Bound work and keep not-yet-uploaded records on the existing protected backend.
        if edge.writes+count+3>MAX_WRITES:
            ready.append({**row,'available':False,'bundled':False});continue
        pages=[];total=0;can_bundle=count<=16
        for n in range(1,count+1):
            x=source.call('edgePage',id=row['id'],revision=row['revision'],n=n)
            if x.get('mime')!='image/webp':raise ValueError('mime')
            raw=base64.b64decode(x['data'],validate=True)
            if len(raw)<12 or len(raw)>12*1024*1024 or raw[:4]!=b'RIFF' or raw[8:12]!=b'WEBP':raise ValueError('raster')
            edge.put(key(row,'p'+str(n)),x['data'],TTL);total+=len(raw)
            if can_bundle and total<=MAX_BUNDLE:pages.append({'n':n,'mime':'image/webp','data':x['data']})
            else:can_bundle=False;pages=[]
        if can_bundle:edge.put(key(row,'bundle'),pages,TTL)
        edge.put(key(row,'stage'),{'revision':row['revision'],'bundled':can_bundle,'uploadedAt':now},TTL)
        ready.append({**row,'available':True,'bundled':can_bundle,'uploadedAt':now})
    # Recheck current publication immediately before swapping the public snapshot.
    latest=stable(source.call('edgeCatalog')['records'])
    if first!=latest:raise RuntimeError('publication changed during synchronization')
    # All catalogue records are present; unavailable rasters explicitly fall back.
    if len(ready)!=len(first):raise RuntimeError('catalogue incomplete')
    published=int(time.time()*1000)
    edge.put(ACTIVE,{'schemaVersion':1,'createdAt':published,'expiresAt':published+SNAPSHOT_MAX_AGE_MS,'sourceDigest':publication_digest(ready),'records':ready})
    # Old raster keys are not reachable once the active manifest changes, and
    # automatically expire within 72 hours; no public deletion API.
    return len(ready)

def main():
    source=API(os.getenv('PORTFOLIO_SCRIPT_URL'),os.getenv('PORTFOLIO_WORKER_SECRET'))
    edge=Edge(os.getenv('CLOUDFLARE_ACCOUNT_ID'),os.getenv('CLOUDFLARE_KV_NAMESPACE_ID'),os.getenv('CLOUDFLARE_KV_API_TOKEN'))
    sync(source,edge)
if __name__=='__main__':
    try:main()
    except Exception:raise SystemExit(1) # workflow emits generic status only
