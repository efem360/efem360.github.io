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
    """Return distinct earned cards, not distinct artwork; preserve old IDs for unique art."""
    from collections import Counter
    from lxml import html as LH
    dom=LH.fromstring(html); earned=[]
    cards=dom.xpath("//*[contains(concat(' ',normalize-space(@class),' '),' badge ') and .//h4[contains(@class,'badge-title')]]")
    for card in cards:
        names=card.xpath(".//h4[contains(@class,'badge-title')]")
        imgs=card.xpath(".//*[contains(@class,'badge-icon-wrapper')]//img")
        dates=card.xpath(".//*[contains(@class,'badge-date')]/text()")
        date=text("".join(dates),80) or ""
        # Only an explicit in-progress state is excluded; unknown/missing earned
        # evidence is a collection failure, not permission to publish fewer badges.
        marker=" ".join([date,card.get("class",""),card.get("aria-label","")])
        if re.search(r"\bin[ -]progress\b|\bnot[ -]earned\b",marker,re.I):continue
        try:
            if not date:raise ValueError()
            datetime.strptime(date,"%b %d, %Y")
        except ValueError:
            raise RuntimeError("Google badge lacks a verified earned date")
        title=text(names[0].text_content()) if len(names)==1 else None
        asset=approved_asset(imgs[0].get("src",""),"google") if len(imgs)==1 else None
        if not title or not asset:raise RuntimeError("Incomplete Google earned badge")
        counters=card.xpath(".//*[contains(@class,'badge-icon-counter')]/text()")
        count="".join(counters).strip()
        counter=int(count) if re.fullmatch(r"[0-9]{1,4}",count) and int(count)>0 else None
        earned.append((title,asset,date,counter))
    if not earned or len(earned)>500:raise RuntimeError("Invalid Google earned badge count")
    identities={(record[0],record[1]) for record in earned}
    if len(identities)!=len(earned):raise RuntimeError("Duplicate Google earned badge identity")
    artwork_counts=Counter(record[1] for record in earned)
    out=[]
    for title,asset,date,counter in earned:
        identity=asset if artwork_counts[asset]==1 else asset+"\0"+title
        out.append({"platform":"google","id":hashlib.sha256(identity.encode()).hexdigest()[:24],
                    "title":title+(" · x"+str(counter) if counter and counter>1 else ""),
                    "description":"","earnedDate":datetime.strptime(date,"%b %d, %Y").date().isoformat(),"image":asset,**({"counter":counter} if counter else {})})
    return out

def collect_google_page(page):
    """Expand the official public profile's earned-badge grid before parsing."""
    titles=page.locator("h4.badge-title")
    titles.first.wait_for(timeout=12000)
    expand=page.get_by_role("button",name="Expand to see all",exact=True)
    collapse=page.get_by_role("button",name="Collapse to see less",exact=True)
    initial=titles.count()
    # The real profile currently shows the first 16 cards until expanded.
    # Wait for the accessible control when at that boundary; an ambiguous
    # collapsed state must keep the last verified snapshot.
    if initial>=16 and not expand.is_visible() and not collapse.is_visible():
        try:expand.wait_for(state="visible",timeout=4000)
        except Exception:raise RuntimeError("Google badge expansion status not verified")
    if expand.is_visible():
        if expand.count()!=1:raise RuntimeError("Ambiguous Google badge expansion")
        expand.click(timeout=4000)
        collapse.wait_for(state="visible",timeout=12000)
        page.wait_for_function("(initial) => document.querySelectorAll('h4.badge-title').length > initial",arg=initial,timeout=12000)
        if expand.is_visible():raise RuntimeError("Google badge expansion incomplete")
    snapshot=page.content()
    if page.locator("h4.badge-title").count()<initial:raise RuntimeError("Google badge grid changed during read")
    records=google_badges(snapshot)
    return enrich_google_details(page,records)

def enrich_google_details(page,records):
    """Read exact public detail dialogs, with title, artwork and date verification."""
    for record in records:
        title=record["title"]
        if record.get("counter",0)>1:title=title.removesuffix(" · x"+str(record["counter"]))
        # Match the card before opening; shared artwork is not identity.
        candidates=page.locator(".badge").filter(has=page.get_by_role("heading",name=title,exact=True))
        matching=[card for card in candidates.all() if card.locator(".badge-icon-wrapper img").count()==1 and card.locator(".badge-icon-wrapper img").get_attribute("src")==record["image"]]
        if len(matching)!=1:raise RuntimeError("Google detail card identity ambiguous")
        button=matching[0].get_by_role("button",name=title,exact=True)
        if button.count()!=1:raise RuntimeError("Google detail control ambiguous")
        dialog=page.locator("dialog[open]:has(.badge-details-modal-title)")
        if dialog.count():raise RuntimeError("Unexpected previously open Google detail")
        button.click(timeout=4000)
        dialog.wait_for(state="visible",timeout=8000)
        if dialog.count()!=1:raise RuntimeError("Google detail dialog ambiguous")
        heading=dialog.locator(".badge-details-modal-title")
        subtitle=dialog.locator(".badge-details-modal-subtitle")
        image=dialog.locator(".badge-details-modal-image img")
        description=dialog.locator(".badge-details-modal-description")
        if heading.count()!=1 or subtitle.count()!=1 or image.count()!=1 or description.count()!=1:
            raise RuntimeError("Google detail incomplete")
        expected_date=datetime.strptime(record["earnedDate"],"%Y-%m-%d").date()
        raw_date=subtitle.inner_text(timeout=3000).strip()
        try:actual_date=datetime.strptime(raw_date.removeprefix("Earned "),"%b %d, %Y").date()
        except ValueError:raise RuntimeError("Google detail date invalid")
        body=text(description.inner_text(timeout=3000),1000)
        if heading.inner_text(timeout=3000).strip()!=title or not raw_date.startswith("Earned ") or actual_date!=expected_date or image.get_attribute("src")!=record["image"] or not body:
            raise RuntimeError("Google detail identity mismatch or missing official description")
        record["description"]=body
        close=dialog.get_by_role("button",name="Close",exact=True)
        if close.count()!=1:raise RuntimeError("Google detail close control ambiguous")
        close.click(timeout=3000)
        dialog.wait_for(state="hidden",timeout=5000)
    return records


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
                    panel=page.locator("details[open].js-achievement-card-details")
                    if panel.count()==1:
                        headings=panel.locator("h3").all()
                        if len(headings)==2 and headings[-1].inner_text(timeout=1000).strip()==title:
                            official=headings[-1].locator("xpath=../following-sibling::div[1]")
                            if official.count()==1:
                                explanation=text(official.inner_text(timeout=1000),1000)
                                if explanation:record["description"]=explanation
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
        # An HTTP response alone cannot prove the absence of a collapsed grid.
    # The observed public profile uses client-rendered badge tiles. An anonymous
    # disposable browser reads only public page DOM, without account/cookies.
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path=shutil.which("google-chrome") or shutil.which("chromium"),args=["--disable-dev-shm-usage"])
        try:
            ctx=browser.new_context(locale="en-US",accept_downloads=False)
            page=ctx.new_page()
            page.goto(GOOGLE_PROFILE,wait_until="domcontentloaded",timeout=20000)
            if urlparse(page.url).netloc!="me.developers.google.com":raise RuntimeError("Unexpected profile redirect")
            return collect_google_page(page)
        finally:browser.close()

