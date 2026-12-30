# 视觉检查报告

错误 0，提醒 1；1 个页面 × 3 个视口 × 2 个主题

> 本机没有安装 IBM Plex Sans，截图用的是后备字体，字宽可能与线上不同。

## 错误

无

## 提醒

- [space-scale] paddingTop 57.6px，paddingBottom 57.6px 不在间距阶内 — main.ds-page「订单工作台 示例数据 订单列表 2 」（desktop/light，tablet/light，desktop/dark 等 4 处）

## 修法

- space-scale: 换成最近的 --ds-space-*。
