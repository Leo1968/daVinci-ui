# 视觉检查报告

错误 5，提醒 0；1 个页面 × 3 个视口 × 2 个主题

> 本机没有安装 IBM Plex Sans，截图用的是后备字体，字宽可能与线上不同。

## 错误

- [contrast] 对比度 1.10:1，需要 3:1 — g.screen > text「4.8m/s」（desktop/light，tablet/light，phone/light 等 6 处）
- [contrast] 对比度 1.10:1，需要 4.5:1 — text > tspan.unit「m/s」（desktop/light，tablet/light，phone/light 等 6 处）
- [contrast] 对比度 1.10:1，需要 3:1 — g.screen > text「18.6°C」（desktop/light，tablet/light，phone/light 等 6 处）
- [contrast] 对比度 1.10:1，需要 4.5:1 — text > tspan.unit「°C」（desktop/light，tablet/light，phone/light 等 6 处）
- [overlap] 与 g.screen > text「18.6°C」 重叠 80×11px — g.screen > text「4.8m/s」（desktop/light，tablet/light，phone/light 等 6 处）

## 提醒

无

## 修法

- contrast: 换成 on-* 文字色；不要在 muted 或透明度上再减淡。
- overlap: 改用 grid/flex 排版，去掉绝对定位或负边距；图表标签错开或减少。
