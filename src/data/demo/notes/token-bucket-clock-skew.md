---
title: "Never call Redis TIME inside a Lua rate-limiter"
type: til
stage: budding
planted: 2026-10-18
tended: 2026-11-04
tags: ["redis", "lua", "distributed-systems"]
---

Redis marks scripts that call `TIME` as non-deterministic unless you use `redis.replicate_commands()`. Passing the caller's timestamp as an argument keeps the script pure and avoids subtle clock-drift bugs across replicas.
