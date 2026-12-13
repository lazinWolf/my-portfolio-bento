---
title: "IngestRefine"
summary: "Idempotent Bronze-Silver-Gold ETL and multi-gate validation warehouse with SHA-256 deduplication, async LLM fallback, and quarantine replay."
kind: project
status: shipped
start: 2026-01-01
role: "Author"
stack: ["Python", "PostgreSQL", "SQL", "Pydantic", "AsyncIO", "Docker"]
outcome: "Zero-duplicate incremental Bronze-Silver-Gold runs via SHA-256 dedup, deterministic + LLM validation gates, SQL defect views, and CLI quarantine replay."
links:
  repo: "https://github.com/lazinWolf"
featured: true
order: 3
topology:
  label: "bronze-silver-gold pipeline"
  nodes:
    - id: bronze
      layer: "01 · bronze"
      title: "Incremental Ingest & SHA-256 Dedup"
      detail: "Hashes incoming payloads with SHA-256 before writing so re-runs and overlapping batches remain strictly idempotent."
      invariant: "Re-running any batch with identical records produces zero duplicate rows downstream."
      failureMode: "Partial batch aborts resume cleanly on the next run without manual cleanup."
    - id: gates
      layer: "02 · silver"
      title: "Multi-Gate Validation"
      detail: "Runs deterministic rule pre-filters first, Pydantic schema validators second, and rate-limited AsyncIO self-correcting LLM fallback only for edge defects."
      invariant: "Cheap deterministic rules filter known garbage before spending tokens or async concurrency budget."
      failureMode: "Records that still fail validation after LLM repair never silently corrupt Silver/Gold tables."
    - id: quarantine
      layer: "03 · dlq"
      title: "Quarantine & CLI Replay"
      detail: "Routes irrecoverable records to a dead-letter quarantine table with failure metadata and a CLI replay workflow once rules are fixed."
      invariant: "Zero silent drops: every malformed record has an auditable reason code."
      failureMode: "Backlogged quarantine batches replay incrementally with updated validators."
    - id: gold
      layer: "04 · gold"
      title: "SQL Defect Views"
      detail: "Maintains Gold warehouse tables and SQL views tracking validation failure rates and defect trends across ingest runs."
      invariant: "Upstream schema drift shows up immediately in SQL trend views rather than downstream reports."
      failureMode: "Read queries stay isolated to validated Gold relations."
---

## Problem

Messy semi-structured data breaks naive ETL jobs twice: malformed records crash batches or poison analytics tables, and re-running a fixed batch duplicates records already loaded.

## Pipeline architecture

- **Idempotent ingestion**: Hashes raw Bronze records with **SHA-256** so retries and incremental schedules remain duplicate-free.
- **Tiered validation**: Combines fast rule pre-filters, strict **Pydantic** validators, and rate-limited **AsyncIO** self-correcting LLM fallback—using inference only when deterministic checks can't coerce a record.
- **Dead-letter quarantine & replay**: Records failing all gates land in a quarantine queue with structured error diagnostics and **CLI replay** after rule updates.
- **Warehouse visibility**: Exposes **SQL views** in PostgreSQL over Bronze/Silver/Gold tiers to track defect trends over time.
