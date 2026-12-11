# NOTICE · 内容来源与许可

本仓库代码（`core/`、`adapters/`、`scripts/`）以 MIT 发布，见 [LICENSE](LICENSE)。

## 语料不是全部原创

`content/tips.jsonl` 由多批内容合并而成，`src` 字段逐条标注来源：

| `src` | 条数（2026-12-11） | 来源 |
|---|---|---|
| `claude-spinner-tips` / `claude-code-spinner-tips` | 415 | 社区流传的 Claude Code spinner 提示词合集（原始快照见 `legacy/`） |
| `openclaw-waiting-tips` | 75 | https://github.com/dongsheng123132/openclaw-waiting-tips （同作者，随本仓一并开源） |
| `i18n-spinner-tips` | 23 | 上述 spinner 合集的 8 语言 fork 版本 |
| `waitread` / `vibe-coding` / `ai-collaboration` | 40 | 本仓原创 |
| `codex` / `agy` | 71+ | 2026-12-11 由本仓维护者用 codex / agy 生成并按 `docs/CONTENT.md` 校验后收录 |

- 社区来源的条目仅作**观点与用法**收录，未逐条核实原始许可；如原作者要求，可按 `src` 一键剔除
  （`node scripts/check.mjs --drop-src <src>` 尚待实现，或直接按字段过滤）。
- 若你要把语料用于商业发行，建议先按 `src` 复核：`jq -r 'select(.src=="claude-spinner-tips")' content/tips.jsonl`。
- 本仓不收录任何带价格的推广内容，也不出售展示位（见 [docs/SPONSOR.md](docs/SPONSOR.md)）。
