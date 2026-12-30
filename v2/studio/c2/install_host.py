"""Install C2 into a disposable copy of the pinned OpenDesign host."""
import argparse
from hashlib import sha256
from pathlib import Path

HERE = Path(__file__).resolve().parent
VIEW = 'apps/web/src/components/ProjectView.tsx'
CONFIG = 'apps/web/next.config.ts'
ZH = 'apps/web/src/i18n/locales/zh-CN.ts'
EN = 'apps/web/src/i18n/locales/en.ts'
PINS = {
    VIEW: 'e2189119213deef70f8dd756a52dc3d4a0a41a51e58a816b3314134b385d7065',
    CONFIG: '690c893367c411b4ac57719a5981d9df509b0d585e5e75b6e3345f764792dc54',
    ZH: '254ef2f096178ac287704fa9146abdadb62ac4ba031ce869d38400a0e3077f46',
    EN: '14863d6b5a088c8356b7772169f700fde66323848efb199748b45d5958c1a7f5',
    'pnpm-lock.yaml': '193836d78ab8d0ac14e34b098279597a1e000ec55df058996071693584d5cfcf',
}
WEB_FILES = ('WorkbenchMount.tsx','workbench.tokens.css','workbench.css','workbench.mjs')

def exactly_once(source, before, after):
    if source.count(before) != 1:
        raise ValueError('Pinned integration anchor missing or ambiguous')
    return source.replace(before, after, 1)

def install(host):
    host = host.resolve(strict=True)
    originals = {}
    for relative, fingerprint in PINS.items():
        file = host / relative
        value = file.read_bytes()
        if file != file.resolve() or sha256(value).hexdigest() != fingerprint:
            raise ValueError(f'Pinned source fingerprint mismatch at {relative}')
        originals[relative] = value.decode()
    action_start = '          headerActions={projectCollab.enabled && projectCollab.isOwner && projectCollab.requestContentUpdate ? ('
    action_end = '          ) : null}\n          projectId={project.id}'
    changes = {
        VIEW: "import { WorkbenchMount } from './davinci-workbench/WorkbenchMount';\n" + exactly_once(
            exactly_once(originals[VIEW], action_start, '''          headerActions={
            <>
              {projectCollab.enabled && projectCollab.isOwner && projectCollab.requestContentUpdate ? ('''),
            action_end,
            '''              ) : null}
              {project.id === process.env.NEXT_PUBLIC_DAVINCI_PROJECT && !projectMutationReadOnly ? (
                <WorkbenchMount
                  projectId={project.id}
                  busy={streaming || currentConversationControlStreaming || creationHandoffTurnShown
                    || viewedProjectRunSummary?.status === 'running' || viewedProjectRunSummary?.status === 'queued'}
                />
              ) : null}
            </>
          }
          projectId={project.id}''')
    }
    dest = host / 'apps/web/src/components/davinci-workbench'
    if dest.exists() or dest.is_symlink():
        raise ValueError('C2 overlay target already exists')
    # Keep this route narrower and earlier than the host's generic /api proxy.
    start = originals[CONFIG].index('        async rewrites() {')
    end = originals[CONFIG].index('          return [', start)
    tick = chr(96)
    proxy = tick + 'http://127.0.0.1:' + '$' + '{c2Port}/api/davinci/:path*' + tick
    changes[CONFIG] = (originals[CONFIG][:end]
        + '''          const c2Port = Number(process.env.DAVINCI_BRIDGE_PORT);
          if (process.env.DAVINCI_BRIDGE_PORT && (!Number.isInteger(c2Port) || c2Port < 1 || c2Port > 65535)) {
            throw new Error('DAVINCI_BRIDGE_PORT must be a local TCP port');
          }
          return [
            ...(c2Port ? [{ source: '/api/davinci/:path*', destination: '''
        + proxy + ''' }] : []),
''' + originals[CONFIG][end + len('          return [\n'):])
    for relative, before, after in ((ZH,'下载为 .zip','下载草稿 .zip'),
                                    (EN,'Download as .zip','Download draft .zip')):
        quote = '"' if relative == ZH else "'"
        text = originals[relative]
        for key in ('common.exportZip','fileViewer.exportZip'):
            prefix = f'{quote}{key}{quote}: {quote}'
            text = exactly_once(text, prefix + before + quote, prefix + after + quote)
        changes[relative] = text
    assets = {name:(HERE/'web'/name).read_bytes() for name in WEB_FILES}
    dest.mkdir()
    for name, content in assets.items():
        with (dest / name).open('xb') as file:
            file.write(content)
    for relative, value in changes.items():
        (host / relative).write_bytes(value.encode())
    print('Installed C2 overlay after verifying five pinned OpenDesign files')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('host',type=Path)
    install(parser.parse_args().host)
