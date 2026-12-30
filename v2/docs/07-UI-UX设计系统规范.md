# 07　UI/UX 设计系统规范｜V2.0 正式修订版

首发区分生成页面和宿主工作台。生成页面使用 daVinci 规范。宿主沿用 OpenDesign 原生设计体系，新入口与宿主保持一致，不要求整体改为 Carbon。

## 1. 生成页面的设计原则

以下原则来自项目 DESIGN.md。宿主新增功能沿用原生组件和交互约定。

1. **内容先于模板。** 布局从真实内容推导（最长的标题、空数据、报错状态），禁止「一排同样大小的指标卡 + 每张卡带图标 + 渐变发光」这类模板痕迹。
2. **层次靠结构不靠装饰。** 优先用层色（background / surface / surface-alt）、1px 描边、对齐和留白建立层次；阴影只给浮层。
3. **色相克制。** 品牌主色只给动作（主按钮、链接、选中、焦点），不拿大块背景做装饰；状态色必须配图标形状与文字，任何状态不能只靠颜色区分。
4. **密度服务效率。** 信息型界面（表格、面板、日志）允许高密度；营销型界面允许大留白。按页面任务选密度，不全局一刀切。
5. **状态完备。** 每个控件必须有 hover / focus / pressed / disabled 四态；每个数据区必须有 loading / empty / error 三态。
6. **响应式是布局属性，不是补丁。** 断点只用 `DESIGN.md` 定义的档位，优先自适应网格与容器查询，不额外造断点。
7. **可访问性是门槛不是加分项。** 对比度、焦点样式、命中区（触屏 ≥44px）、标题层级，先由 `audit.mjs` 检查，再补充键盘路径与手工复核，错误必须清零。

---

## 2. A 层：生成引擎规范

### 2.1 多体系架构：一套 Schema，四套 Profile

Davinci 生成产物时不发明新体系，而是从四个官方体系里按项目特征选一个，映射到统一的 `DESIGN.md` Schema：

| 体系 Profile | 适用场景 | 特征 | 来源 |
|---|---|---|---|
| **Apple HIG** | 消费级产品、内容浏览、Landing Page | 大留白、大字号、模糊材质、克制动效 | Apple Human Interface Guidelines |
| **Material Design 3** | Android 生态、Google 风格产品、动态取色需求 | 色彩系统（tonal palette）、圆角梯度、状态层 | m3.material.io |
| **Fluent 2** | 企业后台、Windows 生态、Office 类工具 | 密度高、控件完备、浅层 acrylic | fluent2.microsoft.design |
| **IBM Carbon** | 数据密集型工具、管理后台、专业操作界面 | 直角、密集表格、productive motion、层色分区 | carbondesignsystem.com |

**选择规则**（实现在 Skill 的 `references/choose-system.md`，由 Design Director Agent 执行）：看产品任务、用户、平台与现有技术栈，四选一并在 `DESIGN.md` Overview 里写明理由。用户点名风格（如「Apple 官网视觉体验」）时，优先用户指定。

### 2.2 DESIGN.md Schema（V2.0 契约）

`DESIGN.md` = YAML frontmatter（token 数值）+ Markdown 正文（使用规则）。frontmatter 结构如下，这是生成引擎与组件库、审计脚本之间的**正式契约**，Schema 变更必须走版本化：

```yaml
---
version: alpha            # Schema 版本号，V2.0 升级为带生成器版本的字段
name: "<产品名>"
description: "<一句话产品定位>"
lang: zh                  # 决定正文与脚本文案语言
system: carbon            # 新增字段：显式声明所选体系 profile（hig | md3 | fluent2 | carbon）
colors:
  light:                  # 语义色 token，浅色主题（必需）
    background / surface / surface-alt / surface-hover / surface-selected
    outline / outline-strong
    on-surface / on-surface-muted / on-surface-subtle
    primary / primary-hover / on-primary / link
    primary-container / on-primary-container
    success|warning|error|info 各自的 *-container 与 on-*-container
    focus
  dark:                   # 语义色 token，深色主题（必需，与 light 同名同结构）
typography:               # 文字角色，每个角色 = fontFamily/fontSize/fontWeight/lineHeight(/letterSpacing)
  display / headline / title / subtitle / body / label / reading / caption / code
rounded:
  none|xs|sm|md|lg|xl|full          # 圆角阶
  control|field|card|overlay|chip    # 组件别名，引用阶
spacing:
  2|4|8|12|16|24|32|40|48|64|80|96|160   # 间距阶（8px 基准 2x 栅格）
  inset|stack|section|inline           # 语义别名
  sm|md|lg|xl|xxl: { from, margin, gutter, columns }   # 断点栅格
motion:
  state-change|surface-enter|surface-exit: { duration, timingFunction }
components:               # 组件尺寸契约
  button-primary: { backgroundColor, textColor, typography, rounded, height, padding }
  chip-success|chip-warning|chip-error
  control-sm|control-md|control-lg: { height }
  row-sm|row-md|row-lg: { height }
  header: { height }
  nav-side: { width }
  nav-rail: { width }
  icon: { size }
  touch-target: { size }
elevation:
  light: { 0|1|2|3: value }
  dark:  { 0|1|2|3: value }
---
```

**Schema 演进方向（V2.0）**：
- `system` 字段显式化（当前版本由 Overview 正文隐含表达）；
- 新增 `data-viz` 色组（图表需要 5–8 个可区分的分类色，现有 Schema 缺失，四个官方体系都有对应 token 可映射）;
- 新增 `components.banner / components.card-media`（Visual Agent 产出的配图在卡片/横幅中的尺寸契约）；
- 官方值标来源，推导值必须注释「推导」，延续现有惯例（如 `warning-container` 标注推导）。

### 2.3 Token 流水线（生成引擎的机械闭环）

```
DESIGN.md（唯一数值源）
   │  node <skill>/scripts/build-tokens.mjs
   ▼
design/tokens.css  ── 生成产物，禁止手改（--ds-* CSS 变量 + 明暗主题 + 断点栅格）
   │
   ├── design/base.css   组件层：reset、文字角色类、布局类、控件类（.ds-*）
   └── 页面样式           只允许 var(--ds-*)，一个裸数值都不许出现
   │  node <skill>/scripts/lint-tokens.mjs src/     ← 机械检查「源码绕过 token」
   ▼
npm run audit -- index.html 三视口 × 双主题截图审查 → design/review/{截图, report.json, report.md, style-review.json}
```

现有 `base.css` 组件层提供的类（V2.0 作为「最小组件契约」保留并扩入组件库）：

| 类别 | 类 | 说明 |
|---|---|---|
| 文字角色 | `.ds-display .ds-headline .ds-title .ds-subtitle .ds-body .ds-label .ds-reading .ds-caption .ds-code` | 一一对应 typography token |
| 辅助 | `.ds-muted .ds-num .ds-sr` | 次要文字色、等宽数字、屏幕阅读器 |
| 布局 | `.ds-page .ds-grid .ds-stack .ds-row` | 页边距、响应式栅格、纵向堆叠、横向排布 |
| 表面 | `.ds-surface` | 卡片容器（圆角/阴影走 token） |
| 控件 | `.ds-btn`（`--primary --secondary --icon`）`.ds-field`（`--select --date`）`.ds-chip`（`--success --warning --error --info`） | 全部四态完备 |
| 触屏适配 | `@media (pointer: coarse)` 伪元素扩大命中区 | 44px 触达标准 |

**组件库策略**：项目若使用所选体系的官方组件库（Carbon React、Fluent UI、Material Web），必须用官方组件并剔除 `base.css` 的 Controls 段——不重复造组件，这是复用开源底座原则在设计层的落实。


### 2.4　验证要求

DESIGN.md 是生成页面数值的唯一来源，禁止其他 Skill 自动覆盖。结构导入成功不代表语义正确。适配器显式对应颜色、排版与状态。未映射项只读标注，禁止回写默认值。主色与其前景、表面与正文成对验证。

| 项目 | 实测及要求 |
|---|---|
| 规范与样式 | 重新生成 CSS 比较字节，扫描硬编码。当前 lint 未覆盖全部容器查询和动态表达式，须补人工检查 |
| 渲染 | 1440×900、834×1112、390×844，各明暗一次。记录字体、浏览器、脚本版本。额外断点扫描只覆盖部分规则 |
| 交互 | 每个动作规定起点、输入、预期结果和不得改变的状态。空数据、超长文字、异常反馈需专项覆盖 |
| 人工审查 | 检查三档拼图的顺序、对齐、操作可达性与内容一致性。SVG 文字和背景可能误判，保留原报告，优先用清晰可访问的独立读数 |
| 放行 | 必要任务执行完成、零错误、提醒有处置记录、压缩包可重演。字体替代单独披露 |

### 2.5　风格建议

六条自研规则只提出问题线索，不强制统一审美。用户指定的字体、品牌表达、平台语言和数据编码均需结合场景判断。首轮整页验证使用 Carbon，其余体系仍需验收。

| 规则 | 触发线索 | 评审应问 |
|---|---|---|
| gradient-text | 文字填充渐变 | 是否承载品牌识别？最浅和最暗区域均可读吗？ |
| side-tab | 多个圆角条目重复同色粗侧边 | 是否传递真实状态，能否用文字或留白替代？ |
| nested-cards | 同内容被重复圆角边框包裹 | 去掉一层是否损失分组或操作语义？ |
| hero-eyebrow-chip | 大标题前出现全大写胶囊 | 是否告诉读者真实版本、受众或状态？ |
| marketing-buzzword | 同段多种英文营销套话 | 能否换成可验证的用途和收益？当前不覆盖中文语义 |
| repeating-stripes-gradient | 文字区铺重复条纹 | 是否有数据意义，是否影响阅读？ |

图标堆叠、圆角卡粗顶边、重复编号、重复眉题、装饰网格留给看图复核。诗集的斜体衬线可体现出版风格，不纳入机械禁用。按[评审表](../davinci-engine/REVIEW.md)先独立给出 H8 和依据，再核对规则。不得按建议数量折算分数。

### 2.6　SVG 专项

沿绘制顺序逆查字形背后的几何元素，按实际填充、透明度和屏幕变换确定对比度。重叠依据字形墨迹边界，不把父级文本布局框与其子单元算作两行。多色背景、渐变及滤镜等复杂情形保留人工检查。细纹可能落在采样之间，关键读数应在六态局部放大复核。


## 3　工作台与治理

沿用项目、对话和预览结构。用户可比较两种方向，检查面板列出版本、已检查项、未覆盖项、证据和费用。下载按钮明确标注是草稿还是已验收版本。更改后立即撤销当前通过标签，历史包保留版本号。新增入口需键盘可达，错误说明包含下一步。宿主界面改造及渲染待实施。

[原规范及设计资产说明](V2.0原稿/07-UI-UX设计系统规范.md) · [试点实测](../validation-c/README.md)
