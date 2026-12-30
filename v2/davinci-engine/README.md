# daVinci 项目审计引擎

基于 [Leo1968/daVinci-ui](https://github.com/Leo1968/daVinci-ui/tree/06b041ecaadcbd077c0c809ba1fd9e1588b620d1/skills/frontend-ui-design-system/scripts) 的 MIT 许可脚本。SVG 修复差异见 svg.patch。项目另扩展了 audit.mjs 的非阻断评审输出。npm run audit -- index.html 调用本地版本，npm run test:svg 从项目根执行，需要已安装 Playwright、Chromium 和 C 方案原始气象站 fixture。scripts/stress.mjs 默认使用本地检查函数，保留 DS_SKILL 覆盖。validation-c/tools/accept.py 将审计指向本地版本，构建和 lint 仍使用 DS。

SVG 依据字形基线和 Canvas 度量推算墨迹边界，再做屏幕变换。按绘制顺序逆查背景几何，每字形九点采样。混合、渐变等无法可靠解释的背景提示人工复核。字形包围盒与实际像素有差异，细纹可能避开采样，复杂文字布局、嵌套 SVG 和滤镜仍需人工检查。补丁不更改 HTML 检测阈值。

本地 audit 为项目正式入口。运行 `npm run audit -- index.html --out design/review`。机械结论读 report.json，退出 0 表示无机械错误，1 表示有错误，2 表示参数或环境异常。report.md 附带建议。style-review.json 单独保存规则摘要、覆盖状态及建议，见[独立审美评审表](REVIEW.md)。未执行人工评审时保留 pending。复测用 npm test。运行不依赖 Impeccable。
