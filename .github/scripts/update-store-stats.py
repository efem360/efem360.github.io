#!/usr/bin/env python3
"""Read public first-party store metrics; no secrets, credentials or writes to stores."""
import concurrent.futures, datetime, json, urllib.request, urllib.error, re, sys, os
from pathlib import Path
SOURCES = {
  "greasy": "https://api.greasyfork.org/en/users/929592.json",
  "firefox": "https://addons.mozilla.org/api/v5/addons/addon/youtube-master-hub/",
  "edge": "https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/hbjpapdoflfmkmicdbgepaijghnkeoap",
  "chrome": "https://api.github.com/repos/efem360/YouTube-Master-Hub/releases?per_page=100",
  "ytmh": "https://api.github.com/repos/efem360/YouTube-Master-Hub",
  "userscripts": "https://api.github.com/repos/efem360/Tampermonkey-Scripts",
  "speech": "https://api.github.com/repos/efem360/Turkish-Speech-Synthesizer"
}
def integer(value):
    if type(value) is not int or value < 0: raise ValueError("Invalid count")
    return value
def read(key):
    headers={"User-Agent":"efem360-public-portfolio-stats/1.0","Accept":"application/json"}
    # The ephemeral Actions token is sent only to the fixed GitHub API endpoints.
    if SOURCES[key].startswith("https://api.github.com/repos/efem360/") and os.environ.get("GITHUB_TOKEN"):
        headers["Accept"]="application/vnd.github+json"
        headers["X-GitHub-Api-Version"]="2022-11-28"
    req = urllib.request.Request(SOURCES[key],headers=headers)
    if SOURCES[key].startswith("https://api.github.com/repos/efem360/") and os.environ.get("GITHUB_TOKEN"):
        req.add_unredirected_header("Authorization","Bearer "+os.environ["GITHUB_TOKEN"])
    with urllib.request.urlopen(req,timeout=20) as r:
        if r.status != 200 or r.geturl().split('/')[2] != SOURCES[key].split('/')[2]: raise ValueError("Unexpected response")
        if key == "chrome" and 'rel="next"' in r.headers.get("Link",""): raise ValueError("More release pages than bounded collector supports")
        body = json.loads(r.read(2_000_000))
    if key in {"ytmh","userscripts","speech"}:
        if body["private"] or body["full_name"].lower() != SOURCES[key].split("/repos/")[1].lower(): raise ValueError("Unexpected repository")
        return {"stars":integer(body["stargazers_count"]), "forks":integer(body["forks_count"])}
    if key == "greasy":
        if body["id"] != 929592 or body["name"] != "efem360": raise ValueError("Unexpected author")
        scripts = body["scripts"]
        if len({s["id"] for s in scripts}) != len(scripts): raise ValueError("Duplicate scripts")
        return {"scripts": len(scripts), "installs":sum(integer(s["total_installs"]) for s in scripts), "daily_installs":sum(integer(s["daily_installs"]) for s in scripts)}
    if key == "firefox":
        if body["slug"] != "youtube-master-hub": raise ValueError("Unexpected add-on")
        return {"daily_users": integer(body["average_daily_users"]), "weekly_downloads":integer(body["weekly_downloads"])}
    if key == "edge":
        if body["crxId"] != "hbjpapdoflfmkmicdbgepaijghnkeoap" or body["developer"] != "efem360" or body["name"] != "YouTube Master Hub": raise ValueError("Unexpected Edge add-on")
        return {"active_installs":integer(body["activeInstallCount"]), "ratings":integer(body["ratingCount"])}
    if key == "chrome":
        assets = [a for r in body if not r["draft"] for a in r["assets"] if re.fullmatch(r"youtube-master-hub-chrome-[A-Za-z0-9.-]+\.zip",a["name"])]
        if not assets or len({a["id"] for a in assets}) != len(assets): raise ValueError("Invalid release assets")
        return {"downloads":sum(integer(a["download_count"]) for a in assets), "assets":len(assets), "releases":len([r for r in body if not r["draft"]]), "release_asset_downloads":sum(integer(a["download_count"]) for r in body if not r["draft"] for a in r["assets"])}
def main():
    now=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")
    out={"checked_at":now,"metrics":{},"source_checked_at":{},"stale_sources":[],"successful_sources":[]}
    try:
        previous=json.loads(Path("docs/assets/store-stats.json").read_text(encoding="utf-8"))
    except (OSError,ValueError):
        previous={}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        futures={k:executor.submit(read,k) for k in SOURCES}
        for key,future in futures.items():
            try:
                out["metrics"][key]=future.result()
                out["source_checked_at"][key]=now
                out["successful_sources"].append(key)
            except Exception as exc:
                old=previous.get("metrics",{}).get(key)
                out["metrics"][key]=old if isinstance(old,dict) else None
                if isinstance(old,dict):
                    out["source_checked_at"][key]=previous.get("source_checked_at",{}).get(key,previous.get("checked_at"))
                    out["stale_sources"].append(key)
                print(f"{key}: unavailable ({type(exc).__name__}, HTTP {getattr(exc,'code','n/a')}); retained last verified value if available",file=sys.stderr)
    out["metrics"]["opera"]=None
    print(json.dumps(out,ensure_ascii=False,indent=2))
if __name__ == "__main__": main()
