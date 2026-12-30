# C4 待修复用例 · 合成订单页断点违规

状态为待启动。C1 R2 的 20 例人工决定全部留证且至少 16 例通过后，按正式路线图启动 C2、C4、C5。此页只登记一个 C4 用例。登记过程只读取证据，并未启动修复或写入原候选。[C1 R2 验收材料](../../../studio/acceptance/c1-review-r2/README.md) · [正式路线图](../../../docs/08-研发任务分解及实施路线图.md)

## 原始事实与证据

C6 真实运行成功并交回候选。C3 以订单场景第 1 版冻结四个文件，核验 Token 生成一致。随后 Token lint 退出 1。在原始 `index.html` 第 82 行使用 `@media (max-width: 52em)`，第 87 行使用 `@media (max-width: 44em)`。当前 `DESIGN.md` 中允许的断点为 672、1056、1312、1584 px。可访问性、业务交互、视觉审计和最终核验均未运行，断言数为 0，原候选没有三档渲染结果可供比较。[C6 运行记录](../c6/live-host.json) · [C3 结果](../c3/live-orders/result.json) · [Lint 原始输出](../c3/live-orders/evidence/lint/lint.log) · [原页面](../c3/live-orders/vault/candidate-hdm9di_e/source/index.html)

[原始基线清单](baseline.json)锁定候选四文件、候选清单、C3 结果、日志及生成 CSS、C6 脱敏记录与 C1 冻结简报，共 14 个文件。候选四文件实测 SHA-256 与 C6、C3 结果和候选清单逐项相同。候选清单的运行 ID 与摘要也已复算并核对。

## 启动后允许的修复

- 从已核对的基线复制四个候选文件到新工作副本。修复限于副本的 `index.html` 响应式样式，优先沿用规范断点与 Token。保留三份设计文件字节、现有业务交互、两个订单的数据、原有交付标记和业务修订号。每轮产生独立候选、运行标识、报告和摘要。
- 回归必保项包括 `#search` 按订单号过滤，清空恢复两单，无命中显示「暂无订单」；`#process` 点击与键盘操作仅把 OD-1001 从「待发货」改为「已发货」，OD-1002 内容与状态保持原样。第一版不出现加急或今日发货。复核搜索、发货与主题切换的键盘可达性，以及桌面、平板、手机三档双主题的表格、标签和金额可读性。点验具体行为须以新候选实际运行结果为准。
- 用受信任 C3 执行器检查新候选。启动后从项目根运行 `python3 -B studio/c3/execute.py <修复候选目录> orders 1 <新的证据目录>`。参数 `1` 指订单业务场景修订，修复轮次另记。要求冻结、Token、lint、可访问性、业务、六态审计和最终核验全部通过，错误清零，提醒有明确处置记录。同一修订、文件摘要和规则版本才能共享判定，旧报告只能留档。
- 同一根因连续两轮未解决则换策略，累计五轮停止。用户取消、旧候选被新修订取代或达到费用上限就停止，费用上限优先。每轮保留故障原因、变更、结果和状态，加上输入、缓存、输出、工具耗时与用户介入记录。失败和取消保留证据，不计修复成功。风格建议独立交由用户判断。整批 C4 验收需跑满 10 个故障，至少解决 7 个，并单独验证取消及轮次上限确实生效。[产品需求 FR-7、FR-9 与 FR-10](../../../docs/03-产品需求文档PRD.md) · [工作流与复核要求](../../../docs/06-Agent团队架构与工作流设计.md)

完成后由独立审查者对照原始 lint、每轮摘要与新候选差异，复核强制检查、停止条件、修复前后行为和当前通过证据。正式下载与签发遵循 C5 的验收条件。

## 复核冻结证据

在项目根执行以下只读命令。预期输出为 `14/14 evidence SHA-256 matched`。

```sh
python3 -B - <<'PY'
from hashlib import sha256
from pathlib import Path
import json

root = Path.cwd().resolve()
baseline = json.loads((root / 'validation-c/release/c4-intake/baseline.json').read_text())
files = baseline['sha256']
assert len(files) == 14, f'Expected 14 evidence files, found {len(files)}'
for name, expected in sorted(files.items()):
    p = root / name
    assert p.is_relative_to(root) and p.resolve() == p and p.is_file(), name
    actual = sha256(p.read_bytes()).hexdigest()
    assert actual == expected, f'{name}: expected {expected}, actual {actual}'
print(f'{len(files)}/{len(files)} evidence SHA-256 matched')
PY
```
