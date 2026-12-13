---
title: "Sliding-window rate limiter"
summary: "Redis + Lua token-bucket middleware that stopped our scraper workers from tripping upstream bans."
kind: project
status: shipped
start: 2026-09-01
end: 2026-11-01
role: "Author"
stack: ["Go", "Redis", "Lua", "Docker"]
outcome: "Cut 429 upstream errors to zero across 18k req/min bursts with <1.2ms p99 overhead."
links:
  repo: "https://github.com/lazinWolf"
featured: true
order: 1
---

## Problem

Our ingestion workers shared three outbound IPs and kept getting rate-limited by upstream APIs during bursty cron runs.

## Design & trade-offs

Moved the bucket state into a single atomic Redis Lua script instead of an in-process mutex so multiple worker replicas share one quota without round-trip races.

## What broke

Initial `TIME` calls inside Lua differed across replicas; switched to passing the coordinator's monotonic timestamp as `ARGV[1]`.

## What I'd change

Add an in-memory fallback circuit-breaker if Redis latency spikes above 10ms.
