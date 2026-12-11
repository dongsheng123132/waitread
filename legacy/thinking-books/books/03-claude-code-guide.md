# Claude Code 完全指南
# lang: zh-en

---

## 第1页 | CLAUDE.md：你的项目"说明书"

CLAUDE.md 是 Claude Code 最重要的功能之一。
在项目根目录创建这个文件，Claude 每次启动
都会自动读取。

**应该写什么：**
```markdown
# 项目概述
这是一个 React + TypeScript 前端项目，
使用 Vite 构建，Tailwind CSS 样式。

# 代码规范
- 使用函数组件 + hooks，不用 class 组件
- 文件命名用 kebab-case
- 组件命名用 PascalCase
- 所有 API 调用放在 src/api/ 目录

# 常用命令
- npm run dev：启动开发服务器
- npm run test：运行测试
- npm run build：构建生产版本

# 注意事项
- 数据库连接字符串在 .env 中，不要硬编码
- API baseURL 根据环境变量切换
```

**层级结构：**
- `~/.claude/CLAUDE.md` — 全局（所有项目生效）
- `项目根/CLAUDE.md` — 项目级
- `子目录/CLAUDE.md` — 目录级（进入该目录时加载）

**English:**
CLAUDE.md is your project's instruction manual.
Put coding standards, common commands, and
architecture notes here. Claude reads it
automatically every session.

---

## 第2页 | Hooks：让 Claude Code 自动化

Hooks 是在特定事件时自动执行的脚本。
（你现在看到的这个弹窗就是一个 Hook！）

**配置位置：** `.claude/settings.local.json`

**常用场景：**

**1. 自动 lint（编辑文件后）**
```json
{
  "hooks": {
    "PostToolUse": [{
      "matcher": "Edit|Write",
      "hooks": [{
        "type": "command",
        "command": "npx eslint --fix $FILE_PATH"
      }]
    }]
  }
}
```

**2. 阻止危险命令**
```json
{
  "hooks": {
    "PreToolUse": [{
      "matcher": "Bash",
      "hooks": [{
        "type": "command",
        "command": ".claude/hooks/block-dangerous.sh"
      }]
    }]
  }
}
```

**3. 会话开始时自动拉取最新代码**
```json
{
  "hooks": {
    "SessionStart": [{
      "hooks": [{
        "type": "command",
        "command": "git pull --rebase"
      }]
    }]
  }
}
```

**English:**
Hooks run scripts at lifecycle events:
PostToolUse for auto-linting, PreToolUse
for blocking dangerous commands, SessionStart
for setup tasks.

---

## 第3页 | 高效提示的艺术

和 Claude Code 对话，提示的质量决定效率。

**❌ 低效提示：**
"帮我修一下 bug"
"这个代码有问题"
"做一个登录功能"

**✅ 高效提示：**
"src/api/auth.ts 的 login 函数在用户名
含特殊字符时返回 500 错误。请检查输入
验证逻辑并修复。"

**提示模板：**
```
[上下文] 我在做 X 功能
[目标]   需要实现 Y
[约束]   要兼容现有的 Z
[参考]   类似 @src/existing-feature.ts 的实现
```

**进阶技巧：**
- 用 @filename 引用文件，让 Claude 自动读取
- 一次只做一件事，大任务拆成小步骤
- 如果结果不对，按 Esc 中断，换个说法重试
- 说"请先读代码再改"比直接说"改这里"更好
- 用 /compact 释放上下文，避免 Claude "遗忘"

**English:**
Good prompts are specific: include the file,
the function, the error, and the expected
behavior. Use @filename to reference files.
Break big tasks into small steps.

---

## 第4页 | 权限和安全

Claude Code 的权限系统保护你的代码。

**权限模式：**
```
Shift+Tab → 切换自动接受模式
```

**在 settings 中预授权：**
```json
{
  "permissions": {
    "allow": [
      "Read(**)",
      "Glob(**)",
      "Grep(**)",
      "Bash(npm test)",
      "Bash(npm run lint)"
    ]
  }
}
```

**敏感操作始终需要确认：**
- `git push`
- 删除文件
- 写入 .env 等敏感文件
- 执行未知脚本

**最佳实践：**
1. 开发环境用宽松权限（效率优先）
2. 生产相关操作保持确认
3. 用 PreToolUse hook 阻止危险命令
4. 定期 /cost 检查 token 用量

**English:**
Claude Code's permission system protects you.
Pre-authorize safe operations in settings.
Use Shift+Tab for auto-accept mode.
Always confirm destructive operations.

---

## 第5页 | 子代理和并行

Claude Code 可以派出"子代理"并行处理任务。

**Explore 子代理：**
当 Claude 需要深入研究代码库时，
会自动派出 Explore 子代理。
它在独立的上下文窗口中搜索，
不会占用主对话的空间。

**你也可以引导 Claude 并行：**
"请同时检查以下三个文件的类型错误：
1. src/api/auth.ts
2. src/api/users.ts
3. src/api/posts.ts"

Claude 会并行读取和分析这三个文件。

**Task 系统：**
Claude 可以创建后台任务：
```
请创建一个任务来重构 auth 模块，
同时我们继续讨论 UI 设计。
```

**注意事项：**
- 子代理和主对话共享 token 额度
- 太多并行任务可能影响响应速度
- 复杂任务还是串行更可控

**English:**
Claude Code uses subagents for deep research.
You can guide parallel work by asking Claude
to check multiple files simultaneously.
Use Tasks for background work.
