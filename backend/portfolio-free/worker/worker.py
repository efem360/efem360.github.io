"""Transient private rasterizer. Never write source/rendered bytes to files or logs."""
import base64, hashlib, hmac, io, json, math, os, re, secrets, sys, time
from urllib.parse import urlparse
from contextlib import closing
import httpx
import pypdfium2 as pdfium
from PIL import Image, ImageOps
from badges import live_github, live_google

MAX_BYTES=25*1024*1024
MAX_PIXELS=12_500_000
MAX_PAGES=1000
Image.MAX_IMAGE_PIXELS=MAX_PIXELS

class API:
    def __init__(self, url, secret):
        if not re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec',url or '') or not re.fullmatch(r'[a-f0-9]{64}',secret or ''):
            raise RuntimeError('Invalid worker configuration')
        self.url=url
        self.key=secret.encode()
        self.client=httpx.Client(timeout=90,follow_redirects=False)
    def call(self,op,**fields):
        ts=int(time.time()); nonce=secrets.token_hex(16)
        data=json.dumps(dict(op=op,**fields),separators=(',', ':'),ensure_ascii=False)
        sig=hmac.new(self.key,f'{ts}\n{nonce}\n{data}'.encode(),hashlib.sha256).hexdigest()
        r=self.client.post(self.url,json=dict(ts=ts,nonce=nonce,data=data,mac=sig))
        if r.status_code in (302,303):
            target=r.headers.get('location',''); u=urlparse(target)
            if u.scheme!='https' or u.netloc!='script.googleusercontent.com' or u.username or u.password:
                raise RuntimeError('Unexpected API redirect')
            r=self.client.get(target)
        if r.status_code!=200 or len(r.content)>38_000_000:
            raise RuntimeError('API unavailable')
        result=r.json()
        if not isinstance(result,dict) or result.get('ok') is not True:
            raise RuntimeError('API unavailable')
        return result

def geometry(w,h):
    if not(math.isfinite(w) and math.isfinite(h) and w>0 and h>0):raise ValueError('geometry')
    scale=min(2200/max(w,h),math.sqrt(MAX_PIXELS/(w*h)))
    return max(1,round(w*scale)),max(1,round(h*scale))

def raster(im,size):
    im=ImageOps.exif_transpose(im).convert('RGBA')
    im.thumbnail(size,Image.Resampling.LANCZOS)
    result=Image.new('RGB',size,'white')
    result.paste(im,((size[0]-im.width)//2,(size[1]-im.height)//2),im)
    buf=io.BytesIO();result.save(buf,format='WEBP',quality=96,method=3)
    data=buf.getvalue()
    if len(data)>12*1024*1024 or data[:4]!=b'RIFF' or data[8:12]!=b'WEBP':raise ValueError('raster')
    return base64.b64encode(data).decode('ascii')

def render_pages(raw,mime):
    if not 0<len(raw)<=MAX_BYTES:raise ValueError('source size')
    if mime=='application/pdf':
        with pdfium.PdfDocument(raw) as doc:
            total=len(doc)
            if not 1<=total<=MAX_PAGES:raise ValueError('page count')
            with closing(doc[0]) as p:size=geometry(*p.get_size())
            yield total,size
            for i in range(total):
                with closing(doc[i]) as p:
                    w,h=p.get_size();scale=min(size[0]/w,size[1]/h)
                    if w<=0 or h<=0 or scale<=0:raise ValueError('geometry')
                    with closing(p.render(scale=scale)) as bmp:
                        yield raster(bmp.to_pil(),size)
    elif mime in ('image/jpeg','image/png','image/webp'):
        with Image.open(io.BytesIO(raw)) as im:
            if im.format not in ('JPEG','PNG','WEBP'):raise ValueError('format')
            im=ImageOps.exif_transpose(im)
            size=geometry(*im.size);yield 1,size;yield raster(im,size)
    else:raise ValueError('mime')

def process(api,item):
    id,version=item['id'],item['version'];run=secrets.token_hex(12)
    if not re.fullmatch('[a-f0-9]{32}',id) or not re.fullmatch('[a-f0-9]{24}',version):raise RuntimeError('id')
    fields=dict(id=id,version=version,run=run)
    began=False
    try:
        source=api.call('source',id=id,version=version)
        raw=base64.b64decode(source['data'],validate=True)
        if source['mime']!=item['mime']:raise RuntimeError('mime')
        with_source=render_pages(raw,source['mime'])
        try:
            total,(w,h)=next(with_source)
            api.call('begin',**fields,pages=total,width=w,height=h);began=True
            for i,page in enumerate(with_source,1):
                api.call('put',**fields,n=i,data=page)
            api.call('finish',**fields)
        finally:with_source.close()
    except Exception:
        if began:
            try:api.call('abort',**fields)
            except Exception:pass
        raise

def main():
    api=API(os.getenv('PORTFOLIO_SCRIPT_URL'),os.getenv('PORTFOLIO_WORKER_SECRET'))
    info=api.call('work')
    refresh_badges=bool(info.get('badgesDue'))
    complete=failed=0
    attempted=set()
    for _ in range(3):
        todo=[x for x in info['items'] if (x['id'],x['version']) not in attempted]
        if not todo:break
        for item in todo:
            attempted.add((item['id'],item['version']))
            try:process(api,item);complete+=1
            except Exception:failed+=1
        info=api.call('work')
        refresh_badges=refresh_badges or bool(info.get('badgesDue'))
    if refresh_badges:
        result={}
        for platform,read in [('github',live_github),('google',live_google)]:
            try:result[platform]=read()
            except Exception:result[platform]=None
        api.call('badges',**result)
    print(f'Completed: {complete}; unavailable: {failed}. No document data logged.')
    return 1 if failed else 0
if __name__=='__main__':
    try:sys.exit(main())
    except Exception:
        print('Worker unavailable; no request or document data logged.',file=sys.stderr)
        sys.exit(1)
