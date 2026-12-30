'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { mountWorkbench } from './workbench.mjs';
import './workbench.tokens.css';
import './workbench.css';

export function WorkbenchMount({ projectId, busy }: { projectId: string; busy: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!visible || !workspace.current) return;
    return mountWorkbench(workspace.current, projectId, { busy });
  }, [visible, projectId, busy]);

  return (
    <div className="dvc-host">
      <button
        ref={trigger}
        type="button"
        className="dvc-button"
        onClick={() => {
          dialog.current?.showModal();
          setVisible(true);
        }}
      >
        方向与验收
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onKeyDown={(event) => {
          if (event.key !== 'Tab' || !dialog.current) return;
          const items = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]'));
          const first = items[0];
          const last = items.at(-1);
          if (!first || !last) return;
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
        onClose={() => {
          setVisible(false);
          trigger.current?.focus();
        }}
      >
        <div className="dvc-dialog-heading">
          <h1 id={titleId} className="dvc-heading">方向与验收</h1>
          <button type="button" className="dvc-button" onClick={() => dialog.current?.close()}>关闭</button>
        </div>
        <div ref={workspace} />
      </dialog>
    </div>
  );
}
