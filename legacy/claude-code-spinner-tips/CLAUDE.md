# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This project provides spinner tips for Claude Code — displaying bilingual (zh/en) learning content while Claude is thinking, using Claude Code's built-in `spinnerTipsOverride` setting.

## Architecture

- `~/.claude/settings.json` — Global settings containing `spinnerTipsOverride` with 118 bilingual tips covering Claude Code shortcuts, CLI flags, slash commands, MCP, Git, Python, JS/TS, Shell, and programming wisdom.
- `README.md` — Installation guide and tip list.

## How It Works

The `spinnerTipsOverride` setting injects custom tips that display inline below the "Thinking..." spinner. Non-intrusive, no popups, works in any terminal.
