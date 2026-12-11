---
description: 'Use when regenerating or querying the graphify knowledge graph, or to understand per-agent (Claude Code / VSCode Copilot / Codex) graphify capabilities and the PreToolUse hook enforcement.'
---

# Graphify — Knowledge Graph Usage

## Overview

Graphify can help orient work in unfamiliar areas. Treat its graph as optional, generated context: source code and tests remain authoritative. Check the manifest/report date before relying on it.

**Stetsom Front specific:**
- **God nodes:** `cn()` (41 edges), `Button()` (7 edges), `buttonVariants` (6 edges)
- **Communities:** Utilities, Pages & Routes, UI Components, Technology Stack

## How to Use

1. Check `graphify-out/manifest.json` and `GRAPH_REPORT.md` to confirm the graph is present and recent. This repo has frequent CMS and site changes, so a report that predates recent structural edits should be treated as stale.
2. **Codebase orientation** — when the graph is recent, read `GRAPH_REPORT.md` first, identify the relevant community, and query the relevant symbols.
3. **Impact analysis** — find the target symbol in `graph.json`, check its edges; high-degree targets are ripple-effect risks.
4. **Finding hidden dependencies** — check the "Surprising Connections" / INFERRED edges before refactoring.

```bash
graphify query "<question>"       # scoped subgraph
graphify explain "<concept>"
graphify path "<A>" "<B>"
```

### When to Use vs Grep

✅ Exploring an unfamiliar area, understanding dependencies, finding usages, tracing call chains, spotting hidden coupling.
❌ Modifying/debugging specific lines (graph is read-only), needing exact line numbers, literal string search, needing to see actual code.

## Per-Agent Capabilities

| Agent | Can query | Can regenerate | Notes |
|---|---|---|---|
| Claude Code CLI | Yes | Yes (`/graphify` skill or `graphify . --update`) | PreToolUse hooks in `.claude/settings.json` apply to all its tool calls |
| VSCode Copilot Chat | Yes — reads `graph.json` / `GRAPH_REPORT.md` directly | No — ask Claude Code CLI to rebuild | Skills/rules auto-discovered from `.agents/skills/`, `.agents/rules/` |
| Codex | Same as VSCode Copilot Chat | Yes when the local `graphify` CLI is installed; otherwise read the graph artifacts directly | Use `AGENTS.md` for guidance; multi-agent configuration is unrelated to graph queries |

## Optional Navigation Hint

`.claude/settings.json` wires two PreToolUse hooks for Claude Code CLI:
- **Bash matcher** — fires on commands containing `grep`, `rg`, `find`, `fd`, `ack`, `ag`
- **Read/Glob matcher** — fires on reads/globs of source-like paths (`.ts`, `.js`, `.md`, etc.)

The hooks may suggest `graphify query` when the graph exists. They are advisory only: use source files directly when the graph or CLI is unavailable, stale, or unhelpful. Do not require a query for routine edits, test development, or focused searches.

## Regenerating the Graph

Primary path, in Claude Code CLI when `/graphify` is available:

```bash
/graphify
```

The AST-only build is local and does not use an LLM. Do not use the deep/semantic backend for routine coverage work. Under the hood (also runnable directly in a terminal with the CLI installed):

```bash
graphify update .
```

Recommended after: adding/removing 5+ source files, a major refactor, or before a substantial coverage tranche in an unfamiliar area. Do not rebuild the graph after each test or small edit.

AST extraction is local and needs no API key. Avoid semantic/LLM extraction for ordinary implementation and coverage work.

## If graphify-out Is Missing or Stale

- **Missing** — use source and tests; rebuild only when graph navigation would materially help.
- **Stale** — use source and tests; rebuild after meaningful structural changes when the CLI is available.

## Performance Notes

- AST extraction is fast. Semantic (INFERRED edge) extraction depends on the configured LLM backend and is slower.
- Keep generated cache artifacts out of version control unless the repository intentionally tracks them.

## Resources

- Full usage docs: `.claude/skills/graphify/SKILL.md`
- Official docs: https://github.com/safishamsi/graphify
