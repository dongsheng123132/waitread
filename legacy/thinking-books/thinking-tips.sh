#!/usr/bin/env bash
# ============================================================
# Claude Code Thinking Books
# Read a mini-book while Claude thinks.
#
# Features:
#   - Auto-start on UserPromptSubmit, auto-stop on Stop
#   - Remembers reading progress across sessions
#   - Configurable language (en/zh/zh-en)
#   - Drop any .md/.txt into books/ to read your own content
#   - Small non-blocking dialog
# ============================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BOOKS_DIR="$SCRIPT_DIR/books"
CONFIG_FILE="$SCRIPT_DIR/config.json"
PID_FILE="/tmp/claude-thinking-tips.pid"
PROGRESS_FILE="${HOME}/.claude-thinking-progress.json"

# ---------- Process management ----------
if [[ -f "$PID_FILE" ]]; then
  old_pid=$(cat "$PID_FILE" 2>/dev/null)
  kill "$old_pid" 2>/dev/null || true
  rm -f "$PID_FILE"
fi
echo $$ > "$PID_FILE"
cleanup() { rm -f "$PID_FILE"; exit 0; }
trap cleanup EXIT TERM INT

# ---------- Load config ----------
LANG_PREF="en"
INTERVAL=12
DISMISS=45
MAX_LINES=20

if [[ -f "$CONFIG_FILE" ]]; then
  LANG_PREF=$(python3 -c "import json;print(json.load(open('$CONFIG_FILE')).get('lang','en'))" 2>/dev/null || echo "en")
  INTERVAL=$(python3 -c "import json;print(json.load(open('$CONFIG_FILE')).get('interval_seconds',12))" 2>/dev/null || echo 12)
  DISMISS=$(python3 -c "import json;print(json.load(open('$CONFIG_FILE')).get('auto_dismiss_seconds',45))" 2>/dev/null || echo 45)
  MAX_LINES=$(python3 -c "import json;print(json.load(open('$CONFIG_FILE')).get('max_lines_per_page',20))" 2>/dev/null || echo 20)
fi

# ---------- Progress helpers ----------
progress_get() {
  python3 -c "
import json
try: d=json.load(open('$PROGRESS_FILE'))
except: d={}
print(d.get('$1',0))
" 2>/dev/null || echo 0
}

progress_set() {
  python3 -c "
import json
try: d=json.load(open('$PROGRESS_FILE'))
except: d={}
d['$1']=$2
json.dump(d,open('$PROGRESS_FILE','w'))
" 2>/dev/null || true
}

meta_get() {
  python3 -c "
import json
try: d=json.load(open('$PROGRESS_FILE'))
except: d={}
print(d.get('_$1',''))
" 2>/dev/null || echo ""
}

meta_set() {
  python3 -c "
import json
try: d=json.load(open('$PROGRESS_FILE'))
except: d={}
d['_$1']='$2'
json.dump(d,open('$PROGRESS_FILE','w'))
" 2>/dev/null || true
}

# ---------- Book parsing ----------
get_books() { find "$BOOKS_DIR" -name "*.md" -o -name "*.txt" 2>/dev/null | sort; }

get_title() { head -1 "$1" | sed 's/^#* *//'; }

get_page_count() {
  awk 'BEGIN{n=0} /^---$/{n++} END{print n}' "$1"
}

get_page() {
  local file="$1" num="$2" lang="$3"
  local raw
  raw=$(awk -v p="$num" 'BEGIN{c=0} /^---$/{c++;next} c==p{print}' "$file")

  if [[ "$lang" == "en" ]]; then
    # Show English section if available, otherwise show all
    local en_section
    en_section=$(echo "$raw" | awk '/^\*\*English:\*\*/{found=1;next} found{print}')
    if [[ -n "$en_section" ]]; then
      # Also grab the title line and code blocks from the main section
      local title_line
      title_line=$(echo "$raw" | grep "^## " | head -1)
      echo "$title_line"
      echo ""
      echo "$en_section"
    else
      echo "$raw"
    fi
  elif [[ "$lang" == "zh" ]]; then
    # Chinese only: strip the English section
    echo "$raw" | awk '/^\*\*English:\*\*/{skip=1;next} !skip{print}'
  else
    # zh-en: show everything
    echo "$raw"
  fi | head -"$MAX_LINES"
}

# ---------- Dialog ----------
show_page() {
  local file="$1" page="$2" total="$3"
  local title
  title=$(get_title "$file")
  local content
  content=$(get_page "$file" "$page" "$LANG_PREF")

  # Clean for AppleScript (escape backslashes and quotes)
  content=$(echo "$content" | sed 's/\\/\\\\/g; s/"/\\"/g')

  local win_title="$title  [$page/$total]"
  local buttons default_btn

  if (( page >= total )); then
    buttons='{"Switch Book", "Done"}'
    default_btn=1
  else
    buttons='{"Done", "Next Page"}'
    default_btn=2
  fi

  osascript << APPLESCRIPT 2>/dev/null || echo "gave_up"
display dialog "$content" with title "$win_title" buttons $buttons default button $default_btn giving up after $DISMISS with icon note
APPLESCRIPT
}

choose_book() {
  local books=() names=()
  while IFS= read -r f; do
    books+=("$f")
    local t p tot
    t=$(get_title "$f")
    tot=$(get_page_count "$f")
    p=$(progress_get "$(basename "$f")")
    names+=("$t  ($p/$tot)")
  done < <(get_books)

  [[ ${#books[@]} -eq 0 ]] && return 1

  local items=""
  for n in "${names[@]}"; do
    [[ -n "$items" ]] && items="$items, "
    items="$items\"$n\""
  done

  local choice
  choice=$(osascript -e "choose from list {$items} with title \"Pick a Book\" with prompt \"Claude is thinking... read something!\" default items {\"${names[0]}\"}" 2>/dev/null || echo "")

  if [[ "$choice" == "false" || -z "$choice" ]]; then
    echo "${books[$((RANDOM % ${#books[@]}))]}"
    return 0
  fi

  for i in "${!names[@]}"; do
    if [[ "$choice" == *"${names[$i]}"* ]]; then
      echo "${books[$i]}"
      return 0
    fi
  done
  echo "${books[0]}"
}

# ---------- Main loop ----------
last=$(meta_get "last_book")
book=""
[[ -n "$last" && -f "$BOOKS_DIR/$last" ]] && book="$BOOKS_DIR/$last" || book=$(choose_book) || exit 0

while true; do
  bname=$(basename "$book")
  total=$(get_page_count "$book")
  page=$(progress_get "$bname")

  (( page >= total )) && page=0
  page=$((page + 1))

  progress_set "$bname" "$page"
  meta_set "last_book" "$bname"

  result=$(show_page "$book" "$page" "$total")

  if echo "$result" | grep -qi "next"; then
    sleep 0.3
    continue
  elif echo "$result" | grep -qi "switch"; then
    book=$(choose_book) || continue
    sleep 0.3
    continue
  else
    sleep "$INTERVAL"
  fi
done
