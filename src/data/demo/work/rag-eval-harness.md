---
title: "RAG eval harness"
summary: "Deterministic retrieval & faithfulness regression suite for local LLM pipelines."
kind: project
status: wip
start: 2026-11-10
role: "Solo build"
stack: ["Python", "FastAPI", "PostgreSQL", "pgvector"]
outcome: "Caught a chunk-overlap regression that dropped recall@5 from 0.84 to 0.61 before merge."
links:
  repo: "https://github.com/lazinWolf"
featured: true
order: 2
---

## Why

Prompt tweaks were breaking retrieval silently. Needed a fast CLI + CI gate that diffs recall@k and citation grounding on 120 golden queries.

## What broke

Async embedding batches saturated the local SQLite lock; moved the trace store to Postgres.
