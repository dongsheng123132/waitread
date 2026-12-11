# Shell Wizardry / 终端魔法
# lang: zh-en

---

## 第1页 | 你不知道的快捷键

这些快捷键在 bash/zsh 中通用：

**光标移动：**
  Ctrl+A → 行首
  Ctrl+E → 行尾
  Alt+B  → 左移一个单词
  Alt+F  → 右移一个单词

**编辑：**
  Ctrl+W → 删除光标前一个单词
  Ctrl+K → 删除光标到行尾
  Ctrl+U → 删除整行
  Ctrl+Y → 粘贴刚删除的内容（yank）
  Alt+T  → 交换光标前后两个单词

**历史：**
  Ctrl+R → 搜索历史
  Ctrl+P → 上一条命令（同 ↑）
  Alt+.  → 上一条命令的最后一个参数
  !$     → 同上（在命令中使用）
  !^     → 上一条命令的第一个参数
  !!     → 整条上一个命令

**例子：**
```bash
cp /very/long/path/file.txt /another/path/
# 糟糕，忘了加 sudo
sudo !!
# → sudo cp /very/long/path/file.txt /another/path/
```

**English:**
Ctrl+A/E for line start/end, Ctrl+W to delete word,
Ctrl+R to search history, Alt+. for last argument.
!! repeats last command — `sudo !!` is a lifesaver.

---

## 第2页 | 管道和重定向的高级用法

```bash
# 基础管道
cat log.txt | grep ERROR | sort | uniq -c | sort -rn

# 更高效（不用 cat）
grep ERROR log.txt | sort | uniq -c | sort -rn

# tee — 分流（同时输出到屏幕和文件）
npm test 2>&1 | tee test-results.txt

# 进程替换 <() — 把命令输出当文件用
diff <(ls dir1) <(ls dir2)
# 比较两个目录的文件列表差异！

# 多个命令的输出合并
{ echo "=== 错误 ==="; grep ERROR log.txt;
  echo "=== 警告 ==="; grep WARN log.txt; } > report.txt

# Here String（避免 echo | pipe）
grep "pattern" <<< "$variable"

# 重定向 stderr 和 stdout
command > output.txt 2>&1     # 传统写法
command &> output.txt         # bash 简写
command > out.txt 2> err.txt  # 分开重定向
```

**English:**
Pipes, tee, process substitution <(), here strings
<<<, and stderr/stdout redirection — combine these
for powerful one-liner data processing.

---

## 第3页 | 实用单行命令集合

**文件操作：**
```bash
# 查找最近修改的 10 个文件
find . -type f -mmin -60 | head -10

# 统计代码行数（排除 node_modules）
find . -name "*.ts" -not -path "*/node_modules/*" \
  | xargs wc -l | tail -1

# 批量重命名（把 .txt 改成 .md）
for f in *.txt; do mv "$f" "${f%.txt}.md"; done

# 查找大文件
du -sh * | sort -rh | head -10
```

**网络操作：**
```bash
# 测试 API
curl -s https://api.example.com/users | jq '.'

# 持续监控（每 2 秒刷新）
watch -n 2 "curl -s localhost:3000/health | jq"

# 查看端口占用
lsof -i :3000
# 杀掉占用端口的进程
kill $(lsof -t -i :3000)
```

**文本处理：**
```bash
# JSON 格式化
cat data.json | jq '.'

# CSV 第二列的唯一值
cut -d',' -f2 data.csv | sort -u

# 统计日志中每个 IP 的请求次数
awk '{print $1}' access.log | sort | uniq -c | sort -rn
```

**English:**
Power one-liners: find recent files, count code
lines, batch rename, test APIs with curl+jq,
check ports with lsof, process text with awk.

---

## 第4页 | Zsh 独有的超能力

如果你用 macOS，默认就是 zsh！

**通配符增强（globbing）：**
```zsh
# 递归匹配（替代 find）
ls **/*.ts           # 所有子目录的 .ts 文件
ls **/*.{ts,tsx}     # .ts 和 .tsx

# 修饰符
ls -la *(.)          # 只列出文件（不含目录）
ls -la *(/)          # 只列出目录
ls *(mh-1)           # 最近1小时内修改的
ls *(.Lk+100)        # 大于 100KB 的文件
```

**目录快速跳转：**
```zsh
# 不用 cd，直接输入目录名就能进入
setopt AUTO_CD
/tmp        # 等于 cd /tmp

# 目录历史
dirs -v     # 查看最近的目录
cd -2       # 跳到第 2 个历史目录

# 模糊匹配（tab 补全输错也能纠正）
cd /usr/lcoa/bni → /usr/local/bin
```

**别名推荐：**
```zsh
# ~/.zshrc
alias ll='ls -la'
alias gst='git status'
alias gco='git checkout'
alias gd='git diff'
alias ...='cd ../..'
alias ....='cd ../../..'
```

**English:**
Zsh superpowers: recursive globbing **/*.ts,
file qualifiers *(.), AUTO_CD, fuzzy tab
completion, and directory history with cd -N.

---

## 第5页 | tmux：终端复用器

一个终端窗口，多个会话，永不丢失。

```bash
# 安装
brew install tmux

# 基础操作
tmux new -s work        # 创建名为 work 的会话
tmux detach (Ctrl+B, D) # 分离（后台运行）
tmux attach -t work     # 重新连接
tmux ls                 # 列出所有会话
```

**常用快捷键（先按 Ctrl+B）：**
```
Ctrl+B, C     → 新建窗口
Ctrl+B, N/P   → 下/上一个窗口
Ctrl+B, %     → 左右分屏
Ctrl+B, "     → 上下分屏
Ctrl+B, 方向键 → 切换面板
Ctrl+B, Z     → 面板全屏/还原
Ctrl+B, D     → 分离会话
```

**为什么用 tmux？**
1. SSH 断开后进程不会死
2. 一个终端里开多个面板
3. 会话持久化，重启后还在
4. 和同事共享终端会话（pair programming）

**推荐配置（~/.tmux.conf）：**
```
set -g mouse on          # 鼠标支持
set -g base-index 1      # 窗口从1开始编号
set -g status-bg colour235
```

**English:**
tmux: terminal multiplexer. Multiple windows
and panes in one terminal. Sessions persist
after disconnect. Essential for remote work.
