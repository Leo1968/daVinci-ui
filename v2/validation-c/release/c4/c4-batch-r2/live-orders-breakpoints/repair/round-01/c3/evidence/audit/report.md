# 视觉检查报告

错误 10，提醒 0；1 个页面 × 3 个视口 × 2 个主题

> 本机没有安装 IBM Plex Sans，截图用的是后备字体，字宽可能与线上不同。

## 错误

- [overlap] 与 tr > th.ds-code「OD-1001」 重叠 14×14px — tr > th.amount「订单金额」（phone/light，phone/dark）
- [overlap] 与 tr > th.ds-code「OD-1001」 重叠 14×14px — tr > th.state「发货状态」（phone/light，phone/dark）
- [overlap] 与 tr > th.ds-code「OD-1001」 重叠 12×14px — tr > th「客户」（phone/light，phone/dark）
- [overlap] 与 tr > th.ds-code「OD-1001」 重叠 14×14px — tr > th「商品」（phone/light，phone/dark）
- [overlap] 与 tr > th.ds-code「OD-1001」 重叠 5×14px — tr > th.action「操作」（phone/light，phone/dark）
- [spill] 文字超出所在容器 12px — tr > th「客户」（phone/light，phone/dark）
- [spill] 文字超出所在容器 26px — tr > th「商品」（phone/light，phone/dark）
- [spill] 文字超出所在容器 40px — tr > th.amount「订单金额」（phone/light，phone/dark）
- [spill] 文字超出所在容器 54px — tr > th.state「发货状态」（phone/light，phone/dark）
- [spill] 文字超出所在容器 68px — tr > th.action「操作」（phone/light，phone/dark）

## 提醒

无

## 修法

- overlap: 改用 grid/flex 排版，去掉绝对定位或负边距；图表标签错开或减少。
- spill: 容器改用 min-height 和 padding 撑开；长词加 overflow-wrap:anywhere。

## 设计复核（不影响机械验收）

风格建议 0 项，已检查 6 个状态，未完成 0 个状态。独立审美评审待完成。

先独立查看各尺寸截图，记录页面任务、第一眼注意点、场景匹配和多余信息。给出 H8 简洁度 0–4 分及依据。再展开建议，对照实际用途决定保留或修改。

<details><summary>查看规则证据与建议</summary>


</details>

未完成状态与规则摘要见同目录 style-review.json。没有命中也需看图。
