# Git Mastery / Git 进阶指南
# lang: zh-en

---

## 第1页 | Git 的时间机器：reflog

大多数人以为 `git reset --hard` 是不可逆的。
错！Git 有一个隐藏的时间机器：reflog。

```
git reflog
```

它记录了 HEAD 的每一次移动，保留 90 天。
即使你 reset --hard、删除分支、搞砸了 rebase，
都能找回来：

```
git reflog
# 找到你想回到的那个 SHA
git checkout HEAD@{3}
# 或者直接重置回去
git reset --hard HEAD@{3}
```

**English:**
Most people think `git reset --hard` is irreversible.
Wrong! Git has a hidden time machine: reflog.
It records every HEAD movement for 90 days.
Even after reset --hard, branch deletion, or
a botched rebase — you can recover everything.

---

## 第2页 | Interactive Rebase：重写历史的艺术

`git rebase -i` 是 Git 最强大的命令之一。
它让你在提交历史上"倒带重录"。

```
git rebase -i HEAD~5  # 编辑最近5个提交
```

每个提交前面的命令：
  pick   = 保留这个提交
  reword = 修改提交信息
  edit   = 暂停，让你修改内容
  squash = 合并到上一个提交
  fixup  = 合并但丢弃提交信息
  drop   = 删除这个提交

**Pro tip:** 养成习惯：开发时随便提交，
合并前用 rebase -i 整理成干净的提交历史。

**English:**
`git rebase -i` lets you "re-record" your history.
Use pick/reword/squash/fixup/drop to reshape
your commits into a clean, readable story.

---

## 第3页 | Git Worktree：并行开发

需要同时看两个分支的代码？别用 stash！

```
# 在 ../hotfix 目录创建一个新的工作树
git worktree add ../hotfix hotfix-branch

# 现在你有两个独立的工作目录
# 主目录继续开发 feature
# ../hotfix 目录修 bug

# 完事后删掉
git worktree remove ../hotfix
```

比 stash + checkout 优雅 100 倍。
每个 worktree 有自己的工作区和暂存区，
但共享同一个 .git 仓库。

**English:**
Need to work on two branches simultaneously?
`git worktree add` creates a separate working
directory for another branch — sharing the same
repo. Way better than stash + checkout.

---

## 第4页 | Git Bisect：二分查找 Bug

知道 v1.0 没 bug，当前版本有 bug，
但中间有 200 个提交？

```
git bisect start
git bisect bad              # 当前版本有 bug
git bisect good v1.0        # 这个版本没 bug
# Git 自动 checkout 中间的提交
# 测试一下，告诉 Git 结果：
git bisect good   # 或 git bisect bad
# 重复几次，Git 就找到了！
git bisect reset  # 回到原来的位置
```

200 个提交只需要 ~8 次测试（log2(200) ≈ 7.6）

**自动化版本：**
```
git bisect start HEAD v1.0
git bisect run npm test
```
Git 自动运行测试，全自动找到 bug！

**English:**
git bisect uses binary search to find the exact
commit that introduced a bug. 200 commits?
Only ~8 tests needed. Automate it with
`git bisect run <test-command>`.

---

## 第5页 | Git Hooks：自动化你的工作流

Git 有内置的钩子系统（和 Claude Code hooks 不同）。
在 `.git/hooks/` 下创建脚本：

**常用钩子：**
```
pre-commit    → 提交前自动 lint/format
commit-msg    → 检查提交信息格式
pre-push      → 推送前跑测试
post-merge    → 合并后自动 npm install
```

**例子：提交前自动格式化**
```bash
#!/bin/sh
# .git/hooks/pre-commit
npx lint-staged
```

**推荐工具：**
- husky：简化 Git hooks 管理
- lint-staged：只检查暂存的文件
- commitlint：规范提交信息

**English:**
Git has built-in hooks in `.git/hooks/`.
Use pre-commit for linting, commit-msg for
message validation, pre-push for testing.
Tools: husky + lint-staged + commitlint.
