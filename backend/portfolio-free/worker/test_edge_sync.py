"""Synthetic-only synchronization tests with no actual credentials/network."""
import unittest,sys,types,base64,time
# Use the existing worker's API interface without importing live rendering deps.
sys.modules['worker']=types.SimpleNamespace(API=object)
sys.modules['httpx']=types.SimpleNamespace(Client=object) # pure synthetic test; no network transport
from edge_sync import sync,ACTIVE,key,publication_digest
class Source:
    def __init__(self,rows): self.rows=rows;self.calls=[];self.change=False
    def call(self,op,**kw):
        self.calls.append((op,kw))
        if op=='edgeCatalog':return {'records':self.rows if not(self.change and len([1 for x,_ in self.calls if x=='edgeCatalog'])>1) else []}
        return {'mime':'image/webp','data':base64.b64encode(b'RIFF1234WEBPsynthetic').decode()}
class Edge:
    def __init__(self):self.data={};self.writes=0
    def read(self,k):return self.data.get(k)
    def put(self,k,v,ttl=None):self.writes+=1;self.data[k]=v
def row(i,pages=1):
    return {'id':f'{i:032x}','revision':'a'*32,'kind':'document','title':'Fixture','description':'','manifest':{'pages':pages,'width':1000,'height':1400}}
class Test(unittest.TestCase):
    def test_sync_updates_once_then_reuses(self):
        src=Source([row(1,7),row(2)]);edge=Edge();self.assertEqual(sync(src,edge),2)
        self.assertEqual(sum(x=='edgePage' for x,_ in src.calls),8)
        self.assertTrue(edge.data[ACTIVE]['records'][0]['bundled'])
        src.calls.clear();edge.writes=0;self.assertEqual(sync(src,edge),2);self.assertEqual(edge.writes,1);self.assertFalse(any(x=='edgePage' for x,_ in src.calls))
    def test_snapshot_expires_after_exactly_one_hour(self):
        s=Source([row(1)]);e=Edge();sync(s,e);a=e.data[ACTIVE]
        self.assertEqual(a['expiresAt']-a['createdAt'],60*60*1000)
        self.assertEqual(a['sourceDigest'],publication_digest(s.rows))
    def test_source_removal_and_stale_guard(self):
        s=Source([row(1)]);e=Edge();sync(s,e);s.rows=[];e.writes=0;sync(s,e);self.assertEqual(e.data[ACTIVE]['records'],[])
        s=Source([row(2)]);s.change=True;e=Edge()
        with self.assertRaises(RuntimeError):sync(s,e)
        self.assertNotIn(ACTIVE,e.data)
    def test_large_fallback(self):
        s=Source([row(1,201)]);e=Edge();sync(s,e);self.assertFalse(e.data[ACTIVE]['records'][0]['available'])
if __name__=='__main__':unittest.main()
