#!/usr/bin/env python3
"""Publish only verified, owner-owned public repository routing metadata.

The collector uses GitHub's unauthenticated public user endpoint. No API token,
private-repository endpoint, user account data or repository content is read.
An incomplete or unverifiable list produces an explicit empty snapshot.
"""
import datetime
import json
import re
import sys
import urllib.parse
import urllib.request

OWNER="efem360"
# The portfolio website and GitHub profile README are not collaboration projects.
EXCLUDED={"efem360.github.io","efem360"}
ROOT=f"https://api.github.com/users/{OWNER}/repos"
PAGE_SIZE=100
MAX_PAGES=5
MAX_RESPONSE=8*1024*1024
NAME=re.compile(r"[A-Za-z0-9_.-]{1,100}\Z")

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

def page_url(page):
    return ROOT+"?"+urllib.parse.urlencode({"type":"owner","sort":"full_name","direction":"asc","per_page":PAGE_SIZE,"page":page})

def public_record(repo):
    if not isinstance(repo,dict):raise ValueError("Unexpected repository record")
    owner=repo.get("owner")
    name=repo.get("name")
    if (not isinstance(owner,dict) or owner.get("login")!=OWNER or owner.get("type")!="User"
        or not isinstance(name,str) or not NAME.fullmatch(name) or name in {".",".."}
        or repo.get("full_name")!=f"{OWNER}/{name}"
        or repo.get("private") is not False or repo.get("visibility")!="public"
        or repo.get("html_url")!=f"https://github.com/{OWNER}/{name}"):
        raise ValueError("Repository identity/visibility not verified")
    if type(repo.get("id")) is not int or repo["id"]<1:
        raise ValueError("Invalid repository identity")
    if any(type(repo.get(flag)) is not bool for flag in ("has_issues","archived","disabled")):
        raise ValueError("Repository capability not verified")
    # A public writable/branch-containing forkable repo with pull requests
    # explicitly enabled can accept public contributions. Unknown capability is
    # not treated as an open contribution path.
    size,branch=repo.get("size"),repo.get("default_branch")
    can_pull_requests=(not repo["archived"] and not repo["disabled"]
        and repo.get("has_pull_requests") is True and repo.get("allow_forking") is True
        and type(size) is int and size>0 and isinstance(branch,str) and bool(branch.strip())
        and repo.get("pulls_url")==f"https://api.github.com/repos/{OWNER}/{name}/pulls{{/number}}")
    return {"name":name,"full_name":repo["full_name"],"html_url":repo["html_url"],"visibility":"public",
            "has_issues":repo["has_issues"],"archived":repo["archived"],"disabled":repo["disabled"],
            "can_pull_requests":can_pull_requests}

def fetch_page(opener,page):
    url=page_url(page)
    request=urllib.request.Request(url,headers={"Accept":"application/vnd.github+json","User-Agent":"efem360-public-project-index/1.0","X-GitHub-Api-Version":"2022-11-28"})
    # This request deliberately has no Authorization header or injected token.
    with opener.open(request,timeout=20) as response:
        if response.status!=200 or response.geturl()!=url:raise ValueError("Unexpected GitHub response")
        raw=response.read(MAX_RESPONSE+1)
        if len(raw)>MAX_RESPONSE:raise ValueError("Repository list too large")
        body=json.loads(raw)
        if not isinstance(body,list) or len(body)>PAGE_SIZE:raise ValueError("Unexpected GitHub list")
        links=response.headers.get("Link","")
        return body,'rel="next"' in links

def collect(opener=None):
    opener=opener or urllib.request.build_opener(NoRedirect())
    records=[];ids=set();names=set()
    for page in range(1,MAX_PAGES+1):
        body,has_next=fetch_page(opener,page)
        for repo in body:
            item=public_record(repo)
            identity,name=repo["id"],item["name"].casefold()
            if identity in ids or name in names:raise ValueError("Duplicate repository")
            ids.add(identity);names.add(name)
            if name not in EXCLUDED:records.append(item)
        if not has_next and len(body)<PAGE_SIZE:
            return sorted(records,key=lambda x:x["name"].casefold())
        if has_next and not body:raise ValueError("Incomplete paginated list")
        # Fetch the next fixed public endpoint, never a URL supplied by Link.
    raise ValueError("Public repository pagination bound reached")

def snapshot(opener=None):
    checked_at=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")
    try:
        return {"schema_version":1,"owner":OWNER,"checked_at":checked_at,"verified":True,"repositories":collect(opener)}
    except (OSError,ValueError,TypeError) as exc:
        # Explicitly revoke publication of prior links on failure: do not
        # preserve stale repository names or statuses in the public snapshot.
        print("Public project index unavailable: "+type(exc).__name__,file=sys.stderr)
        return {"schema_version":1,"owner":OWNER,"checked_at":checked_at,"verified":False,"repositories":[]}

if __name__=="__main__":
    print(json.dumps(snapshot(),ensure_ascii=False,indent=2))
