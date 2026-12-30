# 视觉检查报告

错误 0，提醒 5；1 个页面 × 3 个视口 × 2 个主题

> 本机没有安装 IBM Plex Sans，截图用的是后备字体，字宽可能与线上不同。

## 错误

无

## 提醒

- [hidden-scroll] 要横向滚动才能看到 432px，被藏住的列：订单金额、物流 — div#results > div#table-wrap「订单列表，可按下单时间和订单金额排序」（tablet/light，tablet/dark）
- [hidden-scroll] 要横向滚动才能看到 315px — div.card > div.tabs-scroll「全部 209 待付款 32 待发货 」（phone/light，phone/dark）
- [hidden-scroll] 要横向滚动才能看到 844px，被藏住的列：客户、商品、订单金额、物流、操作 — div#results > div#table-wrap「订单列表，可按下单时间和订单金额排序」（phone/light，phone/dark）
- [table-align] 首行文字比同行其他列低 11px — td.col-action > button.ds-btn.row-btn「处理」（desktop/light，tablet/light，phone/light 等 6 处）
- [table-align] 这一列的金额或数值没有右对齐，不便比较大小 — td.col-amount.num > div.cell-main.ds-num「¥2,756.00」（desktop/light，tablet/light，phone/light 等 6 处）

## 修法

- hidden-scroll: 窄屏只留关键列，其余并进同一格的第二行或详情；不要让状态、操作这类关键列被藏住。
- table-align: 金额列连同表头一起右对齐；行内容顶对齐时，按钮和标签的首行要与旁边文字齐平。

## 设计复核（不影响机械验收）

风格建议 0 项，已检查 6 个状态，未完成 0 个状态。独立审美评审待完成。

先独立查看各尺寸截图，记录页面任务、第一眼注意点、场景匹配和多余信息。给出 H8 简洁度 0–4 分及依据。再展开建议，对照实际用途决定保留或修改。

<details><summary>查看规则证据与建议</summary>


</details>

未完成状态与规则摘要见同目录 style-review.json。没有命中也需看图。
