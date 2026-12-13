---
title: "48h incident replay"
summary: "Record and deterministically replay production HTTP traffic against a staging service."
kind: hackathon
status: shipped
start: 2026-08-14
end: 2026-08-16
org: "HackNight 48H"
role: "Backend & storage"
team: 3
stack: ["Go", "PostgreSQL", "Linux"]
outcome: "Built working proxy + diffing CLI in 48 hours; placed top 5."
featured: true
order: 3
---

## Constraints

Zero changes to target application code; had to sit as a transparent reverse proxy and scrub auth headers before persisting payloads.
