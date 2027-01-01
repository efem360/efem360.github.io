#!/usr/bin/env python3
"""No-network tests for public-repository visibility gates and aggregate stats."""
import importlib.util
import json
from pathlib import Path
import unittest
from urllib.error import HTTPError
from unittest.mock import patch

spec=importlib.util.spec_from_file_location("stats",Path(__file__).with_name("update-store-stats.py"))
stats=importlib.util.module_from_spec(spec);spec.loader.exec_module(stats)

class Response:
    status=200
    headers={}
    def __init__(self,url,body):self.url=url;self.body=body
    def geturl(self):return self.url
    def read(self,_):return json.dumps(self.body).encode()
    def __enter__(self):return self
    def __exit__(self,*_):return False

def repository(key,private=False):
    return {"full_name":stats.SOURCES[key].split("/repos/")[1],"private":private,"visibility":"private" if private else "public","stargazers_count":0,"forks_count":2}

class PublicStatsTest(unittest.TestCase):
    def test_gmh_config_rejects_nonpublic_identity_and_arbitrary_url(self):
        empty={"firefox":None,"edge":None,"chrome":None}
        self.assertEqual(stats.validate_gmh_config(empty),{})
        for entry in ({"owner":"other","slug":"real-addon"},{"owner":"efem360","slug":"https://wrong.example/"},{"owner":"efem360","slug":"../private"},{"owner":"efem360","slug":"real-addon","url":"https://wrong.example/"}):
            with self.assertRaises(ValueError):stats.validate_gmh_config({**empty,"firefox":entry})
        valid=stats.validate_gmh_config({**empty,"firefox":{"owner":"efem360","slug":"fixture-only"}})
        data={"slug":"fixture-only","name":{"en-US":"Google Master Hub"},"authors":[{"username":"efem360"}],"average_daily_users":0,"weekly_downloads":7}
        self.assertEqual(stats.parse_gmh_store("gmh_firefox",data,valid),{"daily_users":0,"weekly_downloads":7})
        with self.assertRaises(stats.NonPublicSource):stats.parse_gmh_store("gmh_firefox",{**data,"authors":[{"username":"other"}]},valid)

    def test_google_chrome_real_package_names_exclude_other_assets(self):
        settings={"chrome":{"owner":"efem360","asset_prefix":"google-master-hub-"}}
        body=[{"draft":False,"assets":[{"id":1,"name":"google-master-hub-0.1.0-chrome.zip","download_count":1},{"id":2,"name":"google-master-hub-0.1.0-dev1-source.zip","download_count":100},{"id":3,"name":"google-master-hub-0.1.0-firefox-unsigned.xpi","download_count":100}]}]
        self.assertEqual(stats.parse_gmh_store("gmh_chrome",body,settings),{"downloads":1})

    def test_private_repository_prevents_traffic_and_release_requests(self):
        for suffix in ("_releases","_traffic"):
            calls=[]
            def fixture(request,**_):
                calls.append(request.full_url)
                return Response(request.full_url,repository("gmh",True))
            with patch.object(stats.urllib.request,"urlopen",fixture):
                with self.assertRaises(stats.NonPublicSource):stats.read("gmh"+suffix)
            self.assertEqual(calls,[stats.SOURCES["gmh"]])

    def test_unknown_visibility_clears_prior_public_snapshot(self):
        for code in (403,404,429,500):
            for key,metadata in (("gmh","gmh"),("gmh_releases","gmh"),("gmh_traffic","gmh"),("chrome","ytmh"),("speech","speech"),("speech_releases","speech"),("speech_traffic","speech")):
                calls=[]
                def fixture(request,**_):
                    calls.append(request.full_url)
                    raise HTTPError(request.full_url,code,"unavailable",{},None)
                with patch.object(stats.urllib.request,"urlopen",fixture):
                    with self.assertRaises(stats.NonPublicSource) as err:stats.read(key)
                self.assertEqual(calls,[stats.SOURCES[metadata]])
                self.assertIsNone(stats.previous_metric({"metrics":{key:{"views":99}}},key,err.exception))

    def test_revoked_traffic_access_clears_prior_aggregate(self):
        def fixture(request,**_):
            if request.full_url==stats.SOURCES["ytmh"]:return Response(request.full_url,repository("ytmh"))
            raise HTTPError(request.full_url,403,"unauthorized",{},None)
        with patch.object(stats.urllib.request,"urlopen",fixture):
            with self.assertRaises(stats.NonPublicSource) as err:stats.read("ytmh_traffic")
        self.assertIsNone(stats.previous_metric({"metrics":{"ytmh_traffic":{"views":99}}},"ytmh_traffic",err.exception))

    def test_public_aggregate_views_no_daily_or_unique_visitors(self):
        def fixture(request,**_):
            body=repository("ytmh") if request.full_url==stats.SOURCES["ytmh"] else {"count":27,"uniques":5,"views":[{"count":7}]}
            return Response(request.full_url,body)
        with patch.object(stats.urllib.request,"urlopen",fixture):
            self.assertEqual(stats.read("ytmh_traffic"),{"views":27})

    def test_traffic_secret_sent_only_to_four_authorized_routes(self):
        calls=[]
        def fixture(request,**_):
            key=next(k for k,v in stats.SOURCES.items() if v==request.full_url)
            calls.append((key,request.get_header("Authorization")))
            if key in stats.REPO_METADATA:return Response(request.full_url,repository(key))
            return Response(request.full_url,{"count":3})
        with patch.dict(stats.os.environ,{"GITHUB_TOKEN":"fixture-workflow","PORTFOLIO_TRAFFIC_TOKEN":"fixture-owner"},clear=True),patch.object(stats.urllib.request,"urlopen",fixture):
            for key in ("ytmh","gmh","userscripts","speech"):
                self.assertEqual(stats.read(key+"_traffic"),{"views":3})
        for key,token in calls:
            self.assertEqual(token,"Bearer fixture-owner" if key.endswith("_traffic") else "Bearer fixture-workflow")

    def test_public_release_assets_exclude_drafts_and_preserve_zero(self):
        def fixture(request,**_):
            body=repository("userscripts") if request.full_url==stats.SOURCES["userscripts"] else [{"id":1,"draft":False,"assets":[{"id":11,"download_count":3},{"id":12,"download_count":0}]},{"id":2,"draft":True,"assets":[{"id":21,"download_count":100}]}]
            return Response(request.full_url,body)
        with patch.object(stats.urllib.request,"urlopen",fixture):
            self.assertEqual(stats.read("userscripts_releases"),{"releases":1,"release_asset_downloads":3})
            self.assertEqual(stats.read("userscripts"),{"stars":0,"forks":2})


    def test_speech_visibility_and_aggregate_metrics(self):
        calls=[]
        def fixture(request,**_):
            url=request.full_url;calls.append(url)
            if url==stats.SOURCES["speech"]:body=repository("speech")
            elif url==stats.SOURCES["speech_releases"]:body=[{"id":1,"draft":False,"assets":[{"id":11,"download_count":0}]},{"id":2,"draft":True,"assets":[{"id":22,"download_count":900}]}]
            elif url==stats.SOURCES["speech_traffic"]:raise HTTPError(url,403,"denied",{},None)
            else:raise AssertionError(url)
            return Response(url,body)
        with patch.object(stats.urllib.request,"urlopen",fixture):
            self.assertEqual(stats.read("speech"),{"stars":0,"forks":2})
            self.assertEqual(stats.read("speech_releases"),{"releases":1,"release_asset_downloads":0})
            with self.assertRaises(stats.NonPublicSource) as err:stats.read("speech_traffic")
        self.assertIsNone(stats.previous_metric({"metrics":{"speech_traffic":{"views":99}}},"speech_traffic",err.exception))
        self.assertEqual(calls,[stats.SOURCES["speech"],stats.SOURCES["speech"],stats.SOURCES["speech_releases"],stats.SOURCES["speech"],stats.SOURCES["speech_traffic"]])
        for suffix in ("","_releases","_traffic"):
            private_calls=[]
            def private_fixture(request,**_):
                private_calls.append(request.full_url)
                return Response(request.full_url,repository("speech",private=True))
            with patch.object(stats.urllib.request,"urlopen",private_fixture):
                with self.assertRaises(stats.NonPublicSource):stats.read("speech"+suffix)
            self.assertEqual(private_calls,[stats.SOURCES["speech"]])

if __name__=="__main__":unittest.main()
