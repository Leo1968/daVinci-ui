# Impeccable 独立检测与 daVinci audit 对照

2026-12-28 · 决策为暂缓正式接入。保留独立评估脚本，不改变项目依赖、设计规范、插件或放行逻辑。

## 结果

三个任务七个版本，逐一校验 4 个源文件的 SHA-256。重新执行 C 方案指定提交的 audit，七份报告的字段、发现、坐标和视口与归档相同。Impeccable 的 7 次 HTML 扫描、7 次独立 CSS 扫描、7 次关闭配置的 HTML 对照和 42 次浏览器扫描均退出 0，标准错误为空，JSON 数组为空。未把执行异常计作通过。

| 页面与版本 | audit 错误 / 提醒 | 另行检查的 lint-tokens 历史结果 | Impeccable 静态 / 渲染 | 六次渲染检测耗时 |
|---|---:|---:|---:|---:|
| 订单 A 初版 | 0 / 1 | 0 | 0 / 0 | 6.06 秒 |
| 订单 B 加急及间距修复 | 0 / 0 | 0 | 0 / 0 | 6.04 秒 |
| 订单 C 今日发货 | 0 / 0 | 0 | 0 / 0 | 6.11 秒 |
| 看板 A 修复前 | 0 / 0 | 1 | 0 / 0 | 6.18 秒 |
| 看板 B 修复后 | 0 / 0 | 0 | 0 / 0 | 6.11 秒 |
| 气象站 A 修复前 | 5 / 0 | 0 | 0 / 0 | 15.27 秒 |
| 气象站 B 修复后 | 0 / 0 | 0 | 0 / 0 | 13.10 秒 |

[运行 ID、摘要及各版耗时](summary.json) · [扫描日志和视口](render/log.json) · [源码扫描日志](static/log.json) · [63 条规则目录](rules.json)

静态 HTML 检测调用中位 70 毫秒。渲染扫描共 58.864 秒，单版本六个状态合计中位 6.114 秒。只统计 CLI 调用，不含浏览器启动、导航和等待。audit 含截图、额外断点与报告，且同时处理两个版本，不以此比较速度。两组都未调用模型。若现在每轮串行加入渲染检测，本批没有相应增量收益。

## 告警逐项复核

- [订单 A](audit/orders-a.json) 的 clamp 使用 4vw，1440 宽得到 57.6px，违反固定间距阶，属有效提醒。B 换为规范间距。Impeccable 不能验证该项目专属约束。
- [看板 A](../evidence/dashboard-1/abed8bc6-c865-473b-83d5-8bb961563ac1/review/lint.log) 的 26rem 由 lint-tokens 发现，不能计入 audit 或 Impeccable。修复后的变化只在该层被识别。
- [气象站 A](audit/landing-a.json) 的四条对比度告警包括两行读数及各自单位。SVG 的 .screen 使用 surface，后方的矩形 .ink 使用 on-surface。[审查代码](https://github.com/Leo1968/daVinci-ui/blob/06b041ecaadcbd077c0c809ba1fd9e1588b620d1/skills/frontend-ui-design-system/scripts/lib/inspect.js#L99-L108)只沿祖先链找非 SVG 背景，无法看到同级矩形。对[明色](../evidence/landing-1/bc6ad6d8-04fc-42d8-a5ab-ce96a414c02d/review/index-desktop-light.png)和[暗色](../evidence/landing-1/bc6ad6d8-04fc-42d8-a5ab-ce96a414c02d/review/index-desktop-dark.png)原截图取样，设备屏幕前景与背景基色对比约 18.10∶1、13.76∶1。原报 1.10∶1 与实际背景不符。
- 同一 SVG 另有一条 80×11px 交叠告警。桌面读数的可见笔画分处约 y342–365 与 y375–399，暗色中间有分隔线，未见文字相压。判为包围框误报。[像素复核数据](pixels.json)仅对桌面双主题定量取样，非全设备认证。改为独立 HTML 读数栏可改善手机阅读，但不证明原图存在所报的 5 项硬错误。

## 误报口径与独立阳性对照

业务样本新增已确认问题 0。Impeccable 的误报告警数为 0，总告警数也为 0，故误报占比不可估。若按最终三页计，有告警的页面为 0/3。缺少完整的真阴性及真阳性标注，不能据此推算分类误报率、召回率或证明页面无缺陷。

以 audit 报告合并后的条目为分母，按上述人工复核将 5 条记为疑似误报，含提醒为 5/6，只计硬错误为 5/5。全部来自同一 SVG 的两类检测机制，按原因合并后仅有三个判断点。这个比例不能外推为产品总体误报率。

用本机原有 Skill 的 broken.html 作独立阳性对照，配用本项目 Carbon CSS。它与业务样本分开统计。首次准备时缺少 design 子目录的试跑已作废。补齐样式后静态扫描发现 3 条，默认桌面浏览器扫描发现 6 条，全部能在 audit 的六态报告中找到相应问题。对照包含人为构造缺陷，不用于估计上线精度。

| Impeccable 渲染规则 | daVinci 对应问题 |
|---|---|
| text-overflow | clip，固定宽度文字被截 |
| cramped-padding | tight，文字贴左边 |
| low-contrast | contrast，浅灰文字 |
| tight-leading | measure，长段落行高 1.29 |
| text-occlusion | overlap，两段文字互相覆盖 |
| skipped-heading | hierarchy，从 h1 跳到 h3 |

[静态对照](static/positive.json) · [渲染对照](render/positive.json) · [audit 对照](audit/control.json)

## 建议

保留 daVinci audit、lint 和业务断言。优先增加 SVG 文字回归样本，背景不可确定时要求人工复核，避免无条件硬拦截。保留普通文本低对比度和真实相压负例，禁止全局跳过 SVG。

本轮只有三个 Carbon 页面，版本彼此相关。还没有验证其他视觉语言、模板化营销页、动态状态及模型驱动的 critique。若继续评估，先用 20 个未参与开发的多风格页面，在模型修复前盲标问题，再让两套工具独立检查。建议至少 3 页出现独有且可修复的问题、累计 20 条可复核新增告警且误报占比不超过 20% 时才考虑建议面板，仍不作为自动拒绝条件。此为建议的试验标准。

## 复核方法

在此目录执行 python3 verify.py 比较现有日志和归档。node pixels.cjs 读取原始截图，不更改图像。项目使用 Playwright 1.66.1、Chromium 161.0.8219.4、Node 26.11.1。检测器为 npm impeccable 4.13.21 的 macOS arm64 引擎 0.1.56，独立临时目录安装，未执行安装脚本。文件指纹见 [binary.sha256](binary.sha256)。[检测器实现](https://github.com/pbakaus/impeccable/blob/6e7765487e0753ba4ac7fd9cd8af6b6086e7d78a/crates/detect/src/lib.rs)区分源文件与浏览器路径，63 为目录条数，不能假设每个页面均执行全部规则。

重新采集请复制整套样本到独立工作区，以免覆盖本次证据。将 T 指向独立临时目录，按 package-lock.json 安装固定版本。T/ds 下按 [daVinci 对应版本](https://github.com/Leo1968/daVinci-ui/tree/06b041ecaadcbd077c0c809ba1fd9e1588b620d1/skills/frontend-ui-design-system/scripts)准备 audit.mjs 和 lib 中的三个脚本。T/control 放本机故障夹具与 design/base.css、design/tokens.css。运行 node bench.mjs static，再运行 node bench.mjs render。前者独立扫 HTML、样式与禁用配置对照，后者使用离线浏览器单标签和本机 CDP，在 1440×900、834×1112、390×844 的明暗主题下逐次检查初始状态，并记录真实背景色。静态对照另在 T/control 下执行 impeccable detect --json broken.html。python3 repeat.py 重跑 audit。测试脚本只在评估工作区使用，不属于正式流水线。
