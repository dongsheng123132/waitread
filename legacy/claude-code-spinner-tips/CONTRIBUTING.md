# Contributing Tips | 贡献指南

We welcome tips from everyone! 欢迎所有人贡献 tips！

## How to Add Tips | 如何添加

1. Pick the right file in `tips/` or create a new category:
   选择合适的文件，或创建新分类：

   - `claude-code.txt` — Claude Code shortcuts, commands, CLI flags
   - `git.txt` — Git tips
   - `python.txt` — Python tips
   - `javascript.txt` — JavaScript / TypeScript tips
   - `shell.txt` — Shell & terminal tips
   - `wisdom.txt` — Programming wisdom & quotes
   - Create new files like `rust.txt`, `docker.txt`, `vim.txt`, etc.

2. Add one tip per line in this format | 每行一条，格式如下：
   ```
   中文描述 | English description
   ```

3. Submit a PR! 提交 PR！

## Rules | 规则

- **One line per tip** — keep it scannable at a glance | 每条一行，一眼能扫完
- **Bilingual format** — `中文 | English` (English-only is also OK) | 中英双语（纯英文也行）
- **Be specific** — include the actual command/shortcut | 要具体，带上实际命令
- **No duplicates** — check existing tips before adding | 先检查是否已存在
- **Keep it short** — aim for under 80 characters total | 尽量控制在 80 字符内
- Lines starting with `##` are section headers (ignored by build) | `##` 开头是标题，构建时忽略
- Empty lines are ignored | 空行会被忽略

## Testing | 测试

```bash
bash build.sh          # builds settings-snippet.json | 构建配置片段
bash install.sh        # installs into ~/.claude/settings.json | 安装到全局配置
```

Then start a new Claude Code session and watch the spinner!

然后开一个新的 Claude Code 会话，看 spinner 就行！

## New Categories | 新分类

Want to add tips for Rust, Docker, Vim, SQL, etc.? Just create a new `.txt` file in `tips/`:

想加 Rust、Docker、Vim、SQL 等分类？直接在 `tips/` 下建 `.txt` 文件：

```
## Docker Tips
docker system prune -a 清理所有未使用资源 | Clean up all unused resources
```
