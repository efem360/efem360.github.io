#!/usr/bin/env python3
"""No-network tests for the public collaboration index."""
import importlib.util
import io
import json
from pathlib import Path
import unittest
from contextlib import redirect_stderr
from urllib.error import HTTPError

spec=importlib.util.spec_from_file_location("projects",Path(__file__).with_name("update-public-projects.py"))
projects=importlib.util.module_from_spec(spec);spec.loader.exec_module(projects)

def repo(name,ident=1,**overrides):
    return {"id":ident,"name":name,"full_name":f"efem360/{name}","html_url":f"https://github.com/efem360/{name}",
            "owner":{"login":"efem360","type":"User"},"private":False,"visibility":"public",
            "has_issues":True,"archived":False,"disabled":False,"has_pull_requests":True,"allow_forking":True,
            "size":12,"default_branch":"main","pulls_url":f"https://api.github.com/repos/efem360/{name}/pulls{{/number}}",**overrides}

class Response:
    status=200
    def __init__(self,url,body,link=""):self.url=url;self.body=body;self.headers={"Link":link}
    def geturl(self):return self.url
    def read(self,_):return json.dumps(self.body).encode()
    def __enter__(self):return self
    def __exit__(self,*_):return False

class Opener:
    def __init__(self,pages):self.pages=pages;self.calls=[]
    def open(self,request,timeout):
        assert timeout==20 and not request.has_header("Authorization")
        self.calls.append(request.full_url)
        page=self.pages[len(self.calls)-1]
        if isinstance(page,Exception):raise page
        body,link=page
        return Response(request.full_url,body,link)

class PublicProjectIndexTest(unittest.TestCase):
    def test_initial_and_future_public_repositories(self):
        opener=Opener([([repo("efem360",1),repo("efem360.github.io",2),repo("New-Project",3),repo("ExtensionTranslations",4,has_issues=False)],"")])
        data=projects.snapshot(opener)
        self.assertTrue(data["verified"])
        self.assertEqual([x["name"] for x in data["repositories"]],["ExtensionTranslations","New-Project"])
        self.assertFalse(data["repositories"][0]["has_issues"])
        self.assertTrue(data["repositories"][1]["can_pull_requests"])
        self.assertEqual(opener.calls,[projects.page_url(1)])

    def test_paginated_public_endpoint_fixed_no_follow_untrusted_link(self):
        opener=Opener([([repo("First",1)],'<https://untrusted.example/repos>; rel="next"'),([repo("Second",2)],"")])
        self.assertEqual([x["name"] for x in projects.collect(opener)],["First","Second"])
        self.assertEqual(opener.calls,[projects.page_url(1),projects.page_url(2)])

    def test_archived_disabled_and_unknown_pull_capabilities(self):
        for entry in (repo("Archive",archived=True),repo("Disabled",disabled=True),repo("NoPull",has_pull_requests=False),repo("NoFork",allow_forking=False),repo("Empty",size=0),repo("Unknown",has_pull_requests=None)):
            self.assertFalse(projects.public_record(entry)["can_pull_requests"])

    def test_private_malicious_record_invalidates_entire_snapshot(self):
        bad=[repo("Private",private=True,visibility="private"),repo("WrongOwner",owner={"login":"other","type":"User"}),repo("WrongURL",html_url="https://evil.example/"),repo("../Hidden"),repo("WrongFull",full_name="other/WrongFull"),repo("UnknownVisibility",visibility=None),repo("UnknownIssues",has_issues=None)]
        for value in bad:
            with redirect_stderr(io.StringIO()):
                data=projects.snapshot(Opener([([repo("Safe",2),value],"")]))
            self.assertFalse(data["verified"]);self.assertEqual(data["repositories"],[])

    def test_duplicate_or_bound_or_denied_never_retains_previous_names(self):
        duplicate=Opener([([repo("Same",1)],'<x>; rel="next"'),([repo("same",2)],"")])
        bounded=Opener([([repo(f"Repo{i}",i+1)],'<x>; rel="next"') for i in range(projects.MAX_PAGES)])
        denied=Opener([HTTPError(projects.page_url(1),403,"denied",{},None)])
        for opener in (duplicate,bounded,denied):
            with redirect_stderr(io.StringIO()):data=projects.snapshot(opener)
            self.assertFalse(data["verified"]);self.assertEqual(data["repositories"],[])
            self.assertLessEqual(len(opener.calls),projects.MAX_PAGES)

if __name__=="__main__":unittest.main()
