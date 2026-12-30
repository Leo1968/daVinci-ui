# 视觉检查报告

错误 22，提醒 10；1 个页面 × 3 个视口 × 2 个主题

> 本机没有安装 IBM Plex Sans，截图用的是后备字体，字宽可能与线上不同。

## 错误

- [a11y] 图片缺少 alt — main.page > img（desktop/light，tablet/light，phone/light 等 6 处）
- [a11y] 输入控件没有标签 — main.page > input.ds-field（desktop/light，tablet/light，phone/light 等 6 处）
- [align] 左缘与上一项相差 5.0px — div.list > div「第二行错开」（desktop/light，tablet/light，phone/light 等 6 处）
- [align] 左缘与上一项相差 5.0px — div.list > div「第三行」（desktop/light，tablet/light，phone/light 等 6 处）
- [broken] 图片加载失败 — main.page > img（desktop/light，tablet/light，phone/light 等 6 处）
- [clip] 文字被横向裁掉 118px — main.page > p.clip「这行文字被固定宽高直接裁掉了一大半」（desktop/light，tablet/light，phone/light 等 6 处）
- [contrast] 对比度 1.86:1，需要 4.5:1 — main.page > p.pale「浅灰文字看不清」（desktop/light，tablet/light，phone/light）
- [focus] 键盘聚焦时看不到焦点样式 — a "第一个链接"（desktop/light）
- [hierarchy] h3（40px）比 h1（20px）还大 — main.page > h3「三级标题反而最大」（desktop/light，tablet/light，phone/light 等 6 处）
- [nav-lost] 桌面有 2 个导航入口，这里一个都没有，也没有菜单按钮 — nav（tablet/light，phone/light，tablet/dark 等 4 处）
- [overflow] 超出视口右侧 192px（视口 1440px） — main.page > div.wide（desktop/light，tablet/light，phone/light 等 15 处）
- [overflow] 超出视口右侧 26px（视口 390px） — main.page > div.void「只有一行内容」（phone/light，phone/dark，320px/light）
- [overflow] 超出视口右侧 16px（视口 320px） — main.page > div.tight「贴着容器左边」（320px/light）
- [overlap] 与 main.page > a.noring「第一个链接」 重叠 44×10px — nav.menu > a「首页」（desktop/light，desktop/dark）
- [overlap] 与 main.page > a.noring「第一个链接」 重叠 26×10px — nav.menu > a「订单」（desktop/light，desktop/dark）
- [overlap] 与 div.over > span「第二段文字上面」 重叠 78×8px — div.over > span「第一段文字压在」（desktop/light，tablet/light，phone/light 等 6 处）
- [page-margin] 文字距屏幕左边 3px，页边距应为 32px — main.page > p.edge「贴着屏幕边」（tablet/light，phone/light，tablet/dark 等 4 处）
- [runtime] 控制台报错：Failed to load resource: net::ERR_FILE_NOT_FOUND — 整页（desktop/light，tablet/light，phone/light 等 6 处）
- [spill] 文字超出所在容器 92px — main.page > div.spill「这行不换行的文字跑到容器外面去了」（desktop/light，tablet/light，phone/light 等 6 处）
- [target] 点按区域 70×20px，需要 24×24px — main.page > a.noring「第一个链接」（desktop/light，tablet/light，phone/light 等 6 处）
- [target] 点按区域 18×18px，需要 24×24px — main.page > button.tiny「×」（desktop/light，tablet/light，phone/light 等 6 处）
- [tight] 文字距容器左边只有 0px — div.tight > span「贴着容器左边」（desktop/light，tablet/light，phone/light 等 6 处）

## 提醒

- [hidden-scroll] 要横向滚动才能看到 78px，被藏住的列：状态 — main.page > div.scroll「名称 数量 负责人 状态」（desktop/light，tablet/light，phone/light 等 6 处）
- [hierarchy] 标题从 h1 跳到 h3 — main.page > h3「三级标题反而最大」（desktop/light，tablet/light，phone/light 等 6 处）
- [hierarchy] 同一页有 2 个主按钮，最多 1 个 — main.page > button.ds-btn.ds-btn--primary「提交」（desktop/light，tablet/light，phone/light 等 6 处）
- [measure] 每行约 98 字，中文宜在 45 字内 — main.page > p「这一段是很长的中文说明，用来测试桌面」（desktop/light，tablet/light，desktop/dark 等 4 处）
- [measure] 三行以上的中文行高只有 1.29，用 reading 角色 — main.page > p「这一段是很长的中文说明，用来测试桌面」（tablet/light，phone/light，tablet/dark 等 4 处）
- [radius] 圆角 11px 不在圆角阶内 — main.page > div.gap「间距和圆角都不在阶内」（desktop/light，tablet/light，phone/light 等 6 处）
- [space-scale] paddingTop 13px，paddingRight 13px，paddingBottom 13px 不在间距阶内 — main.page > div.gap「间距和圆角都不在阶内」（desktop/light，tablet/light，phone/light 等 6 处）
- [type-scale] 字号 40px 不在字阶内 — main.page > h3「三级标题反而最大」（desktop/light，tablet/light，phone/light 等 6 处）
- [type-scale] 字号 19px 不在字阶内 — main.page > p.odd「字号不在字阶内」（desktop/light，tablet/light，phone/light 等 6 处）
- [whitespace] 容器底部空着 372px（占高度 89%） — main.page > div.void「只有一行内容」（desktop/light，tablet/light，desktop/dark 等 4 处）

## 修法

- a11y: 补 alt、label 或 aria-label。
- align: 让同组元素共用一个 grid，不用逐个 margin 调位置；同排容器用 align-items:stretch。
- broken: 检查资源路径与网络。
- clip: 去掉固定高度，允许换行；确实要截断时用省略号并在 title 或 aria-label 给出全文。
- contrast: 换成 on-* 文字色；不要在 muted 或透明度上再减淡。
- focus: 不要写 outline:none；用 :focus-visible 保留 2px 焦点环。
- hierarchy: 每页一个 h1，字号随标题级别递减；只留一个主按钮，其余改次要或文字按钮。
- nav-lost: 窄屏加菜单按钮（带 aria-expanded）或底部导航。
- overflow: 给网格子项 min-width:0；宽表格放进 overflow-x:auto 的容器或在窄屏改成列表；固定宽度改成 max-width。
- overlap: 改用 grid/flex 排版，去掉绝对定位或负边距；图表标签错开或减少。
- page-margin: 页面容器用 padding-inline: var(--ds-margin)。
- runtime: 看浏览器控制台里的报错。
- spill: 容器改用 min-height 和 padding 撑开；长词加 overflow-wrap:anywhere。
- target: 触屏下把控件高度提到 touch-target，或用 .ds-btn 的伪元素扩大点按区域。
- tight: 给容器补 --ds-space-inset 内边距。
- hidden-scroll: 窄屏只留关键列，其余并进同一格的第二行或详情；不要让状态、操作这类关键列被藏住。
- measure: 长段落用 .ds-reading（限制行宽，行高已放宽）。
- radius: 换成 --ds-radius-control / card / overlay。
- space-scale: 换成最近的 --ds-space-*。
- type-scale: 用 --ds-text-* 角色，不写自定字号。
- whitespace: 让容器按内容收缩，或把内容分到相邻列；组内间距小于组间间距。

## 设计复核（不影响机械验收）

风格建议 0 项，已检查 6 个状态，未完成 0 个状态。独立审美评审待完成。

先独立查看各尺寸截图，记录页面任务、第一眼注意点、场景匹配和多余信息。给出 H8 简洁度 0–4 分及依据。再展开建议，对照实际用途决定保留或修改。

<details><summary>查看规则证据与建议</summary>


</details>

未完成状态与规则摘要见同目录 style-review.json。没有命中也需看图。
