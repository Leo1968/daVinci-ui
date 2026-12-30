"""Run the three fixed briefs against a private, pinned OpenDesign daemon."""
import os,json,time,sys,uuid,urllib.request as http,urllib.error as err,shutil,subprocess,hashlib,re,concurrent.futures
from pathlib import Path as P
v=P(__file__).resolve().parents[1]
base=P(os.environ['T'])
ds=P(os.environ['DS'])
plugin='davinci-carbon-pilot'
origin='http://127.0.0.1:17546'
client=http.build_opener(http.ProxyHandler({}))
def request(route,body=None,stream=False):
    req=http.Request(origin+'/api/'+route,None if body is None else json.dumps(body).encode(),{'Content-Type':'application/json','Origin':origin})
    try:
        with client.open(req,timeout=45) as r:
            raw=r.read().decode()
            return raw if stream else json.loads(raw)
    except err.HTTPError as ex:
        raise RuntimeError((route,ex.code,ex.read().decode()[:350])) from None
def save(p,obj):
    p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def install():
    s=request('plugins/install',{'source':str(v/'plugin')},True)
    if 'event: success' not in s: raise RuntimeError(s[-600:])
    print('Plugin installed:',request('plugins/'+plugin)['id'],flush=True)
briefs={
'orders':'订单工作台，清晰呈现两单（OD-1001 与 OD-1002），每单有客户、商品、金额。#search 是实时搜索输入框，按订单号过滤，清空恢复，无匹配只显示暂无订单。第一单状态 #status 初始精确为待发货，点唯一主按钮 #process 后仅把第一单状态改为已发货。初版不要出现加急或今日发货。',
'landing':'为虚构的风栖便携气象站做产品落地页，重点呈现户外使用场景、风速与温度采集、续航特性，精心设计一幅内联 SVG 气象站插画，使用设计变量。唯一主按钮 #reserve 模拟预约，点后 #feedback 的文字精确变为预约成功。注明演示。',
'dashboard':'制作渠道经营数据看板，直接展示访问量、三个渠道分布的真实比例条形图，模拟数据。默认今日总量 #total 显示128，点击 #week 切换至本周总量896并更新各渠道，点击 #day 切回128。让 #week 始终是蓝色主按钮，选中状态另用文字说明。'}
edits={2:'只给第一单增加可见的加急标记，其他内容和功能必须保留。',3:'保留加急，在第一单新增文字“今日发货”，保持其他内容和全部交互。'}
common='文件写入用 apply_patch，避免 shell heredoc。严格执行插件的 meta 标记要求。直接完成已确认的中文单页，不提问。使用已绑定的 Davinci 插件。先阅读工作目录的 DESIGN.md 和 design 两份 CSS，严格按设计变量实现，保留现有文件，仅写 index.html，内联 JS/CSS，引用 design/tokens.css 与 design/base.css，唯一主按钮 class="ds-btn ds-btn--primary" data-primary。无远程资源、不联网、不要执行 OD 工具或安装。禁止访问项目以外文件。仅生成，检查由独立服务接手。桌面、平板、手机布局自适应，深浅色，避免溢出，视觉精致克制。完成后仅简短回复。'
def design_text(kind):
    md=(v.parent/'DESIGN.md').read_text()
    if kind!='orders':
        label={'landing':'气象站产品预约','dashboard':'经营数据看板'}[kind]
        md=md.split('## 订单列表页的约定')[0].replace('客服订单列表',label).replace('电商客服使用的订单列表页',label)
        md=md[:md.index('## Overview')]+'## Overview\n\n'+briefs[kind]+'\n\n## Colors'+md.split('## Colors',1)[1]
    return md
def create(kind):
    pid='dvc-'+kind+'-'+uuid.uuid4().hex[:8]
    res=request('projects',dict(id=pid,name='C '+kind,pluginId=plugin,skipDiscoveryBrief=True))
    cfg=dict(projectId=pid,conversationId=res['conversationId'],pluginId=plugin,appliedPluginSnapshotId=res['appliedPluginSnapshotId'],agentId='codex')
    root=base/'state/projects'/pid
    (root/'design').mkdir(exist_ok=True,parents=True)
    md=design_text(kind)
    (root/'DESIGN.md').write_text(md)
    shutil.copyfile(ds/'assets/base.css',root/'design/base.css')
    subprocess.run(['node',ds/'scripts/build-tokens.mjs'],cwd=root,check=True,stdout=subprocess.DEVNULL)
    save(base/'work'/(kind+'.json'),cfg)
    return cfg
def execute(kind,rev,fix=None):
    key=kind+'-'+str(rev)
    cfg=create(kind) if rev==1 and not fix else json.loads((base/'work'/(kind+'.json')).read_text())
    root=base/'state/projects'/cfg['projectId']
    text=common+(fix or (briefs[kind] if rev==1 else edits[rev]))
    req=dict(**cfg,message=text,currentPrompt=text,clientRequestId=str(uuid.uuid4()),locale='zh-CN')
    start=time.time()
    r=request('runs',req)
    rid=r['runId']
    print(key,rid,flush=True)
    assert r['pluginId']==plugin and r['appliedPluginSnapshotId']==cfg['appliedPluginSnapshotId']
    rec=dict(**cfg,kind=kind,revision=rev,runId=rid,clientRequestId=req['clientRequestId'],brief=text)
    loc=base/'work'/rid
    loc.mkdir()
    save(loc/'run.json',rec)
    endpoint='runs/'+rid
    if rev>1:
        from reconnect import probe
        probe(rid)
    for _ in range(180):
        st=request(endpoint)
        if st['status'] in ['succeeded','failed','canceled']:break
        time.sleep(2)
    outcome=request(endpoint+'/result-package')
    rec.update(elapsed=round(time.time()-start,1),run=outcome['run'],project=outcome['project'])
    save(loc/'run.json',rec)
    print(key,rec['run'],rec['project'],flush=True)
    if st['status']!='succeeded':raise RuntimeError('run not successful')
    assert outcome['run']['id']==rid and outcome['run']['projectId']==cfg['projectId']
    events=request(endpoint+'/events',stream=True)
    ids=lambda s:[int(n) for n in re.findall(r'^id: *(\d+)',s,re.M)]
    seq=ids(events)
    cursor=seq[len(seq)//2] if seq else 0
    tail=ids(request(endpoint+'/events?after='+str(cursor),stream=True))
    rec.update(count=len(seq),cursor=cursor,replayCount=len(tail),replayOK=bool(tail and tail==[i for i in seq if i>cursor]))
    rec['usage']=st.get('usage')
    for name in ['index.html','DESIGN.md','design/base.css','design/tokens.css']:
        f=root/name
        if not f.is_file() or f.is_symlink() or f.resolve()!=f or f.stat().st_nlink!=1:raise ValueError(name)
        (loc/'source'/name).parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(f,loc/'source'/name)
    rec['files']=[str(f.relative_to(root)) for f in root.rglob('*') if f.is_file()][:40]
    rec['profile']='dv-carbon-277' in (root/'index.html').read_text()
    rec['htmlSha256']=hashlib.sha256((root/'index.html').read_bytes()).hexdigest()
    save(loc/'run.json',rec)
    save(base/'work'/(key+'.json'),rec)
    print(key,'profile',rec['profile'],'replay',rec['replayOK'],flush=True)
if __name__=='__main__':
    if sys.argv[1]=='install':install()
    else:
        kind=sys.argv[1]
        if kind=='batch':
            with concurrent.futures.ThreadPoolExecutor(3) as pool:
                futures=[pool.submit(execute,k,1) for k in briefs]
                for f in futures:f.result()
        else:execute(kind,int(sys.argv[2]),sys.argv[3] if len(sys.argv)>3 else None)
