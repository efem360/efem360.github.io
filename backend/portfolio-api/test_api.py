import io, unittest
from fastapi.testclient import TestClient
from PIL import Image
import fitz
from app import create_app, parse_rows, source_manifest, raster, github_badges, google_badges
FID="abcdefghijklmnopqrstuvwx12345"
FID2="abcdefghijklmnopqrstuvwx54321"
LINK="https://drive.google.com/file/d/"+FID+"/view"
LINK2="https://drive.google.com/file/d/"+FID2+"/view"
def pdf(n):
    d=fitz.open()
    for i in range(n):
        p=d.new_page(width=595,height=842)
        p.insert_text((72,72),f"TEST PAGE {i+1}")
    raw=d.tobytes();d.close();return raw
class Fake:
    def __init__(self,n=4):
        self.cv=[["tr","CV TEST",LINK,True,"test-person","Test Person"]]
        self.docs=[["Test document",LINK2,True,"pdf","Test description"]]
        self.payload={FID:pdf(n),FID2:pdf(2)}
    def rows(self):return parse_rows(self.cv,self.docs)
    def metadata(self,row):return {"version":"1","mimeType":"application/pdf"}
    def bytes(self,row):return self.payload[row["_file"]]
class Badges:
    def get(self):return {"schemaVersion":1,"google":[],"github":[]}
class ApiTests(unittest.TestCase):
    def setUp(self):
        self.source=Fake();self.client=TestClient(create_app(self.source,Badges()))
        self.cat=self.client.get("/v1/catalog").json();self.id=self.cat["cvs"][0]["id"];self.doc=self.cat["certificates"][0]["id"]
    def test_catalog_no_raw_link_or_key(self):
        self.assertEqual(self.cat["schemaVersion"],3)
        self.assertNotIn(FID,str(self.cat));self.assertNotIn(FID2,str(self.cat));self.assertNotIn("drive.google.com",str(self.cat))
        self.assertEqual(self.cat["certificates"][0]["description"],"Test description")
    def test_images_and_all_pages(self):
        data=self.client.get(f"/v1/doc/{self.id}/manifest").json();self.assertEqual(data["pages"],4)
        for n in (1,4):
            r=self.client.get(f"/v1/doc/{self.id}/pages/{n}")
            self.assertEqual(r.status_code,200)
            self.assertEqual(r.headers["content-type"],"image/webp")
            self.assertTrue(r.content.startswith(b"RIFF"));self.assertNotIn(b"%PDF-",r.content[:16]);self.assertIn("no-store",r.headers["cache-control"])
            im=Image.open(io.BytesIO(r.content)); self.assertEqual(im.size,(data["width"],data["height"]))
        self.assertEqual(self.client.get(f"/v1/doc/{self.id}/pages/5").status_code,404)
    def test_active_removal(self):
        self.source.cv[0][3]=False
        self.assertEqual(self.client.get("/v1/catalog").json()["cvs"],[])
        self.assertEqual(self.client.get(f"/v1/doc/{self.id}/manifest").status_code,404)
        self.assertEqual(self.client.get(f"/v1/doc/{self.id}/pages/1").status_code,404)
    def test_document_removal_and_multipage(self):
        self.assertEqual(self.client.get(f"/v1/doc/{self.doc}/manifest").json()["pages"],2)
        self.assertEqual(self.client.get(f"/v1/doc/{self.doc}/pages/2").headers["content-type"],"image/webp")
        self.source.docs[0][2]=False
        self.assertEqual(self.client.get(f"/v1/doc/{self.doc}/pages/1").status_code,404)
    def test_private_content_paths_unavailable(self):
        self.assertEqual(self.client.get("/v1/doc/"+FID+"/pages/1").status_code,404)
        self.assertEqual(self.client.get("/v1/doc/"+self.id+"/pdf").status_code,404)
        self.assertEqual(self.client.get("/v1/doc/"+self.id+"/download").status_code,404)
    def test_multilingual_duplicate_and_formula(self):
        rows=[["tr","TR",LINK,True,"kemal","Kemal"],["en","EN",LINK,True,"kemal","Kemal"],["tr","TR",LINK2,True,"gulsen","Gülşen"],["en","EN",LINK2,True,"gulsen","Gülşen"]]
        got=parse_rows(rows,[]);self.assertEqual(len(got),4)
        rows.append(rows[0]);self.assertEqual(len(parse_rows(rows,[])),3)
        self.assertEqual(parse_rows([["en","=HYPERLINK()",LINK,True,"kemal","Kemal"]],[]),[])
        self.assertEqual(parse_rows([["en","CV","https://evil.test/file/d/"+FID+"/view",True,"kemal","Kemal"]],[]),[])
    def test_resolution_and_variable_counts(self):
        for n in (10,15):
            raw=pdf(n);self.assertEqual(source_manifest(raw,"application/pdf")["pages"],n)
            self.assertTrue(raster(raw,"application/pdf",n).startswith(b"RIFF"))
    def test_cors(self):
        self.assertEqual(self.client.get("/v1/catalog",headers={"Origin":"https://efem360.github.io"}).headers["access-control-allow-origin"],"https://efem360.github.io")
        self.assertNotIn("access-control-allow-origin",self.client.get("/v1/catalog",headers={"Origin":"https://evil.test"}).headers)
    def test_badge_profile_parser(self):
        gh='<h2>Earned achievements</h2><a href="/efem360?achievement=test-new&amp;tab=achievements"><img alt="Achievement: Test New" src="https://github.githubassets.com/assets/test-new.png"><span class="achievement-tier-label">x3</span></a>'
        self.assertEqual(github_badges(gh)[0]["title"],"Test New · x3")
        gd='<div class="tile badge"><div class="badge-icon-wrapper"><img src="https://www.gstatic.com/googledevelopers/profile/badges/test/badge.svg"></div><h4 class="badge-title">New badge</h4><p class="badge-date">1 Jan 2027</p></div>'
        self.assertEqual(google_badges(gd)[0]["title"],"New badge")
        with self.assertRaises(RuntimeError):google_badges("<html>login</html>")
        with self.assertRaises(RuntimeError):github_badges("<html>login</html>")
if __name__=="__main__":unittest.main()
