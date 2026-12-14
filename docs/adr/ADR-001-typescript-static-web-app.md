# ADR-001: TypeScript static web app, no server

**Status:** Accepted · **Date:** 2026-12-14

## Context
The tasking allows C, C++, Rust, C# or JavaScript (no Python). The work laptop makes running executables difficult; Chrome is available. A C# backend was considered for hosting, storage and an LLM proxy.

## Decision
Build a client-only web app in TypeScript, compiled to JavaScript. Storage uses IndexedDB; the LLM is called directly from the browser; there is no server.

## Consequences
- Nothing to install or run besides the browser.
- The LLM endpoint must allow browser requests (CORS). Spike SP-3; fallback is offline content packs.
- The API key lives in local browser storage. This is acceptable for a single-user tool using the user's own key.
- One language across the codebase simplifies tooling, testing and LOC accounting.
