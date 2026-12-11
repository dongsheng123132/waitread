# How to Add Your Own Books

---

## Page 1 | Drop any .md or .txt file here

Want to read your own content while Claude thinks?

Just drop a .md or .txt file into this folder:
  .claude/hooks/books/

Rules:
  - Use --- to separate pages
  - First line = book title (# My Book)
  - Keep each page under 20 lines
  - That's it!

Example:
  # My Notes
  ---
  ## Page 1 | First topic
  Content here...
  ---
  ## Page 2 | Second topic
  More content...

---

## Page 2 | Config Options

Edit .claude/hooks/config.json:

{
  "lang": "en",
  "interval_seconds": 12,
  "auto_dismiss_seconds": 45,
  "max_lines_per_page": 20
}

lang options:
  "en"    - English only (default)
  "zh"    - Chinese only
  "zh-en" - Both languages

interval_seconds:
  Time between auto-popups (after "Done")

auto_dismiss_seconds:
  Auto-close if you don't click anything
