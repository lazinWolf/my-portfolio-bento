---
title: "LogSentinel"
summary: "Real-time Linux SSH & network intrusion detector tailing auth.log, enriching attacker IPs, and enforcing timed iptables/ufw bans via FastAPI + PostgreSQL."
kind: project
status: shipped
start: 2026-02-01
role: "Author"
stack: ["Python", "Bash", "Linux", "iptables/ufw", "FastAPI", "PostgreSQL", "cron"]
outcome: "Real-time SSH brute-force, sudo abuse, and port-scan containment with ASN/GeoIP/rDNS enrichment, CIDR allowlists, cron ban expiry, and REST controls."
links:
  repo: "https://github.com/lazinWolf"
featured: true
order: 2
topology:
  label: "host defense pipeline"
  nodes:
    - id: ingest
      layer: "01 · tail"
      title: "auth.log Streamer"
      detail: "Tails Linux authentication and firewall logs in real time to catch SSH brute-force attempts, sudo abuse, and port scans."
      invariant: "Stateful offset tracking prevents re-banning historical log entries across daemon restarts."
      failureMode: "Log rotation is handled cleanly without dropping events between rotated file descriptors."
    - id: enrich
      layer: "02 · enrich"
      title: "ASN, GeoIP & CIDR Engine"
      detail: "Resolves offending source IPs with ASN, GeoIP, and reverse DNS while aggregating per-subnet attack velocity."
      invariant: "CIDR allowlists are evaluated first so admin subnets and bastion hosts can never be self-locked."
      failureMode: "Enrichment lookup timeouts degrade gracefully so firewall reaction time never blocks on external DNS."
    - id: enforce
      layer: "03 · block"
      title: "iptables/ufw + cron Expiry"
      detail: "Applies firewall blocks via iptables/ufw and cleans up expired bans on a cron schedule to prevent permanent table bloat."
      invariant: "Every enforced rule carries an expiry timestamp persisted in PostgreSQL."
      failureMode: "Safe reconciliation pass syncs database state with active firewall chains."
    - id: control
      layer: "04 · api"
      title: "FastAPI + PostgreSQL Control"
      detail: "Exposes active bans, attack timelines, manual unbans, and CIDR allowlist management over HTTP."
      invariant: "Operators can audit why an IP was banned and reverse a decision without editing raw firewall tables."
      failureMode: "Database connectivity issues still allow CLI/system-level manual firewall inspection."
---

## Problem

Internet-exposed Linux hosts take constant automated SSH brute-force, sudo probing, and port scans. Raw firewall counters block packets but throw away context—you can't easily see whether hits come from a single noisy VPS or an entire subnet sweep, or audit when a block should expire.

## Design & trade-offs

- **Streaming detection**: Tails `auth.log` continuously to spot brute-force bursts, repeated `sudo` failures, and scan signatures as events arrive.
- **Anti-lockout guardrails**: Evaluates explicit **CIDR allowlists** before issuing any `iptables`/`ufw` rule, paired with `cron`-based ban expiry so temporary blocks don't calcify.
- **Threat context**: Enriches source IPs with ASN, GeoIP, and reverse DNS, computing per-subnet attack rates to surface coordinated scans.
- **Control plane**: Exposes active bans, attack timelines, manual unban actions, and allowlist edits through a **FastAPI + PostgreSQL** API.

## What I'd extend next

Add eBPF/nftables native set updates to swap individual `iptables` subprocess calls for atomic set insertions under heavy scan bursts.
