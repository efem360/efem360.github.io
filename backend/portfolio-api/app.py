"""Public portfolio API. Only metadata and freshly rasterized pages leave the service."""
from __future__ import annotations
import hashlib, io, logging, math, os, re, threading, time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse, parse_qs, urljoin
import fitz
from PIL import Image, ImageOps
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse, Response
from fastapi.middleware.cors import CORSMiddleware

ORIGIN = "https://efem360.github.io"
MAX_FILE = 32 * 1024 * 1024
MAX_PIXELS = 12_000_000
MAX_PAGES = 1000
MAX_ROWS = 500
DRIVE_ID = re.compile(r"^[A-Za-z0-9_-]{15,150}$")
PERSON = re.compile(r"^[a-z0-9][a-z0-9-]{0,39}$")
LANG = re.compile(r"^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$")
DOC_ID = re.compile(r"^[a-f0-9]{32}$")
GOOGLE_PROFILE = "https://me.developers.google.com/u/efem360"
GITHUB_PROFILE = "https://github.com/efem360?tab=achievements"
LOG = logging.getLogger("portfolio")
Image.MAX_IMAGE_PIXELS = MAX_PIXELS * 3

def text(v, limit=160):
    return v.strip() if isinstance(v, str) and 0 < len(v.strip()) <= limit and not v.startswith("=") else None

def active(v):
    return v is True or isinstance(v, str) and v.strip().upper() == "TRUE"

def drive_id(v):
    if not isinstance(v, str) or v.startswith("="): return None
    try:
        p = urlparse(v.strip())
        if p.scheme != "https" or p.netloc != "drive.google.com" or p.fragment: return None
        m = re.fullmatch(r"/file/d/([A-Za-z0-9_-]+)/(?:(?:view|preview)/?)?", p.path)
        candidate = m.group(1) if m else parse_qs(p.query).get("id", [""])[0] if p.path == "/open" else ""
        return candidate if DRIVE_ID.fullmatch(candidate) else None
    except ValueError:
        return None

def cell(row, index):
    return row[index] if index < len(row) else None

def oid(kind, file_id, suffix=""):
    # Never return the actual high-entropy Drive ID or the Drive URL.
    return hashlib.sha256(("portfolio-v1:"+kind+":"+file_id+":"+suffix).encode()).hexdigest()[:32]

def parse_rows(cvs, docs):
    """Reject formulas and invalid/duplicate rows. No raw links in public records."""
    rows = []
    seen = {}
    for r in cvs[:MAX_ROWS]:
        if not isinstance(r,list) or any(isinstance(v,str) and v.startswith("=") for v in r) or not active(cell(r,3)): continue
        lang = (text(cell(r,0),20) or "").lower()
        if lang == "kh": lang = "km"
        person=(text(cell(r,4),40) or "").lower()
        title=text(cell(r,1)); name=text(cell(r,5),90); fid=drive_id(cell(r,2))
        if not title or not name or not fid or not PERSON.fullmatch(person) or not LANG.fullmatch(lang): continue
        key=("cv",person,lang)
        entry={"id":oid("cv",fid,person+":"+lang),"kind":"cv","personId":person,"displayName":name,"language":lang,"title":title,"description":text(cell(r,6),1000) or "", "_file":fid,"_mime":"application/pdf"}
        rows.append((key,entry)); seen[key]=seen.get(key,0)+1
    for r in docs[:MAX_ROWS]:
        if not isinstance(r,list) or any(isinstance(v,str) and v.startswith("=") for v in r) or not active(cell(r,2)): continue
        title=text(cell(r,0)); fid=drive_id(cell(r,1)); kind=(text(cell(r,3),15) or "").lower()
        if not title or not fid or kind not in ("pdf","image"): continue
        key=("document",fid)
        entry={"id":oid("document",fid),"kind":"document","title":title,"description":text(cell(r,4),1000) or "", "_file":fid,"_mime":"application/pdf" if kind=="pdf" else "image"}
        rows.append((key,entry)); seen[key]=seen.get(key,0)+1
    return [entry for key,entry in rows if seen[key]==1]

def public(row):
    return {k:v for k,v in row.items() if not k.startswith("_")}

class GoogleSource:
    """Use a dedicated Workspace reader service account; no credential file or public key."""
    def __init__(self):
        self.sheet=os.environ["PORTFOLIO_SHEET_ID"]
        self.folders=set(filter(None,os.environ["PORTFOLIO_FOLDER_IDS"].split(",")))
        if not DRIVE_ID.fullmatch(self.sheet) or not self.folders or not all(DRIVE_ID.fullmatch(x) for x in self.folders):
            raise RuntimeError("Invalid configuration")
        import google.auth
        from google.auth import impersonated_credentials
        from google.auth.transport.requests import AuthorizedSession
        scopes=["https://www.googleapis.com/auth/drive.readonly","https://www.googleapis.com/auth/spreadsheets.readonly"]
        reader=os.environ["PORTFOLIO_READER_ACCOUNT"]
        base,_=google.auth.default(scopes=["https://www.googleapis.com/auth/cloud-platform"])
        cred=impersonated_credentials.Credentials(source_credentials=base,target_principal=reader,target_scopes=scopes,lifetime=900)
        self.session=AuthorizedSession(cred)
    def rows(self):
        q=[("ranges","'CV'!A2:G501"),("ranges","'Belgeler'!A2:E501"),("valueRenderOption","FORMULA")]
        r=self.session.get("https://sheets.googleapis.com/v4/spreadsheets/"+self.sheet+"/values:batchGet",params=q,timeout=12)
        r.raise_for_status()
        a=r.json().get("valueRanges",[])
        if len(a)!=2: raise RuntimeError("Invalid sheet response")
        return parse_rows(a[0].get("values",[]),a[1].get("values",[]))
    def metadata(self,row):
        fid=row["_file"]
        r=self.session.get("https://www.googleapis.com/drive/v3/files/"+fid,params={"fields":"id,mimeType,size,version,trashed,parents","supportsAllDrives":"true"},timeout=12)
        r.raise_for_status()
        m=r.json()
        mime=m.get("mimeType","")
        if m.get("trashed") or not set(m.get("parents",[])) & self.folders or not m.get("version") or not 0<int(m.get("size",0))<=MAX_FILE:
            raise HTTPException(404,"Source unavailable")
        if row["_mime"]=="application/pdf" and mime!="application/pdf": raise HTTPException(404,"Source unavailable")
        if row["_mime"]=="image" and mime not in ("image/jpeg","image/png","image/webp"): raise HTTPException(404,"Source unavailable")
        return m
    def bytes(self,row):
        with self.session.get("https://www.googleapis.com/drive/v3/files/"+row["_file"],params={"alt":"media","supportsAllDrives":"true"},timeout=25,stream=True) as r:
            r.raise_for_status()
            parts=[]; size=0
            for chunk in r.iter_content(64*1024):
                size+=len(chunk)
                if size>MAX_FILE: raise HTTPException(413,"Source too large")
                parts.append(chunk)
            return b"".join(parts)

def pdf_geometry(doc):
    if not 1<=doc.page_count<=MAX_PAGES or doc.needs_pass:
        raise HTTPException(422,"Unsupported document")
    rect=doc[0].rect
    if not math.isfinite(rect.width*rect.height) or min(rect.width,rect.height)<=0: raise HTTPException(422,"Unsupported dimensions")
    scale=min(300/72, math.sqrt((MAX_PIXELS-10000)/(rect.width*rect.height)))
    return max(1, math.ceil(rect.width*scale)),max(1,math.ceil(rect.height*scale))

def source_manifest(raw,mime):
    if mime=="application/pdf":
        with fitz.open(stream=raw,filetype="pdf") as doc:
            w,h=pdf_geometry(doc)
            return {"pages":doc.page_count,"width":w,"height":h}
    with Image.open(io.BytesIO(raw)) as im:
        im=ImageOps.exif_transpose(im); w,h=im.size
        scale=min(1,math.sqrt(MAX_PIXELS/(w*h)))
        return {"pages":1,"width":max(1,int(w*scale)),"height":max(1,int(h*scale))}

def raster(raw,mime,n):
    if mime=="application/pdf":
        with fitz.open(stream=raw,filetype="pdf") as doc:
            w,h=pdf_geometry(doc)
            if not 1<=n<=doc.page_count: raise HTTPException(404,"Page not found")
            p=doc[n-1]; r=p.rect
            if min(r.width,r.height)<=0 or not math.isfinite(r.width*r.height): raise HTTPException(422,"Unsupported dimensions")
            scale=min(300/72,w/r.width,h/r.height)
            pix=p.get_pixmap(matrix=fitz.Matrix(scale,scale),colorspace=fitz.csRGB,alpha=False)
            im=Image.frombytes("RGB",(pix.width,pix.height),pix.samples)
            canvas=Image.new("RGB",(w,h),"white")
            if im.width>w or im.height>h: im.thumbnail((w,h),Image.Resampling.LANCZOS)
            canvas.paste(im,((w-im.width)//2,(h-im.height)//2)); im=canvas
    else:
        if n!=1: raise HTTPException(404,"Page not found")
        with Image.open(io.BytesIO(raw)) as src:
            src=ImageOps.exif_transpose(src).convert("RGBA")
            w,h=src.size
            scale=min(1,math.sqrt(MAX_PIXELS/(w*h)))
            if scale<1: src=src.resize((max(1,int(w*scale)),max(1,int(h*scale))),Image.Resampling.LANCZOS)
            im=Image.new("RGB",src.size,"white"); im.paste(src,mask=src.getchannel("A"))
    # The sheet's documents are approved watermark preview copies. Only their raster
    # contents are returned, just like CVs; keep the established CV visual unchanged.
    buf=io.BytesIO(); im.save(buf,"WEBP",quality=96,method=4)
    return buf.getvalue()

def approved_asset(url,platform):
    try:
        p=urlparse(url)
        if p.scheme!="https" or p.username or p.password or p.port or p.fragment or p.query: return None
        if platform=="github" and p.netloc=="github.githubassets.com" and re.fullmatch(r"/assets/[A-Za-z0-9_.-]+\.(?:png|webp|svg)",p.path): return url
        if platform=="google" and p.netloc in ("www.gstatic.com","developers.google.com") and re.fullmatch(r"/(?:googledevelopers/)?profile/badges/[A-Za-z0-9_./-]+\.(?:svg|png|webp)",p.path) and ".." not in p.path: return url
    except ValueError: pass
    return None

def github_badges(html):
    from lxml import html as LH
    dom=LH.fromstring(html); out=[]; seen=set()
    if not dom.xpath("//h2[contains(normalize-space(.),'Earned achievements')]") and not dom.xpath("//a[contains(@href,'achievement=')]"):
        raise RuntimeError("Unexpected GitHub profile")
    for a in dom.xpath("//a[contains(@href,'achievement=')]"):
        p=urlparse(urljoin(GITHUB_PROFILE,a.get("href","")))
        if p.netloc!="github.com" or p.path.lower()!="/efem360": continue
        slug=parse_qs(p.query).get("achievement",[""])[0]
        if not re.fullmatch(r"[a-z0-9-]{1,80}",slug) or slug in seen: continue
        imgs=a.xpath(".//img[starts-with(@alt,'Achievement: ')]")
        if not imgs: continue
        img=imgs[0]; title=text(img.get("alt","").removeprefix("Achievement: "))
        asset=approved_asset(img.get("src",""),"github")
        if not title or not asset: continue
        tier="".join(a.xpath(".//*[contains(@class,'achievement-tier-label')]/text()")).strip()
        if not re.fullmatch(r"x[0-9]{1,4}",tier): tier=""
        seen.add(slug); out.append({"platform":"github","id":slug,"title":title+(" · "+tier if tier else ""),"description":title,"image":asset})
    if not out: raise RuntimeError("No reliably parsed achievements")
    return out[:500]

def google_badges(html):
    from lxml import html as LH
    dom=LH.fromstring(html);out=[];seen=set()
    for card in dom.xpath("//*[contains(concat(' ',normalize-space(@class),' '),' badge ') and .//h4[contains(@class,'badge-title')]]"):
        names=card.xpath(".//h4[contains(@class,'badge-title')]")
        imgs=card.xpath(".//*[contains(@class,'badge-icon-wrapper')]//img")
        if not names or not imgs:continue
        title=text(names[0].text_content()); asset=approved_asset(imgs[0].get("src",""),"google")
        if not title or not asset or asset in seen:continue
        seen.add(asset);dates=card.xpath(".//*[contains(@class,'badge-date')]/text()")
        counters=card.xpath(".//*[contains(@class,'badge-icon-counter')]/text()")
        count="".join(counters).strip(); date=text("".join(dates),80) or ""
        out.append({"platform":"google","id":hashlib.sha256(asset.encode()).hexdigest()[:24],"title":title+(" · x"+count if count.isdigit() and int(count)>1 else ""),"description":date or title,"image":asset})
    if not out:raise RuntimeError("No reliably parsed Google badges")
    return out[:500]

def live_github():
    import httpx
    with httpx.Client(timeout=12,follow_redirects=False) as client:
        r=client.get(GITHUB_PROFILE,headers={"Accept":"text/html","User-Agent":"efem360-portfolio-badges/1.0"})
        r.raise_for_status();return github_badges(r.text)

def live_google():
    import httpx
    with httpx.Client(timeout=12,follow_redirects=False) as client:
        r=client.get(GOOGLE_PROFILE,headers={"Accept":"text/html","Accept-Language":"en-US,en;q=0.9","User-Agent":"efem360-portfolio-badges/1.0"})
        r.raise_for_status()
        if r.status_code!=200:raise RuntimeError("Unexpected Google profile response")
        try:return google_badges(r.text)
        except RuntimeError:pass
    # The observed public profile uses client-rendered badge tiles. An anonymous
    # disposable browser reads only public page DOM, without account/cookies.
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=["--disable-dev-shm-usage"])
        try:
            ctx=browser.new_context(locale="en-US",accept_downloads=False)
            page=ctx.new_page()
            page.goto(GOOGLE_PROFILE,wait_until="domcontentloaded",timeout=20000)
            page.locator("h4.badge-title").first.wait_for(timeout=12000)
            if urlparse(page.url).netloc!="me.developers.google.com":raise RuntimeError("Unexpected profile redirect")
            return google_badges(page.content())
        finally:browser.close()

class BadgeSource:
    def __init__(self):self.lock=threading.Lock();self.cached=None;self.at=0
    def get(self):
        with self.lock:
            now=time.monotonic()
            if self.cached is not None and now-self.at<90:return self.cached
            result={"schemaVersion":1,"google":None,"github":None}
            with ThreadPoolExecutor(max_workers=2) as pool:
                jobs={"google":pool.submit(live_google),"github":pool.submit(live_github)}
                for key,job in jobs.items():
                    try:result[key]=job.result()
                    except Exception:LOG.warning("Badge source unavailable: %s",key)
            self.cached=result;self.at=time.monotonic();return result

def create_app(source=None,badges=None):
    app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
    app.add_middleware(CORSMiddleware,allow_origins=[ORIGIN],allow_credentials=False,allow_methods=["GET"],allow_headers=[],max_age=600)
    lock=threading.Lock()
    badge_source=badges or BadgeSource()
    state={"source":source}
    def src():
        with lock:
            if state["source"] is None:state["source"]=GoogleSource()
            return state["source"]
    @app.middleware("http")
    async def headers(request,call_next):
        try:response=await call_next(request)
        except Exception:
            # Never log raw Google error, token, Drive URL or PDF content.
            LOG.warning("Portfolio request failed")
            response=JSONResponse({"detail":"Source unavailable"},status_code=503)
        response.headers["Cache-Control"]="no-store, private, max-age=0"
        response.headers["X-Content-Type-Options"]="nosniff"
        response.headers["Referrer-Policy"]="no-referrer"
        return response
    def rows():
        return src().rows()
    def item(id):
        if not DOC_ID.fullmatch(id):raise HTTPException(404,"Not found")
        row=next((r for r in rows() if r["id"]==id),None)
        if row is None:raise HTTPException(404,"Not found")
        return row
    def load(row):
        m=src().metadata(row);raw=src().bytes(row)
        if len(raw)>MAX_FILE:raise HTTPException(413,"Source too large")
        # Do not send a page based on a source replaced or deactivated during download.
        if src().metadata(row).get("version")!=m.get("version") or not any(r["id"]==row["id"] for r in rows()):
            raise HTTPException(409,"Source changed")
        return raw,m["mimeType"]
    @app.get("/healthz")
    def health():return {"ok":True,"schemaVersion":3}
    @app.get("/v1/catalog")
    def catalog():
        r=rows()
        return {"schemaVersion":3,"cvs":[public(x) for x in r if x["kind"]=="cv"],"certificates":[public(x) for x in r if x["kind"]=="document"]}
    @app.get("/v1/doc/{id}/manifest")
    def manifest(id:str):
        r=item(id);raw,mime=load(r);return source_manifest(raw,mime)
    @app.get("/v1/doc/{id}/pages/{n}")
    def page(id:str,n:int):
        if not 1<=n<=MAX_PAGES:raise HTTPException(404,"Page not found")
        r=item(id);raw,mime=load(r)
        blob=raster(raw,mime,n)
        if not any(x["id"]==id for x in rows()):raise HTTPException(404,"Not found")
        return Response(blob,media_type="image/webp")
    @app.get("/v1/badges")
    def badge_list():return badge_source.get()
    return app

app=create_app()
