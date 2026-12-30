const states = {
  passed: '通过', failed: '未通过', pending: '待复核', running: '检查中',
  skipped: '已跳过', not_run: '未执行', unknown: '待核对',
};
const fields = [
  ['positioning', '产品定位'], ['audience', '目标用户'], ['task', '核心任务'],
  ['pageType', '页面类型'], ['style', '参考风格'], ['constraints', '硬约束'],
];
const slug = /^[A-Za-z0-9_-]{1,128}$/;
const base = '/api/davinci';

function validText(value) {
  return typeof value === 'string' && value.trim() && value.length <= 4096;
}

function localURL(value, pathname) {
  if (typeof value !== 'string' || !value.startsWith(base + '/')) return null;
  try {
    const url = new URL(value, window.location.origin);
    return url.origin === window.location.origin && !url.hash && url.pathname === pathname ? url : null;
  } catch {
    return null;
  }
}

function parseResponse(input, projectId) {
  const { brief, directions, evidence, delivery } = input || {};
  if (!brief || !Array.isArray(directions) || !Array.isArray(evidence) ||
      evidence.length > 100 || directions.length < 2 || directions.length > 3 ||
      fields.some(([key]) => !validText(brief[key]))) throw new Error('invalid response');
  const ids = new Set();
  const previews = directions.map((entry) => {
    if (!entry || !validText(entry.id) || !slug.test(entry.id) ||
        !validText(entry.label) || ids.has(entry.id)) throw new Error('invalid direction');
    ids.add(entry.id);
    const url = localURL(entry.url, `${base}/preview/${projectId}/${entry.id}/index.html`);
    if (!url || url.search) throw new Error('invalid preview URL');
    return { id: entry.id, label: entry.label, url: url.pathname };
  });
  let download;
  if (delivery?.status === 'ready') {
    const url = localURL(delivery.url, base + '/download');
    if (url && url.searchParams.getAll('projectId').length === 1 &&
        url.searchParams.get('projectId') === projectId &&
        url.searchParams.getAll('version').length === 1 &&
        /^[1-9]\d{0,15}$/.test(url.searchParams.get('version')) &&
        Array.from(url.searchParams.keys()).length === 2) download = url.pathname + url.search;
  }
  return { brief, previews, evidence, download };
}

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function control(label, variant = '') {
  const el = node('button', ('dvc-button ' + variant).trim(), label);
  el.type = 'button';
  return el;
}

/**
 * Render the same workbench in OpenDesign and the browser test fixture.
 * @param {HTMLElement} root
 * @param {string} projectId
 * @param {{ busy?: boolean }} options
 */
export function mountWorkbench(root, projectId, { busy = false } = {}) {
  const panel = node('section', 'dvc-panel');
  const content = node('div', 'dvc-content');
  const toolbar = node('div', 'dvc-toolbar');
  const refresh = control('刷新状态');
  const notice = node('p', 'dvc-notice');
  notice.setAttribute('role', 'status');
  toolbar.append(refresh, notice);
  panel.append(toolbar, content);
  root.replaceChildren(panel);

  let controller;
  let active = true;
  let activeId;

  function show(data) {
    const layout = node('div', 'dvc-layout');
    const space = node('section', 'dvc-direction');
    const directions = node('div', 'dvc-picker');
    directions.setAttribute('role', 'group');
    directions.setAttribute('aria-label', '设计方向');
    const view = node('iframe', 'dvc-preview');
    view.setAttribute('sandbox', '');
    view.tabIndex = -1;
    view.referrerPolicy = 'no-referrer';
    const buttons = data.previews.map((direction) => {
      const button = control(direction.label);
      button.addEventListener('click', () => selectDirection(direction.id));
      directions.append(button);
      return button;
    });
    function selectDirection(id) {
      const index = data.previews.findIndex((direction) => direction.id === id);
      if (index < 0) return;
      activeId = id;
      const direction = data.previews[index];
      view.title = '方向预览：' + direction.label;
      if (view.getAttribute('src') !== direction.url) view.src = direction.url;
      buttons.forEach((button, key) => button.setAttribute('aria-pressed', String(key === index)));
    }
    selectDirection(data.previews.some((direction) => direction.id === activeId) ?
      activeId : data.previews[0].id);
    space.append(node('h2', 'dvc-title', '设计方向'), directions, view);

    const aside = node('div', 'dvc-aside');
    const delivery = renderDelivery(data, busy);
    const brief = node('section', 'dvc-brief');
    brief.append(node('h2', 'dvc-title', '设计简报'));
    const definitions = node('dl', 'dvc-fields');
    for (const [key, name] of fields) {
      const group = node('div', 'dvc-field');
      group.append(node('dt', 'dvc-field-name', name), node('dd', 'dvc-field-value', data.brief[key]));
      definitions.append(group);
    }
    brief.append(definitions);
    aside.append(delivery, brief);
    layout.append(space, aside);
    content.replaceChildren(layout);
  }

  async function load() {
    controller?.abort();
    const request = new AbortController();
    controller = request;
    content.replaceChildren();
    panel.dataset.state = 'loading';
    refresh.disabled = true;
    notice.textContent = '正在读取验收资料…';
    try {
      if (typeof projectId !== 'string' || !slug.test(projectId)) throw new Error('invalid project');
      const response = await fetch(base + '/workbench?' + new URLSearchParams({ projectId }), {
        signal: request.signal, credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      });
      if (!active || request.signal.aborted) return;
      if (response.status === 404) {
        panel.dataset.state = 'empty';
        notice.textContent = '该项目暂无工作台资料。生成简报后，可在这里查看方向和验收进度。';
        return;
      }
      if (!response.ok) throw new Error('workbench unavailable');
      const data = parseResponse(await response.json(), projectId);
      if (!active || request.signal.aborted) return;
      show(data);
      panel.dataset.state = 'loaded';
      notice.textContent = '';
    } catch {
      if (!active || request.signal.aborted) return;
      panel.dataset.state = 'error';
      notice.textContent = '暂时无法读取项目资料。请确认本地服务已启动，然后刷新。';
    } finally {
      if (active && !request.signal.aborted) refresh.disabled = false;
    }
  }

  refresh.addEventListener('click', load);
  void load();
  return () => {
    active = false;
    controller?.abort();
    refresh.removeEventListener('click', load);
    root.replaceChildren();
  };
}

function renderDelivery(data, busy) {
  const delivery = node('section', 'dvc-delivery');
  delivery.append(node('h2', 'dvc-title', '验收与交付'));
  if (data.evidence.length) {
    const items = node('ul', 'dvc-evidence');
    for (const entry of data.evidence) {
      if (!entry || !validText(entry.label)) continue;
      const state = Object.hasOwn(states, entry.status) ? entry.status : 'unknown';
      const item = node('li', 'dvc-check');
      item.dataset.checkState = state;
      item.append(node('span', 'dvc-check-name', entry.label),
        node('span', 'dvc-check-state', states[state]));
      items.append(item);
    }
    delivery.append(items);
  } else {
    delivery.append(node('p', 'dvc-muted', '还没有验收证据。刷新可查看检查进度。'));
  }
  if (data.download && !busy) {
    const link = node('a', 'dvc-button dvc-primary', '下载正式包');
    link.href = data.download;
    link.download = '';
    delivery.append(link);
  } else {
    const disabled = control('下载正式包', 'dvc-primary');
    disabled.disabled = true;
    delivery.append(disabled, node('p', 'dvc-muted', busy ?
      '项目正在运行。完成检查和版本核对后可下载。' : '通过验收并签发后可下载。'));
  }
  return delivery;
}
