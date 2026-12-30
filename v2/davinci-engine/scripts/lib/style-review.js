() => {
  // 设计提示只描述可见特征。位置使用 DOM 路径，避免把业务文本写入报告。
  const out = [];
  const visible = el => el instanceof HTMLElement &&
    el.checkVisibility({opacityProperty:true, visibilityProperty:true}) &&
    el.offsetWidth > 0 && el.offsetHeight > 0;
  const add = (rule, el, evidence, suggestion) => {
    const path = [];
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const pos = Array.prototype.indexOf.call(p.parentElement.children, p) + 1;
      path.unshift(p.localName + ':nth-child(' + pos + ')');
    }
    out.push({rule, element:'页面位置 body' + path.map(s => ' > ' + s).join(''), evidence, suggestion});
  };
  const num = parseFloat;
  const clear = color => /^(transparent|rgba\(.*?, 0\))$/.test(color);
  const border = (s, edge) => clear(s['border'+edge+'Color']) ? 0 : num(s['border'+edge+'Width']);
  const radius = s => Math.min(...['TopLeft','TopRight','BottomLeft','BottomRight'].map(c => num(s['border'+c+'Radius'])));
  const framed = s => radius(s) >= 6 && ['Top','Bottom','Left','Right'].every(k => border(s,k) > 0);
  const groups = new Map();
  function group(el, key) {
    const parent = el.parentElement;
    if (!groups.has(parent)) groups.set(parent, new Map());
    const siblings = groups.get(parent);
    if (!siblings.has(key)) siblings.set(key, []);
    siblings.get(key).push(el);
  }
  for (const el of document.querySelectorAll('body,body *')) {
    if (!visible(el)) continue;
    const s = getComputedStyle(el);
    if (s.backgroundImage.includes('gradient(') && s.backgroundClip.includes('text') &&
        clear(s.webkitTextFillColor) && el.innerText.trim()) {
      add('gradient-text', el, '可见文字用渐变填充，色带可能降低局部可读性。',
        '确认是否有品牌依据，否则换成单色文字并核对最暗和最亮背景。');
    }
    if (s.backgroundImage.includes('repeating-linear-gradient(') && el.offsetWidth >= 160 &&
        el.offsetHeight >= 64 && el.innerText.trim() && !el.closest('[role="progressbar"],progress,meter')) {
      add('repeating-stripes-gradient', el, '重复条纹铺在文字区域，可能掩盖细小字形。',
        '核对条纹是否编码数据或状态。若仅为装饰，将条纹移出阅读区。');
    }
    if (el.matches('h1,[role="heading"][aria-level="1"]') && num(s.fontSize) >= 32) {
      const prev = el.previousElementSibling;
      if (visible(prev) && !prev.matches('a,button,[role="status"],[role="button"]')) {
        const t = getComputedStyle(prev);
        const label = prev.innerText.trim();
        if (label.length <= 40 && /[A-Z]/.test(label) && label === label.toUpperCase() &&
            num(t.fontSize) <= 16 && num(t.letterSpacing) >= 1 && radius(t) >= prev.offsetHeight / 2 &&
            (border(t,'Top') || !clear(t.backgroundColor)) &&
            prev.getBoundingClientRect().bottom <= el.getBoundingClientRect().top + 1) {
          add('hero-eyebrow-chip', prev, '大标题前出现字距较宽的全大写胶囊标签，可能被读成状态或操作。',
            '核对标签是否说明版本、受众或真实状态。空泛口号可直接删除。');
        }
      }
    }
    if (el.matches('p,li,h1,h2,h3,blockquote') && !el.closest('code,pre,blockquote')) {
      const words = el.innerText.toLowerCase().match(/\b(?:streamline|empower|supercharge|world-class|enterprise-grade|game-changing|revolutionize|cutting-edge|next-generation|best-in-class|seamless)\b/g);
      const count = new Set(words).size;
      if (count >= 3) add('marketing-buzzword', el, '同段出现 ' + count + ' 种英语营销套话，具体用途可能被掩盖。',
        '用用户任务、产品事实或可核对的收益替代泛化宣传。');
    }
    if (!el.matches('article,section,li,div,aside') || radius(s) < 6 || el.offsetHeight < 40) continue;
    for (const edge of ['Left','Right']) {
      if (border(s,edge) >= 4 && border(s,edge) >= 2 * Math.max(border(s,'Top'),border(s,'Bottom'),
          border(s,edge === 'Left' ? 'Right' : 'Left'))) group(el,edge+s['border'+edge+'Color']);
    }
    if (framed(s)) {
      const children = [...el.children].filter(visible);
      if (children.length === 1 && children[0].matches('article,section,li,div,aside') &&
          framed(getComputedStyle(children[0])) && children[0].innerText.trim() === el.innerText.trim()) group(el,'nested');
    }
  }
  for (const siblings of groups.values()) for (const [key, nodes] of siblings) {
    if (nodes.length < 2) continue;
    if (key === 'nested') {
      add('nested-cards', nodes[0], nodes.length + ' 个同级条目的内外圆角边框包住相同内容，重复划分层级。',
        '保留一个容器，改用留白或列对齐区分字段。');
    } else {
      add('side-tab', nodes[0], nodes.length + ' 个同级圆角条目重复同色粗侧边，可能被误读为状态。',
        '仅在状态不同且需要强调时保留侧边，普通条目改用间距分隔。');
    }
  }
  return out;
}
