#!/usr/bin/env bash
# Install: merge tips into ~/.claude/settings.json
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SNIPPET="$SCRIPT_DIR/settings-snippet.json"
SETTINGS="$HOME/.claude/settings.json"

# Build first
bash "$SCRIPT_DIR/build.sh"

if [[ ! -f "$SETTINGS" ]]; then
  cp "$SNIPPET" "$SETTINGS"
  echo "Created $SETTINGS with spinner tips."
  exit 0
fi

# Merge spinnerTipsOverride into existing settings
python3 -c "
import json, sys

with open('$SETTINGS') as f:
    settings = json.load(f)

with open('$SNIPPET') as f:
    snippet = json.load(f)

settings['spinnerTipsEnabled'] = True
settings['spinnerTipsOverride'] = snippet['spinnerTipsOverride']

with open('$SETTINGS', 'w') as f:
    json.dump(settings, f, indent=2, ensure_ascii=False)

print(f'Updated {\"$SETTINGS\"} with {len(snippet[\"spinnerTipsOverride\"][\"tips\"])} tips.')
"
