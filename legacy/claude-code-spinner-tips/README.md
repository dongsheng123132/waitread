# claude-code-spinner-tips

> 118 bilingual tips for Claude Code — learn while Claude thinks!
>
> Claude Code 思考时显示 118 条中英双语 tips，等待变学习！

```
⠋ Thinking...
  💡 Esc 按两次打开 /rewind 菜单，撤销代码或对话 | Press Esc twice to open /rewind menu
```

Every time Claude Code thinks, a random tip shows below the spinner. Non-intrusive, no popups, preserves all official tips — purely additive.

Claude Code 每次思考时，在 spinner 下方随机显示一条 tip。不弹窗、不打断、不干扰官方 tips，纯增量增强。

## 30-Second Install | 30 秒安装

```bash
git clone https://github.com/dongsheng123132/claude-code-spinner-tips.git
cd claude-code-spinner-tips
bash install.sh   # done!
```

**That's it.** Tips show up next time Claude thinks. No restart, no config, no plugins.

**搞定。** 下次 Claude 思考时就能看到 tips。无需重启、无需配置、无需插件。

### How It Works | 原理

`install.sh` merges 118 tips into `~/.claude/settings.json` via `spinnerTipsOverride` with `excludeDefault: false` — all official tips are preserved, community tips are mixed in randomly.

## 118 Tips in 6 Categories | 118 条 Tips，6 大分类

| Category 分类 | Count 条数 | Content 内容 |
|------|------|------|
| **Claude Code** | 63 | Shortcuts, slash commands, CLI flags, MCP, best practices |
| **Git** | 12 | reflog / bisect / cherry-pick / rebase -i / blame |
| **Python** | 12 | f-string= / dataclass / match-case / dict merge |
| **JavaScript/TS** | 12 | structuredClone / groupBy / satisfies / using |
| **Shell** | 12 | Ctrl+R / jq / watch / realpath / alias |
| **Wisdom 哲学** | 12 | YAGNI / Make it work first / iterate to solve |

### Highlights | 精选示例

```
Esc×2 打开 /rewind 菜单，撤销代码或对话 | Press Esc twice to open /rewind menu
/fast 切换快速模式，同模型 2.5x 速度 | /fast toggles Fast Mode (same model, 2.5x speed)
# 前缀将内容保存到项目记忆 | # prefix saves content to project memory
HANDOFF.md 记录进展，方便下次会话续接 | Write HANDOFF.md to continue across sessions
AI 上下文像牛奶，越新鲜越好，常 /clear | AI context is like milk — keep it fresh with /clear
git log -S 'keyword' 搜索引入某段代码的 commit | git log -S to find commits adding specific code
Promise.withResolvers() 更灵活的 Promise 创建 | Promise.withResolvers() for flexible promise creation
```

## Contributing | 贡献

Add one line, open a PR — that simple:

加一行，提个 PR，就这么简单：

```bash
# 1. Pick a category file | 选一个分类文件
echo "你的 tip 中文 | Your tip in English" >> tips/git.txt

# 2. Build & verify | 构建验证
bash build.sh

# 3. Open a PR | 提 PR
```

New category? Just create a file: `tips/rust.txt`, `tips/docker.txt`, `tips/vim.txt` ...

See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## FAQ

**Q: Will this override official Claude Code tips?**
**Q: 会覆盖官方 tips 吗？**

A: No. `excludeDefault: false` preserves all official tips. Ours are mixed in randomly.

**Q: How do I remove a tip I don't like?**
**Q: 怎么删掉不喜欢的 tip？**

A: Delete the line from `tips/*.txt`, re-run `bash install.sh`.

**Q: Can I add private tips?**
**Q: 能加私有 tips 吗？**

A: Yes, edit `~/.claude/settings.json` `tips` array directly.

**Q: Do I need to restart Claude Code?**
**Q: 需要重启吗？**

A: No. Takes effect on the next thinking cycle.

## License

MIT
