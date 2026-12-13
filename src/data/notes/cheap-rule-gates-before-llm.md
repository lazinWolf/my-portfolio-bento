---
title: "Cheap rule gates before LLM repair in ETL"
type: til
stage: seedling
planted: 2026-12-13
tags: ["python", "etl", "postgresql", "pydantic"]
---

If an ingestion pipeline routes every malformed record straight to an LLM fallback, latency and API spend spike on predictable garbage.

In IngestRefine, SHA-256 deduplication ensures Bronze retries stay idempotent, deterministic rule filters + Pydantic validators reject clear junk cheaply, and only bounded edge cases reach async LLM repair before falling into dead-letter quarantine.
