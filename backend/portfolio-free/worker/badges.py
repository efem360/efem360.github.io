import hashlib, re, shutil
from datetime import datetime
from urllib.parse import urlparse,urljoin,parse_qs
GOOGLE_PROFILE="https://me.developers.google.com/u/efem360"
GITHUB_PROFILE="https://github.com/efem360?tab=achievements"
def text(v, limit=160):
    return v.strip() if isinstance(v, str) and 0 < len(v.strip()) <= limit and not v.startswith("=") else None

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
        seen.add(slug); out.append({"platform":"github","id":slug,"title":title+(" · "+tier if tier else ""),"description":"","image":asset,**({"tier":tier} if tier else {})})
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
        counter=int(count) if re.fullmatch(r"[0-9]{1,4}",count) and int(count)>0 else None
        out.append({"platform":"google","id":hashlib.sha256(asset.encode()).hexdigest()[:24],"title":title+(" · x"+count if counter and counter>1 else ""),"description":date or title,"image":asset,**({"counter":counter} if counter else {})})
    if not out:raise RuntimeError("No reliably parsed Google badges")
    return out[:500]

def github_unlock_date(value):
    """Return an ISO calendar date only from a valid official UTC datetime."""
    if not isinstance(value,str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z",value):
        return None
    try:return datetime.strptime(value,"%Y-%m-%dT%H:%M:%SZ").date().isoformat()
    except ValueError:return None

def select_github_date(entries, tier=""):
    dates={github_unlock_date(value) for value,_ in entries};dates.discard(None)
    if len(dates)==1:return next(iter(dates))
    # Match an explicitly labelled current-level unlock date if multiple dates
    # are present; never infer a date from a differently labelled level.
    label={"x2":"Bronze","x3":"Silver","x4":"Gold"}.get(tier)
    pattern=r"\b"+label+r" unlocked\b" if label else (r"\bFirst unlocked\b" if not tier else None)
    if not pattern:return None
    matching={github_unlock_date(value) for value,context in entries if re.search(pattern,context or "",re.I)};matching.discard(None)
    return next(iter(matching)) if len(matching)==1 else None

def enrich_github_dates(records):
    # Read genuine public achievement details through GitHub's normal UI.
    # Anonymous session, no account data, no invented dates if a panel fails.
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path=shutil.which("google-chrome") or shutil.which("chromium"),args=["--disable-dev-shm-usage"])
        try:
            ctx=browser.new_context(locale="en-US",accept_downloads=False)
            page=ctx.new_page()
            page.goto(GITHUB_PROFILE,wait_until="domcontentloaded",timeout=20000)
            if urlparse(page.url).netloc!="github.com":raise RuntimeError("Unexpected GitHub profile redirect")
            for record in records[:20]:
                title=record["title"].split(" · ")[0]
                button=page.get_by_role("button",name=re.compile(r"^Achievement: "+re.escape(title)+r"(?:\s|$)"))
                date_nodes=page.locator(".achievement-history-unlocked-at relative-time:visible")
                try:
                    if button.count()!=1:continue
                    button.click(timeout=3000)
                    date_nodes.first.wait_for(timeout=5000)
                    entries=[(node.get_attribute("datetime",timeout=1000),node.evaluate("n => n.closest('.achievement-history-unlocked-at')?.parentElement?.textContent || ''")) for node in date_nodes.all()]
                    date=select_github_date(entries,record.get("tier",""))
                    if date:
                        record["earnedDate"]=date
                except Exception:
                    pass
                finally:
                    try:
                        page.keyboard.press("Escape")
                        date_nodes.first.wait_for(state="hidden",timeout=1500)
                    except Exception:
                        # Never read a stale date from a different achievement.
                        page.goto(GITHUB_PROFILE,wait_until="domcontentloaded",timeout=20000)
        finally:browser.close()
    return records

def live_github():
    import httpx
    with httpx.Client(timeout=12,follow_redirects=False) as client:
        r=client.get(GITHUB_PROFILE,headers={"Accept":"text/html","User-Agent":"efem360-portfolio-badges/1.0"})
        r.raise_for_status()
        records=github_badges(r.text)
    try:return enrich_github_dates(records)
    except Exception:return records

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
        browser=pw.chromium.launch(headless=True,executable_path=shutil.which("google-chrome") or shutil.which("chromium"),args=["--disable-dev-shm-usage"])
        try:
            ctx=browser.new_context(locale="en-US",accept_downloads=False)
            page=ctx.new_page()
            page.goto(GOOGLE_PROFILE,wait_until="domcontentloaded",timeout=20000)
            page.locator("h4.badge-title").first.wait_for(timeout=12000)
            if urlparse(page.url).netloc!="me.developers.google.com":raise RuntimeError("Unexpected profile redirect")
            return google_badges(page.content())
        finally:browser.close()

