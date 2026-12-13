---
title: "Multi-Tenant Facility Backend"
summary: "REST APIs, multi-tenant PostgreSQL schemas, and JWT/RBAC security for a Facility Management System built during my Vizexec internship."
kind: internship
status: shipped
start: 2025-06-01
end: 2025-07-31
org: "Vizexec Transformations Pvt. Ltd."
role: "Software Development Intern"
stack: ["Node.js", "Express.js", "PostgreSQL", "Prisma ORM", "JWT", "REST APIs"]
outcome: "Shipped multi-tenant REST endpoints, relational Prisma/PostgreSQL data models, and JWT + RBAC + bcrypt authentication."
featured: false
order: 4
topology:
  label: "multi-tenant request path"
  nodes:
    - id: edge
      layer: "01 · auth"
      title: "JWT + RBAC Middleware"
      detail: "Verifies signed JWT tokens, enforces role-based access control per route, and backs credential storage with bcrypt hashing."
      invariant: "Tenant context and role claims are verified before any controller reaches database queries."
      failureMode: "Missing/expired tokens or mismatched roles short-circuit with explicit 401/403 responses."
    - id: api
      layer: "02 · api"
      title: "Express.js REST Controllers"
      detail: "Implements tenant-scoped CRUD and operational workflows in Node.js + Express.js for facility management entities."
      invariant: "Tenant isolation scopes queries to the authenticated organization boundary."
      failureMode: "Validation errors return structured HTTP responses without leaking internal ORM traces."
    - id: data
      layer: "03 · data"
      title: "Prisma ORM + PostgreSQL"
      detail: "Relational schema modeling facility records, tenant relationships, users, and role mappings."
      invariant: "Foreign-key constraints and indexed lookups keep multi-tenant reads predictable."
      failureMode: "Transactional boundaries keep multi-step state updates consistent."
---

## Context

Two-month **Software Development Internship** at **Vizexec Transformations Pvt. Ltd.** (June 2025 – July 2025) working on the backend of a multi-tenant Facility Management System.

## What I built

- **REST API layer**: Built endpoints with **Node.js** and **Express.js** supporting multi-tenant facility operations.
- **Relational persistence**: Designed **PostgreSQL** schemas and data access models using **Prisma ORM**.
- **Access & credential security**: Implemented **JWT** authentication, role-based access control (**RBAC**), and **bcrypt** password hashing.
