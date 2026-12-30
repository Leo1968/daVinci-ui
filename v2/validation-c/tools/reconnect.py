"""Drop a live subscription and reconnect, never POST an additional user message."""
import time,sys,json,concurrent.futures
from run import client,origin,request,save,base,v
def ids(rid,cursor,limit=0):
    got=[]
    with client.open(origin+'/api/runs/'+rid+'/events?after='+str(cursor),timeout=240) as res:
        for raw in res:
            if raw.startswith(b'id:'):
                got.append(int(raw[3:].strip()))
                if len(got)==limit:break
    return got
def probe(rid):
    route='runs/'+rid
    st=request(route)
    first=ids(rid,0,3)
    time.sleep(0.5)
    resume=request(route)
    rest=ids(rid,first[-1])
    final=request(route)
    entire=ids(rid,0)
    out=dict(run=rid,start=st['status'],reconnect=resume['status'],end=final['status'],cursor=first[-1],events=len(entire),contiguous=(first+rest==entire==list(range(1,len(entire)+1))),same=st['id']==resume['id']==final['id']==rid)
    save(v/'evidence'/('reconnect-'+rid+'.json'),out)
    print(out,flush=True)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(3) as pool:list(pool.map(probe,sys.argv[1:]))
