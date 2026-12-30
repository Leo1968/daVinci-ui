<!-- design-system:start -->
## 界面开发规则

新建或修改任何页面、组件、样式之前，先读项目根目录的 `DESIGN.md`，再使用 `frontend-ui-design-system` 这个 Skill。

- 颜色、字号、间距、圆角、阴影、控件尺寸、断点只用 `design/tokens.css` 里的变量，不写死数值。要改规范就改 `DESIGN.md`，再运行 Skill 的 `scripts/build-tokens.mjs`。
- 改完必须运行项目固定的 daVinci audit（`npm run audit -- index.html`），看桌面、平板、手机三档截图。有错误就修，修完重跑，零错误才算完成。
- 汇报时写明最后一次检查的结果；没有渲染验证过，就直说没有验证。
<!-- design-system:end -->

独立看图后按 [评审表](davinci-engine/REVIEW.md) 记录依据，再查看 style-review.json。风格建议不计机械错误，不得据此自动改稿或拒绝导出。
