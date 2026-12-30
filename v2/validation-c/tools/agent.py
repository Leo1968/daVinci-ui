#!/usr/bin/env python3
"""Limit the experiment to the verified Codex executable, a local project and no shell network."""
import os,sys,pathlib,json,hashlib,subprocess
p=pathlib.Path
base=p(__file__).resolve().parent.parent
cfg=json.loads((base/'settings.json').read_text())
args=sys.argv[1:]
if args and args[0]=='exec':
    cwd=p.cwd().resolve()
    if cwd.parent!=base/'state/projects' or not cwd.name.startswith('dvc-'):
        sys.exit('unexpected workspace')
    if 'danger-full-access' in str(args): sys.exit('unsupported permissions')
    safe=['exec']
    if 'resume' in args: safe+=['resume']
    safe+=['--ignore-user-config','--json','--skip-git-repo-check','-c','sandbox_mode="workspace-write"','-c','sandbox_workspace_write.network_access=false','-c','sandbox_workspace_write.exclude_slash_tmp=true','-c','sandbox_workspace_write.exclude_tmpdir_env_var=true','-c','model_reasoning_effort="medium"','--disable','plugins']
    if 'resume' in args:
        import uuid
        ids=[s for s in args if len(s)==36 and s.count('-')==4]
        if len(ids)!=1:sys.exit('missing resume id')
        safe.append(str(uuid.UUID(ids[0])))
    args=safe
elif args not in (['--version'],['login','status'],['debug','models']):
    sys.exit("unsupported invocation")
env={k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','TMPDIR','HTTPS_PROXY','HTTP_PROXY','ALL_PROXY','NO_PROXY','https_proxy','http_proxy','all_proxy','no_proxy')}
env['CODEX_HOME']=cfg['codex_home']
if args[0]=='exec':
    temp=cwd/'.agent-tmp'
    temp.mkdir(exist_ok=True,mode=0o700)
    if temp.is_symlink():sys.exit('bad tempdir')
    env['TMPDIR']=str(temp)+'/'
    data=sys.stdin.buffer.read()
    receipt={'pluginBody':b'dv-carbon-277' in data,'promptDigest':hashlib.sha256(data).hexdigest(),'size':len(data),'projectId':cwd.name,'resume':'resume' in args,'shellNetwork':False}
    with (base/'agent-receipts.jsonl').open('a') as log:print(json.dumps(receipt),file=log)
    sys.exit(subprocess.run([cfg['codex'],*args],input=data,env=env).returncode)
os.execve(cfg['codex'], [cfg['codex'],*args],env)
