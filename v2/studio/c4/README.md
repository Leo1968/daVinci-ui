# C4 限次修复验收

最终批次修复了 10 例中的 9 例，达到至少 7 例通过的门槛。批次包含 C3 曾经拒绝的真实订单候选和 9 个合成故障。14 个原始证据文件在批次前后均通过 SHA-256 核对。[原始冻结清单](../../validation-c/release/c4-intake/baseline.json) · [最终批次](../../validation-c/release/c4/c4-batch-r2/corpus.json)

## 真实订单修复

| 阶段 | 受信 C3 结果 |
|---|---|
| 原始候选 | `52em` 和 `44em` 两处规范外断点导致 lint 拒绝，未执行交互或渲染 |
| 第 1 轮 | 改用 DESIGN.md 登记的 `1056px` 和 `672px`。lint、键盘和业务检查通过。审计发现手机端视觉隐藏表头仍占用版面，产生 5 项重叠和 5 项溢出 |
| 第 2 轮 | 让窄屏表头退出可见版面并保留语义。七项 C3 门禁全部通过，84 项键盘和可访问性断言、206 项业务断言，六态审计 0 错误、0 提醒 |

修复只改副本内联样式。三份设计文件、两个订单的数据、交付标记和业务脚本保持原始字节。六态验证覆盖搜索、清空恢复、空结果、键盘、主题、发货及第二单保持原状。桌面和平板保持表格结构，手机使用垂直记录布局。已检查三档明暗拼图，手机没有重复可见表头，订单号、状态、金额及发货按钮能分辨。首次落盘与最终批次的候选四文件、三档明暗拼图完全一致。[修复过程](../../validation-c/release/c4/c4-batch-r2/live-orders-breakpoints/repair/summary.json) · [第 1 轮拒绝](../../validation-c/release/c4/c4-batch-r2/live-orders-breakpoints/repair/round-01/c3/result.json) · [第 2 轮通过](../../validation-c/release/c4/c4-batch-r2/live-orders-breakpoints/repair/round-02/c3/result.json) · [浅色三档](../../validation-c/release/c4/c4-batch-r2/live-orders-breakpoints/repair/round-02/c3/evidence/audit/sheet-index-light.png) · [深色三档](../../validation-c/release/c4/c4-batch-r2/live-orders-breakpoints/repair/round-02/c3/evidence/audit/sheet-index-dark.png)

## 停止条件和证据

八个 CSS 合成故障在一轮内修复。合成业务负例将第一单发货结果改为「处理中」，被 C3 拒绝。修复器未找到可用的样式修复，连续两轮同因失败后切换策略，累计五轮停止。该例未计入修复成功。每轮留存输入摘要、检查结果、策略、变更摘要和耗时。一轮无适用变更时仍保留尝试记录。[业务负例记录](../../validation-c/release/c4/c4-batch-r2/business-scope/repair/summary.json)

十项流程回归覆盖策略切换、五轮封顶、取消、旧状态取代、费用超限与未知费用、仅风格建议、实际样式修复，以及修复前后内容保护。额外运行一次中途取消，在真实 C3 键盘检查阶段发出中断，C3 留存 `KeyboardInterrupt`，业务、审计和最终核验均未执行。候选从未获得正式导出权限。[取消记录](../../validation-c/release/c4/cancel-browser/summary.json) · [取消后的 C3 证据](../../validation-c/release/c4/cancel-browser/round-01/c3/result.json)

本批使用受控的本地 CSS 变换，未调用模型，无模型费用和 Token 计量。整批结果只适用于锁定的 C3 订单场景，不将合成样本用于推算未知故障的修复率。独立工作台的版本签发和正式下载由 C5 验收。开发者看图记录不能替代独立审查。

## 复现

在仓库根目录选择一个尚未存在的验收目录，再运行以下命令。需要本机已有 Playwright Chromium，依赖和项目审计配置沿用 C3。

```sh
python3 -B studio/c4/test.py
python3 -B studio/c4/corpus.py --out validation-c/release/c4/c4-batch-new --jobs 2
```
