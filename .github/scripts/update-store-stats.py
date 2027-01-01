#!/usr/bin/env python3
"""Read first-party metrics and optional authorized aggregate GA4 reports."""
import concurrent.futures, datetime, json, urllib.request, urllib.error, re, sys, os
from pathlib import Path
SOURCES = {
  "greasy": "https://api.greasyfork.org/en/users/929592.json",
  "firefox": "https://addons.mozilla.org/api/v5/addons/addon/youtube-master-hub/",
  "edge": "https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/hbjpapdoflfmkmicdbgepaijghnkeoap",
  "chrome": "https://api.github.com/repos/efem360/YouTube-Master-Hub/releases?per_page=100",
  "ytmh": "https://api.github.com/repos/efem360/YouTube-Master-Hub",
  "userscripts": "https://api.github.com/repos/efem360/Tampermonkey-Scripts",
  "gmh": "https://api.github.com/repos/efem360/Google-Master-Hub",
  "ytmh_traffic": "https://api.github.com/repos/efem360/YouTube-Master-Hub/traffic/views",
  "userscripts_releases": "https://api.github.com/repos/efem360/Tampermonkey-Scripts/releases?per_page=100",
  "userscripts_traffic": "https://api.github.com/repos/efem360/Tampermonkey-Scripts/traffic/views",
  "gmh_releases": "https://api.github.com/repos/efem360/Google-Master-Hub/releases?per_page=100",
  "gmh_traffic": "https://api.github.com/repos/efem360/Google-Master-Hub/traffic/views",
  "speech": "https://api.github.com/repos/efem360/Turkish-Speech-Synthesizer",
  "speech_releases": "https://api.github.com/repos/efem360/Turkish-Speech-Synthesizer/releases?per_page=100",
  "speech_traffic": "https://api.github.com/repos/efem360/Turkish-Speech-Synthesizer/traffic/views"
}
class NonPublicSource(ValueError):
    """Never publish a private repository's metrics."""

GMH_OWNER="efem360"
GMH_STORE_KEYS={"firefox","edge","chrome"}
def validate_gmh_config(raw):
    """Accept identifiers only. Endpoints are constructed from a fixed allowlist."""
    if type(raw) is not dict or set(raw)!=GMH_STORE_KEYS:raise ValueError("Invalid store config")
    result={}
    for platform,entry in raw.items():
        if entry is None:continue
        field={"firefox":"slug","edge":"crx_id","chrome":"asset_prefix"}[platform]
        pattern={"firefox":r"[a-z0-9][a-z0-9_-]{0,99}","edge":r"[a-p]{32}","chrome":r"(?:google-master-hub-|google-master-hub-chrome-[a-z0-9.-]{0,40})"}[platform]
        if type(entry) is not dict or set(entry)!={"owner",field} or entry["owner"]!=GMH_OWNER or not isinstance(entry[field],str) or not re.fullmatch(pattern,entry[field]):
            raise ValueError("Invalid Google Master Hub listing identity")
        result[platform]=entry
    return result

try:
    GMH_SETTINGS=validate_gmh_config(json.loads(Path(__file__).with_name("gmh_store_sources.json").read_text(encoding="utf-8")))
except (OSError,ValueError):
    GMH_SETTINGS={}
    print("Google Master Hub store source config unavailable",file=sys.stderr)
if "firefox" in GMH_SETTINGS:
    SOURCES["gmh_firefox"]="https://addons.mozilla.org/api/v5/addons/addon/"+GMH_SETTINGS["firefox"]["slug"]+"/"
if "edge" in GMH_SETTINGS:
    SOURCES["gmh_edge"]="https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/"+GMH_SETTINGS["edge"]["crx_id"]
if "chrome" in GMH_SETTINGS:
    SOURCES["gmh_chrome"]="https://api.github.com/repos/efem360/Google-Master-Hub/releases?per_page=100"

def gmh_name(value):
    names=value.values() if isinstance(value,dict) else [value]
    return any(isinstance(name,str) and re.sub(r"[^a-z0-9]+","",name.casefold())=="googlemasterhub" for name in names)

def parse_gmh_store(key,body,settings):
    if key=="gmh_firefox":
        if body.get("slug")!=settings["firefox"]["slug"] or not gmh_name(body.get("name")) or not any(a.get("username","").casefold()==GMH_OWNER or a.get("name","").casefold()==GMH_OWNER for a in body.get("authors",[]) if isinstance(a,dict)):
            raise NonPublicSource("Unverified Mozilla listing identity")
        return {"daily_users":integer(body["average_daily_users"]),"weekly_downloads":integer(body["weekly_downloads"])}
    if key=="gmh_edge":
        if body.get("crxId")!=settings["edge"]["crx_id"] or str(body.get("developer","")).casefold()!=GMH_OWNER or not gmh_name(body.get("name")):
            raise NonPublicSource("Unverified Edge listing identity")
        return {"active_installs":integer(body["activeInstallCount"]),"ratings":integer(body["ratingCount"])}
    if key=="gmh_chrome":
        prefix=settings["chrome"]["asset_prefix"]
        pattern=(re.escape(prefix)+r"(?:[0-9][A-Za-z0-9.-]*-chrome|chrome-[A-Za-z0-9.-]+)\.zip" if prefix=="google-master-hub-" else re.escape(prefix)+r"[A-Za-z0-9.-]+\.zip")
        assets=[a for r in body if r["draft"] is False for a in r["assets"] if re.fullmatch(pattern,a["name"])]
        if not assets or len({a["id"] for a in assets})!=len(assets):raise NonPublicSource("Unverified Google Master Hub Chrome release assets")
        return {"downloads":sum(integer(a["download_count"]) for a in assets)}
    raise ValueError("Unsupported Google Master Hub source")
def integer(value):
    if type(value) is not int or value < 0: raise ValueError("Invalid count")
    return value
REPO_METADATA={"ytmh","userscripts","gmh","speech"}
def read(key):
    # Public repository metadata is an explicit visibility precondition for
    # separately collected release and aggregate traffic metrics. Metadata
    # failure (including inaccessible/404 repos) is unknown, never public.
    if key in {"chrome","gmh_chrome"} or key.endswith(("_releases","_traffic")):
        read("ytmh" if key=="chrome" else "gmh" if key=="gmh_chrome" else key.rsplit("_",1)[0])
    try:
        return read_source(key)
    except NonPublicSource:
        raise
    except Exception as exc:
        if key in REPO_METADATA:
            raise NonPublicSource("Repository public visibility could not be verified") from exc
        if (key in {"chrome","gmh_chrome","gmh_firefox","gmh_edge"} or key.endswith(("_releases","_traffic"))) and isinstance(exc,urllib.error.HTTPError) and exc.code in {401,403,404}:
            raise NonPublicSource("Repository statistics access could not be verified") from exc
        raise

def previous_metric(previous,key,exc):
    # Never persist historical values for an unknown/inaccessible/private repo.
    # A configured store identifier may have changed since yesterday; without
    # fresh identity validation, old counters could belong to a different listing.
    return None if isinstance(exc,NonPublicSource) or key in {"gmh_firefox","gmh_edge","gmh_chrome"} else previous.get("metrics",{}).get(key)

def read_source(key):
    headers={"User-Agent":"efem360-public-portfolio-stats/1.0","Accept":"application/json"}
    # The owner-provided, read-only credential is scoped exclusively to the
    # four fixed traffic endpoints; never use it for other APIs or redirects.
    github_api=SOURCES[key].startswith("https://api.github.com/repos/efem360/")
    traffic=key in {"ytmh_traffic","gmh_traffic","userscripts_traffic","speech_traffic"}
    token=(os.environ.get("PORTFOLIO_TRAFFIC_TOKEN") if traffic else None) or os.environ.get("GITHUB_TOKEN")
    if github_api and token:
        headers["Accept"]="application/vnd.github+json"
        headers["X-GitHub-Api-Version"]="2022-11-28"
    req = urllib.request.Request(SOURCES[key],headers=headers)
    if github_api and token:
        req.add_unredirected_header("Authorization","Bearer "+token)
    with urllib.request.urlopen(req,timeout=20) as r:
        if r.status != 200 or r.geturl().split('/')[2] != SOURCES[key].split('/')[2]: raise ValueError("Unexpected response")
        if (key in {"chrome","gmh_chrome"} or key.endswith("_releases")) and 'rel="next"' in r.headers.get("Link",""): raise ValueError("More release pages than bounded collector supports")
        body = json.loads(r.read(2_000_000))
    if key in {"gmh_firefox","gmh_edge","gmh_chrome"}:
        return parse_gmh_store(key,body,GMH_SETTINGS)
    if key in REPO_METADATA:
        if body.get("private") is not False or body.get("visibility","public") != "public": raise NonPublicSource("Repository is not public")
        if body["full_name"].lower() != SOURCES[key].split("/repos/")[1].lower(): raise ValueError("Unexpected repository")
        return {"stars":integer(body["stargazers_count"]), "forks":integer(body["forks_count"])}
    if key.endswith("_traffic"):
        # GitHub permits the 14-day aggregate only when the caller has sufficient
        # repository rights. Never publish unique visitor or per-day records.
        return {"views":integer(body["count"])}
    if key.endswith("_releases"):
        if type(body) is not list:raise ValueError("Invalid releases response")
        releases=[r for r in body if r["draft"] is False]
        assets=[a for r in releases for a in r["assets"]]
        if len({r["id"] for r in releases})!=len(releases) or len({a["id"] for a in assets})!=len(assets):raise ValueError("Duplicate release records")
        return {"releases":len(releases),"release_asset_downloads":sum(integer(a["download_count"]) for a in assets)}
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
def read_analytics(property_id, hostname):
    # Only authorized, aggregate website traffic. Never publish credentials or user-level records.
    from google.oauth2 import service_account
    from google.auth.transport.requests import AuthorizedSession
    if not re.fullmatch(r"[0-9]+", property_id):
        raise ValueError("Invalid GA4 property ID")
    account = json.loads(os.environ["GA4_SERVICE_ACCOUNT_JSON"])
    credentials = service_account.Credentials.from_service_account_info(
        account, scopes=["https://www.googleapis.com/auth/analytics.readonly"])
    with AuthorizedSession(credentials) as session:
        response = session.post(
            f"https://analyticsdata.googleapis.com/v1beta/properties/{property_id}:runReport",
            json={"dateRanges":[{"startDate":"29daysAgo","endDate":"today"}],
                  "dimensions":[{"name":"hostName"}],
                  "metrics":[{"name":"totalUsers"}],
                  "dimensionFilter":{"filter":{"fieldName":"hostName","stringFilter":{"matchType":"EXACT","value":hostname,"caseSensitive":False}}}},
            timeout=20, allow_redirects=False)
        if response.status_code != 200:
            raise ValueError("GA4 report unavailable")
        body = response.json()
    if [metric["name"] for metric in body.get("metricHeaders",[])] != ["totalUsers"]:
        raise ValueError("Unexpected GA4 metrics")
    if body.get("metadata",{}).get("subjectToThresholding"):
        raise ValueError("GA4 report is thresholded")
    rows = body.get("rows",[])
    if len(rows) != 1 or rows[0]["dimensionValues"][0]["value"].lower() != hostname:
        raise ValueError("No verified hostname row in GA4 report")
    value = rows[0]["metricValues"][0]["value"]
    if not re.fullmatch(r"[0-9]+", value): raise ValueError("Invalid visitor count")
    return {"visitors":integer(int(value))}
def main():
    now=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")
    # Explicit null when a store source remains unconfigured or is removed.
    unconfigured={"gmh_"+p:None for p in GMH_STORE_KEYS if p not in GMH_SETTINGS}
    out={"checked_at":now,"metrics":unconfigured,"source_checked_at":{},"stale_sources":[],"successful_sources":[]}
    try:
        previous=json.loads(Path("docs/assets/store-stats.json").read_text(encoding="utf-8"))
    except (OSError,ValueError):
        previous={}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        futures={k:executor.submit(read,k) for k in SOURCES}
        # These are separate Analytics properties, verified in Admin > Data streams.
        ga_sources = {"analytics":("GA4_PROPERTY_ID","efem360.github.io"),
                      "bio":("GA4_BIO_PROPERTY_ID","bio.link")}
        for source,(setting,hostname) in ga_sources.items():
            property_id=os.environ.get(setting)
            if property_id and os.environ.get("GA4_SERVICE_ACCOUNT_JSON"):
                futures[source]=executor.submit(read_analytics,property_id,hostname)
            else:
                out["metrics"][source]=None
                print(f"{source}: GA4 report access not configured",file=sys.stderr)
        for key,future in futures.items():
            try:
                out["metrics"][key]=future.result()
                out["source_checked_at"][key]=now
                out["successful_sources"].append(key)
            except Exception as exc:
                # A source explicitly identified as nonpublic never retains
                # earlier values. Other failures preserve last verified public data.
                old=previous_metric(previous,key,exc)
                out["metrics"][key]=old if isinstance(old,dict) else None
                if isinstance(old,dict):
                    out["source_checked_at"][key]=previous.get("source_checked_at",{}).get(key,previous.get("checked_at"))
                    out["stale_sources"].append(key)
                print(f"{key}: unavailable ({type(exc).__name__}, HTTP {getattr(exc,'code','n/a')}); retained last verified value if available",file=sys.stderr)
    out["metrics"]["opera"]=None
    print(json.dumps(out,ensure_ascii=False,indent=2))
if __name__ == "__main__": main()
