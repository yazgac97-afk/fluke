# Changelog

## v0.2.0 — Claude assistant
- Atlas Assistant can now talk to Claude with the user's own Anthropic API key (Settings → Atlas Assistant:
  paste key, "Test and save key", choose Sonnet / Opus / Haiku). Real conversation with memory of the chat,
  streamed answers, stop, retry, clear chat.
- Claude receives the selected context chips plus the whole current case (scenes, claims with sources, causal
  links, turning points) and the catalog of all 107 cases; answers mark evidence types with the four labels.
- Works in Meeting Practice too (practice transcript sent only while its chip is in context).
- The key is stored only on the device (separate "ai" record); it never enters exports, transfer files or notes.
- The offline local demo and the optional server provider are unchanged.

## v0.1.0 — first Windows + Android release
- Shared web application for the offline HTML edition, Windows (Electron) and Android (Capacitor).
- Redesigned shell: Atlas · Concept Lab · Meeting Practice · Notes; collapsible catalog, resizable inspector,
  fold/tablet drawers, phone bottom action bar; System/Dark/Light/High-contrast themes; resume paused.
- Evidence: four claim labels, per-source review states, side-by-side disputes (Kyoto visit date, Kokura visibility,
  Nagasaki estimates), causes graph with legend, zoom/pan/fit and an accessible edge list.
- Alternatives: shared history shown once, documented continuation beside hypothetical branches, compact comparison,
  experiment builder, versioned export.
- Turkish-aware search, full-width Coverage with reasons for inventory-only records, authoring guide and validator.
- Local assistant with context actions; optional remote provider behind a server boundary with preview, cancel,
  timeout and retry.
- Versioned transfer file with validated import, collision handling and no duplicates on re-import.
- Baseline content unchanged: 13 chapters, 107 records, 24 playable cases, 63 scenes, 85 causal links, 50 branches,
  30 sources.
