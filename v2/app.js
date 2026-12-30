/* 订单列表页：搜索、状态页签、时间范围、排序、分页，以及空 / 加载 / 错误三种状态。
   经典脚本，file:// 下直接打开即可。数据来自 data/orders.js 挂在 window.ORDERS 上的合成订单。 */
(function () {
  'use strict';

  var STATUSES = ['待付款', '待发货', '已发货', '已完成', '已取消', '售后中'];
  var TAB_KEYS = ['all'].concat(STATUSES);
  var CHIP = { '待付款': 'ds-chip--warning', '待发货': 'ds-chip--info', '已发货': '', '已完成': '', '已取消': 'chip-cancel', '售后中': 'ds-chip--error' };
  var DAY = 86400000;
  var NOW = new Date();
  var TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate()).getTime();
  var SEARCH_DEBOUNCE = 200; // 搜索防抖毫秒数
  var PAGE_DELAY = 160;      // 翻页时模拟一次请求往返，加载态由此真实出现

  /* ---------- 数据：把「N 分钟前」换算成绝对时间，并预先拼好搜索文本 ---------- */
  var dataError = !Array.isArray(window.ORDERS);
  var ORDERS = dataError ? [] : window.ORDERS.map(function (o) {
    return {
      raw: o,
      time: NOW.getTime() - o.minutesAgo * 60000,
      amount: o.amount,
      // 手机号按完整号码匹配；展示时才脱敏。商品同时匹配标题和规格（颜色、尺码、容量都在规格里）
      haystack: [o.id, o.customer.name, o.customer.phone, o.logistics ? o.logistics.trackingNo : '']
        .concat(o.items.map(function (i) { return i.title + ' ' + i.spec; })).join(' ').toLowerCase()
    };
  });

  var state = { q: '', status: 'all', range: '7d', from: '', to: '', sortKey: 'time', sortDir: 'desc', page: 1, size: 20 };
  var current = null;   // 最近一次计算结果
  var pending = null;   // 翻页的模拟延时
  var loading = false;

  /* ---------- DOM ---------- */
  function $(id) { return document.getElementById(id); }
  var q = $('q'), qClear = $('q-clear'), range = $('range'), customRange = $('custom-range'), from = $('from'), to = $('to');
  var tablist = $('tablist'), tabs = [].slice.call(tablist.querySelectorAll('[role=tab]'));
  var results = $('results'), tableWrap = $('table-wrap'), tbody = $('rows'), stateEl = $('state'), live = $('live');
  var thTime = $('th-time'), thAmount = $('th-amount');
  var pageInfo = $('page-info'), prev = $('prev'), next = $('next'), jump = $('jump'), go = $('go'), size = $('size');

  /* ---------- 小工具 ---------- */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'onclick') node.addEventListener('click', v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    if (children) (Array.isArray(children) ? children : [children]).forEach(function (c) { if (c !== null && c !== undefined) node.append(c); });
    return node;
  }
  function svg(markup) { var t = document.createElement('template'); t.innerHTML = markup; return t.content.firstElementChild; }
  // 省略号容器和文字分两层：裁剪发生在祖先上，文字的真实矩形才不会越过单元格
  function ell(cls, text, title) { return el('span', { class: 'ellipsis ' + cls, title: title }, el('span', { text: text })); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function money(n) { return '¥' + Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function maskPhone(p) { return p.slice(0, 3) + '****' + p.slice(-4); }
  function dayLabel(t) {
    var d = new Date(t), hm = pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (t >= TODAY) return ['今天', hm];
    if (t >= TODAY - DAY) return ['昨天', hm];
    var md = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    return [d.getFullYear() === NOW.getFullYear() ? md : d.getFullYear() + '-' + md, hm];
  }
  function fullTime(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function parseDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN; }
  function toDateInput(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function forcedState() { var m = /#state=(\w+)/.exec(location.hash); return m ? m[1] : null; }

  var ICON_EMPTY = '<svg class="state-icon" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="8" y="6" width="26" height="34" rx="2"/><path d="M13 14h10M13 20h16M13 26h8"/><circle cx="32" cy="30" r="8"/><path d="M38 36l6 6"/></svg>';
  var ICON_ERROR = '<svg class="state-icon" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="18"/><path d="M24 13v15"/><circle cx="24" cy="34.5" r="1" fill="currentColor"/></svg>';

  /* ---------- 计算：时间范围 → 关键词 → 各状态数量 → 页签 → 排序 → 分页 ---------- */
  function bounds() {
    switch (state.range) {
      case 'today': return [TODAY, Infinity];
      case 'yesterday': return [TODAY - DAY, TODAY];
      case '7d': return [TODAY - 6 * DAY, Infinity];
      case '30d': return [TODAY - 29 * DAY, Infinity];
      case 'custom': {
        var a = parseDate(state.from), b = parseDate(state.to);
        if (isNaN(a) || isNaN(b)) return [1, 0]; // 区间不完整时不出任何单，避免误以为筛选没生效
        return [Math.min(a, b), Math.max(a, b) + DAY];
      }
      default: return null;
    }
  }

  function compute() {
    var needle = state.q.trim().toLowerCase();
    var b = bounds();
    var matched = [];
    var counts = { all: 0 };
    STATUSES.forEach(function (s) { counts[s] = 0; });
    ORDERS.forEach(function (o) {
      if (needle && o.haystack.indexOf(needle) < 0) return;
      if (b && !(o.time >= b[0] && o.time < b[1])) return;
      matched.push(o);
      counts.all++;
      counts[o.raw.status]++;
    });
    // 页签数量只跟关键词和时间范围有关，不受当前页签自身影响
    var list = state.status === 'all' ? matched : matched.filter(function (o) { return o.raw.status === state.status; });
    var dir = state.sortDir === 'asc' ? 1 : -1;
    list.sort(function (a, c) { return (a[state.sortKey] - c[state.sortKey]) * dir || (a.raw.id < c.raw.id ? 1 : a.raw.id > c.raw.id ? -1 : 0); });
    var pages = Math.max(1, Math.ceil(list.length / state.size));
    if (state.page > pages) state.page = pages;
    var start = (state.page - 1) * state.size;
    return { total: list.length, counts: counts, pages: pages, rows: list.slice(start, start + state.size), first: list.length ? start + 1 : 0, last: Math.min(start + state.size, list.length) };
  }

  /* ---------- 渲染 ---------- */
  function render() {
    clearTimeout(pending);
    loading = false;
    results.setAttribute('aria-busy', 'false');
    var view = compute();
    current = view;
    renderTabs(view.counts);
    renderSort();
    renderPager(view);
    var forced = forcedState();
    if (dataError || forced === 'error') showState('error', view);
    else if (forced === 'loading') showLoading();
    else if (!view.rows.length) showState('empty', view);
    else showRows(view.rows);
    var msg = '找到 ' + view.total + ' 单';
    if (live.textContent !== msg) live.textContent = msg;
  }

  function renderTabs(counts) {
    tabs.forEach(function (t, i) {
      var key = TAB_KEYS[i], on = state.status === key;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      t.querySelector('.tab-count').textContent = String(counts[key]);
    });
    results.setAttribute('aria-labelledby', 'tab-' + TAB_KEYS.indexOf(state.status));
  }

  function renderSort() {
    [[thTime, 'time'], [thAmount, 'amount']].forEach(function (p) {
      if (state.sortKey === p[1]) p[0].setAttribute('aria-sort', state.sortDir === 'asc' ? 'ascending' : 'descending');
      else p[0].removeAttribute('aria-sort');
    });
  }

  function buildRow(o) {
    var r = o.raw;
    var t = dayLabel(o.time);
    var action = el('button', { type: 'button', class: 'ds-btn row-btn', text: '处理' });
    if (r.status === '已取消') { action.disabled = true; action.title = '已取消的订单无需处理'; }
    return el('tr', { 'data-id': r.id }, [
      el('td', { class: 'col-order' }, [
        ell('cell-main', r.id, r.id),
        el('div', { class: 'cell-sub cell-inline' }, [
          el('span', { class: 'ds-caption ds-muted', text: r.channel }),
          r.urgent ? el('span', { class: 'ds-chip chip-urgent', text: '加急' }) : null
        ]),
        r.note ? ell('cell-sub ds-caption ds-muted', '备注：' + r.note, '备注：' + r.note) : null
      ]),
      el('td', { class: 'col-time', title: fullTime(o.time) }, [el('span', { class: 'ds-muted', text: t[0] + ' ' }), document.createTextNode(t[1])]),
      el('td', { class: 'col-customer' }, [
        ell('cell-main', r.customer.name, r.customer.name),
        el('div', { class: 'cell-sub ds-caption ds-muted ds-num', text: maskPhone(r.customer.phone) })
      ]),
      el('td', { class: 'col-items' }, el('div', { class: 'items' }, r.items.map(function (i) {
        return el('div', { class: 'item' }, [
          ell('item-title', i.title + ' ' + i.spec, i.title + ' ' + i.spec),
          el('span', { class: 'item-qty ds-caption ds-muted ds-num', text: money(i.price) + ' × ' + i.qty })
        ]);
      }))),
      el('td', { class: 'col-amount num' }, [
        el('div', { class: 'cell-main ds-num', text: money(r.amount) }),
        el('div', { class: 'cell-sub ds-caption ds-muted', text: r.payment })
      ]),
      el('td', { class: 'col-status' }, el('span', { class: 'ds-chip ' + CHIP[r.status], text: r.status })),
      el('td', { class: 'col-ship' }, r.logistics ? [
        ell('cell-main', r.logistics.company, r.logistics.company),
        el('div', { class: 'cell-sub ds-caption ds-muted ds-num', text: r.logistics.trackingNo })
      ] : [el('span', { class: 'ds-muted', text: r.status === '待发货' ? '未发货' : '—' })]),
      el('td', { class: 'col-action' }, action)
    ]);
  }

  function showRows(rows) {
    stateEl.hidden = true;
    tableWrap.hidden = false;
    var fragment = document.createDocumentFragment();
    rows.forEach(function (o) { fragment.append(buildRow(o)); });
    tbody.replaceChildren(fragment);
    tableWrap.scrollTop = 0; // 换了一批结果就从第一行看起
  }

  function showLoading() {
    stateEl.hidden = true;
    tableWrap.hidden = false;
    results.setAttribute('aria-busy', 'true');
    var widths = [['w-80', 'w-60', 'w-40', 'w-100'], ['w-60', 'w-80', 'w-40', 'w-60'], ['w-100', 'w-40', 'w-60', 'w-80']];
    var fragment = document.createDocumentFragment();
    for (var i = 0; i < 10; i++) {
      var w = widths[i % 3];
      fragment.append(el('tr', { class: 'skeleton-row', 'aria-hidden': 'true' }, [
        el('td', null, [el('div', { class: 'skeleton ' + w[0] }), el('div', { class: 'cell-sub skeleton w-40' })]),
        el('td', null, el('div', { class: 'skeleton w-60' })),
        el('td', null, [el('div', { class: 'skeleton ' + w[1] }), el('div', { class: 'cell-sub skeleton w-60' })]),
        el('td', null, [el('div', { class: 'skeleton ' + w[2] }), el('div', { class: 'cell-sub skeleton ' + w[3] })]),
        el('td', { class: 'num' }, el('div', { class: 'skeleton w-60 skeleton--end' })),
        el('td', null, el('div', { class: 'skeleton w-40' })),
        el('td', null, [el('div', { class: 'skeleton w-60' }), el('div', { class: 'cell-sub skeleton w-80' })]),
        el('td', null, el('div', { class: 'skeleton w-40' }))
      ]));
    }
    tbody.replaceChildren(fragment);
  }

  function showState(kind, view) {
    tableWrap.hidden = true;
    stateEl.hidden = false;
    stateEl.className = 'state' + (kind === 'error' ? ' state--error' : '');
    var title, text, action, onclick;
    if (kind === 'error') {
      title = '订单加载失败';
      text = dataError ? '订单数据没有加载出来，请确认 data/orders.js 在原位后重试。' : '网络或服务暂时不可用，请稍后重试。';
      action = '重试'; onclick = retry;
    } else if (view.counts.all > 0) {
      title = '「' + state.status + '」状态下没有订单';
      text = '当前条件下共 ' + view.counts.all + ' 单，都在其他状态里。';
      action = '清除筛选'; onclick = clearFilters;
    } else {
      title = '没有找到匹配的订单';
      text = '换个关键词，或放宽时间范围再试。';
      action = '清除筛选'; onclick = clearFilters;
    }
    stateEl.replaceChildren(
      svg(kind === 'error' ? ICON_ERROR : ICON_EMPTY),
      el('h2', { class: 'ds-subtitle', text: title }),
      el('p', { class: 'ds-body ds-muted', text: text }),
      el('button', { type: 'button', class: 'ds-btn ds-btn--primary', text: action, onclick: onclick })
    );
  }

  function renderPager(v) {
    pageInfo.textContent = v.total ? '第 ' + v.first + '–' + v.last + ' 条，共 ' + v.total + ' 单，' + v.pages + ' 页' : '共 0 单';
    prev.disabled = state.page <= 1;
    next.disabled = state.page >= v.pages;
    go.disabled = v.total === 0;
    jump.disabled = v.total === 0;
    if (document.activeElement !== jump) jump.value = String(state.page);
  }

  /* ---------- 交互 ---------- */
  var searchTimer = null;
  function setQuery(value) {
    clearTimeout(searchTimer);
    q.value = value;
    qClear.hidden = !value;
    state.q = value;
    state.page = 1;
    render();
  }
  function queueSearch() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { state.q = q.value; state.page = 1; render(); }, SEARCH_DEBOUNCE);
  }
  // 输入法组字期间不搜索，选字完成（或取消）后再搜
  q.addEventListener('input', function (e) {
    qClear.hidden = !q.value;
    if (e.isComposing) clearTimeout(searchTimer);
    else queueSearch();
  });
  q.addEventListener('compositionend', function () { qClear.hidden = !q.value; queueSearch(); });
  q.addEventListener('keydown', function (e) {
    if (e.isComposing || e.keyCode === 229) return; // 这时的 Esc 和 Enter 属于输入法；Safari 只给 229
    if (e.key === 'Escape') { e.preventDefault(); if (q.value) setQuery(''); else q.blur(); }
    else if (e.key === 'Enter') { e.preventDefault(); setQuery(q.value); }
  });
  qClear.addEventListener('click', function () { setQuery(''); q.focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement;
    if (!a || a === q || a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable) return;
    e.preventDefault();
    q.focus();
    q.select();
  });

  function selectTab(i, focus) {
    state.status = TAB_KEYS[i];
    state.page = 1;
    render();
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) { t.addEventListener('click', function () { selectTab(i, false); }); });
  tablist.addEventListener('keydown', function (e) {
    var i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    var n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    selectTab(n, true);
  });

  function setSort(key) {
    if (state.sortKey === key) state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
    else { state.sortKey = key; state.sortDir = 'desc'; }
    state.page = 1;
    render();
  }
  $('sort-time').addEventListener('click', function () { setSort('time'); });
  $('sort-amount').addEventListener('click', function () { setSort('amount'); });

  range.addEventListener('change', function () {
    state.range = range.value;
    var custom = state.range === 'custom';
    customRange.hidden = !custom;
    if (custom) {
      if (!from.value) from.value = toDateInput(TODAY - 29 * DAY);
      if (!to.value) to.value = toDateInput(TODAY);
    }
    state.from = from.value;
    state.to = to.value;
    state.page = 1;
    render();
  });
  [from, to].forEach(function (inp) {
    inp.addEventListener('change', function () { state.from = from.value; state.to = to.value; state.page = 1; render(); });
  });

  function goTo(page) {
    state.page = page;
    loading = true;
    showLoading();
    renderPager(compute());
    clearTimeout(pending);
    pending = setTimeout(render, PAGE_DELAY);
  }
  prev.addEventListener('click', function () { if (!loading && state.page > 1) goTo(state.page - 1); });
  next.addEventListener('click', function () { if (!loading && current && state.page < current.pages) goTo(state.page + 1); });
  function jumpTo() {
    if (loading) return;
    var n = parseInt(jump.value, 10);
    if (!n || n < 1 || !current || n > current.pages) { jump.value = String(state.page); return; }
    goTo(n);
  }
  go.addEventListener('click', jumpTo);
  jump.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); jumpTo(); } });
  size.addEventListener('change', function () { state.size = +size.value; goTo(1); });

  function clearFilters() {
    state.q = ''; q.value = ''; qClear.hidden = true;
    state.status = 'all';
    state.range = '7d'; range.value = '7d';
    customRange.hidden = true; from.value = ''; to.value = ''; state.from = ''; state.to = '';
    state.page = 1;
    render();
    q.focus();
  }
  function retry() {
    if (forcedState()) {
      try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) { location.hash = ''; }
    }
    render();
  }
  window.addEventListener('hashchange', render);

  /* ---------- 启动：同步渲染；桌面宽度且用鼠标键盘时，焦点直接落在搜索框 ---------- */
  render();
  if (window.matchMedia('(min-width: 672px)').matches && window.matchMedia('(pointer: fine)').matches) {
    q.focus({ preventScroll: true });
  }
})();
