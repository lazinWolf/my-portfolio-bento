---
title: "Check CIDR allowlists before touching iptables"
type: note
stage: budding
planted: 2026-12-10
tags: ["linux", "security", "logsentinel"]
---

Automated SSH intrusion detectors carry an asymmetric failure mode: missing one scan leaves brute-force noise in `auth.log`, while banning your own bastion subnet locks you out of a remote box.

In LogSentinel, allowlist evaluation runs **ahead** of any `iptables`/`ufw` invocation and every ban writes an expiry timestamp to PostgreSQL so a cron sweep reclaims old rules automatically.
