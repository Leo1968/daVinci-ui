import os,sys,shutil,json,pathlib
p=pathlib.Path
base=p(os.environ['T']).resolve()
for d in ['bin','home','state','work']: (base/d).mkdir(exist_ok=True,mode=0o700)
os.chmod(base,0o700)
(base/'settings.json').write_text(json.dumps({'codex':shutil.which('codex'),'codex_home':str(p.home()/'.codex')}))
wrapper=base/'bin/codex'
shutil.copyfile(p(__file__).with_name('agent.py'),wrapper)
wrapper.chmod(0o700)
env={k:v for k,v in os.environ.items() if k in ('LANG','TMPDIR','HTTPS_PROXY','HTTP_PROXY','ALL_PROXY','https_proxy','http_proxy','all_proxy')}
env.update(PATH=f"{base}/bin:{p(shutil.which('node')).parent}:{p(sys.executable).parent}:/usr/bin:/bin:/usr/sbin:/sbin",HOME=str(base/'home'),OD_DATA_DIR=str(base/'state'),OD_CODEX_TRANSPORT='exec-json',OD_CODEX_DISABLE_PLUGINS='1',CODEX_BIN=str(wrapper),NO_PROXY='localhost,127.0.0.1',OD_PORT='17546',OD_BIND_HOST='127.0.0.1')
os.chdir(base/'upstream')
os.execve(shutil.which('node'),['node','apps/daemon/dist/cli.js','--no-open','--port','17546','--host','127.0.0.1'],env)
