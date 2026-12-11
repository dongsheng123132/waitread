#!/usr/bin/env bash
# Build: merge all tips/*.txt into a ready-to-use settings.json snippet
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TIPS_DIR="$SCRIPT_DIR/tips"
OUT="$SCRIPT_DIR/settings-snippet.json"

tips=()
while IFS= read -r line; do
  # skip empty lines and ## headers
  [[ -z "$line" || "$line" == \#\#* ]] && continue
  # escape quotes for JSON
  escaped=$(echo "$line" | sed 's/\\/\\\\/g; s/"/\\"/g')
  tips+=("$escaped")
done < <(cat "$TIPS_DIR"/*.txt)

# build JSON
echo '{' > "$OUT"
echo '  "spinnerTipsEnabled": true,' >> "$OUT"
echo '  "spinnerTipsOverride": {' >> "$OUT"
echo '    "excludeDefault": false,' >> "$OUT"
echo '    "tips": [' >> "$OUT"

last=$((${#tips[@]} - 1))
for i in "${!tips[@]}"; do
  if (( i == last )); then
    echo "      \"${tips[$i]}\"" >> "$OUT"
  else
    echo "      \"${tips[$i]}\"," >> "$OUT"
  fi
done

echo '    ]' >> "$OUT"
echo '  }' >> "$OUT"
echo '}' >> "$OUT"

echo "Built ${#tips[@]} tips -> $OUT"
