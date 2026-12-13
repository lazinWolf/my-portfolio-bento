---
title: "SRE Incident Triage Agent"
summary: "Autonomous incident-response agent correlating Prometheus metrics, Jaeger traces, and logs across a 15-service Docker stack before triggering automatic rollback."
kind: project
status: shipped
start: 2026-04-01
role: "Author"
stack: ["Python", "Linux", "Docker", "Prometheus", "Jaeger", "OpenTelemetry", "GCP", "Google ADK", "CrewAI", "MCP", "Langfuse"]
outcome: "Coordinates Google ADK + CrewAI over A2A across 2 MCP servers and 16 tools with PII redaction, guardrails, and Langfuse tracing on GCP Compute Engine."
links:
  repo: "https://github.com/lazinWolf"
featured: true
order: 1
topology:
  label: "signal-to-remediation loop"
  nodes:
    - id: telemetry
      layer: "01 · observe"
      title: "Metrics, Traces & Logs"
      detail: "Collects signals across a 15-service Docker Compose application via Prometheus, Jaeger, and OpenTelemetry."
      invariant: "Every triage hypothesis must cite correlated evidence across more than one telemetry signal."
      failureMode: "Missing trace context falls back to container logs and service health endpoints."
    - id: mesh
      layer: "02 · reason"
      title: "ADK + CrewAI over A2A"
      detail: "Delegates root-cause analysis and validation across specialized agents using Google ADK and CrewAI over Agent-to-Agent (A2A)."
      invariant: "Agents only invoke read and remediation primitives exposed through 2 typed MCP servers (16 tools total)."
      failureMode: "Ambiguous fault hypotheses halt auto-remediation instead of issuing speculative restarts."
    - id: guardrails
      layer: "03 · safety"
      title: "Guardrails & PII Redaction"
      detail: "Scrubs sensitive payloads before Vertex AI inference and records every tool call and decision trace in Langfuse."
      invariant: "No raw credential or PII string crosses model boundaries unredacted."
      failureMode: "Policy violation blocks tool execution and preserves full audit trace in Langfuse."
    - id: rollback
      layer: "04 · remediate"
      title: "Automated Rollback & IAM"
      detail: "Executes automated rollback on hardened GCP Compute Engine hosts configured with SSH-only access and least-privilege IAM."
      invariant: "Remediation scope stays bounded to service-level rollback rather than broad infrastructure mutation."
      failureMode: "Post-rollback health failure surfaces diagnostic summary for manual operator takeover."
---

## Problem

In a 15-service Docker application, a regression in one upstream dependency surfaces as noisy cascading errors everywhere else. Reading Prometheus dashboards, Jaeger waterfalls, and container logs separately slows down both root-cause isolation and rollback verification.

## Architecture & constraints

- **Signal correlation**: Pulls metrics, distributed traces, and service logs via Prometheus, Jaeger, and OpenTelemetry into a unified diagnostic context.
- **Multi-agent orchestration**: Pairs Google ADK and CrewAI over A2A, grounded in **2 MCP servers exposing 16 typed tools** rather than free-form shell execution.
- **Cloud hardening**: Runs on GCP Compute Engine with Docker Compose and Vertex AI models behind SSH-only host access and least-privilege IAM.

## Safety & observability

Giving an autonomous loop remediation privileges requires strict boundaries:

- Input/output guardrails and **PII redaction** run before prompts hit Vertex AI.
- **Langfuse tracing** captures every agent hop, tool argument, and decision path so automated rollbacks remain inspectable after the fact.

## What I'd extend next

Add canary soak timers and synthetic traffic verification after automatic rollback to catch silent degradation before closing an incident.
