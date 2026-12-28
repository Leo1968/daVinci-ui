# C1 R2：六要素简报与设计方向

将需求解析为结构化简报，生成两个可打开的设计方向及 Token 映射。支持 HIG、Material Design 3、Fluent 2、Carbon。本目录独立于根项目的安装入口。

**验收状态：**C1 R2 已获整包批准。[复验与验收决定](studio/acceptance/c1-review-r2/README.md)和[逐例评审表](studio/acceptance/c1-review-r2/review.csv)分开记录；批准时逐例签字为 0/20，不据此推定逐例通过数。

从本目录执行（Node 20+、Python 3）。`DS` 指向随包冻结的最小构建依赖，不需要全局安装；`DS_LANG` 固定生成注释语言，便于逐字节比对。

```sh
export DS="$(pwd)/design-kit" DS_LANG=zh
npm test
python3 -B studio/acceptance/test_gate.py
out="$(mktemp -d)/packet"
python3 -B studio/acceptance/briefs.py "$out" --revision 2
cmp "$out/generated.json" studio/acceptance/c1-review-r2/generated.json
diff -qr "$out/candidates" studio/acceptance/c1-review-r2/candidates
```

单份生成：`node studio/c1/brief.mjs INPUT.json NEW_DIR`。输入示例：`{"text":"给馆员录入藏品，读者按年代浏览","revision":2}`。输出目录必须不存在。要运行可选的浏览器回归，先执行 `npm ci` 和 `npx playwright install chromium`，再执行 `node studio/c1/regression.mjs carbon`。
