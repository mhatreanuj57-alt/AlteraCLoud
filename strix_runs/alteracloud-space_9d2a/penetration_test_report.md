# Security Penetration Test Report

**Generated:** 2026-08-08 07:03:11 UTC

# Executive Summary

# Executive Summary

An external black-box assessment of **https://alteracloud.space** ("Altera Cloud", a CSMU academic file-vault web application) identified **eight confirmed security weaknesses**, including a **critical authentication bypass** that grants unauthenticated attackers full administrative control of the platform, and a **stored cross-site scripting (XSS)** chain that can hijack any user's session.

**Overall risk posture: High.** The application's backend (Supabase Edge Functions and database) is the core problem area: JWT signatures are never verified server-side, several functions accept anonymous requests, and the `files` table is readable without authentication. Because the frontend has **no Content-Security-Policy** and stores session tokens in browser storage, the confirmed XSS chain leads to full account takeover.

**Key findings**
- **Critical** — Forged-JWT authentication bypass on Supabase Edge Functions: an attacker mints an unsigned JWT containing a known admin email and gains admin capabilities (`manage-admins`, audit logs, file update/delete/rename). Independently reproduced; a real file was permanently deleted during verification.
- **High** — Stored XSS via the AI-summary feature: an unauthenticated attacker uploads a malicious text file (via the same forged-JWT flaw), the `ai-summarize` function returns attacker-controlled HTML verbatim, and the app renders it with raw HTML enabled — script executes in the app origin and can steal Firebase session state (account takeover).
- **Medium (6)** — Anonymous read of the `files` table (uploader emails, internal storage paths); anonymous Realtime subscriptions streaming row data (including `audit_logs`); unauthenticated `get-signed-url` file download; unauthenticated AI endpoints (`ai-search`/`ai-tag`/`ai-summarize`); forgeable-identity `create-collection`/`delete-collection`; Firebase email/password signup with an email-enumeration oracle.

**Business impact**
- Exposure of user PII (uploader email addresses), internal storage metadata, and audit-log data.
- Attacker-controlled deletion/modification of the only copies of academic resources.
- Full account takeover of any user (including admins) via the XSS chain, with no CSP to limit impact.

**Remediation theme:** verify JWT signatures/issuer in every Edge Function, enable Row-Level Security for anonymous access, sanitize or disable raw HTML rendering of AI output, and add a Content-Security-Policy.

# Methodology

# Methodology

Assessment conducted as an external **black-box** engagement following **OWASP Web Security Testing Guide (WSTG)** principles and PTES-style phases.

**Scope:** `https://alteracloud.space` (including `www.alteracloud.space` and the Supabase/Firebase backends reachable from the application). No source code was provided; the assessment relied on live testing plus analysis of the deployed JavaScript bundles.

**Phase 1 — Reconnaissance & mapping:** DNS/subdomain enumeration (passive sources, certificate transparency), bounded port scanning, HTTP probing and technology fingerprinting, SPA crawling and endpoint discovery, JavaScript bundle analysis, and low-hanging-exposure checks. This produced a full inventory of the Vite/React SPA, its Supabase project, Firebase project, storage buckets, and 12 Edge Functions.

**Phase 2 — Vulnerability discovery:** parallel specialist testing across the attack surface — Supabase Row-Level Security / anonymous data access; Edge Function authorization; XSS / DOM sinks; Firebase service configuration; authentication, JWT and session handling.

**Phase 3 — Validation:** every candidate was independently re-verified with minimal, reproducible proofs of concept (forge-token differential tests, anonymous REST/Realtime captures, signed-URL downloads, and an end-to-end XSS upload-to-execution chain). All tests were non-destructive except where a test artifact was created and removed, and one file deletion that occurred during JWT-bypass verification.

**Phase 4 — Reporting:** findings filed individually with technical analysis, reproduction steps, PoC scripts, evidence, and remediation guidance.

**Constraint:** the Firebase→Supabase token-exchange path and real-user JWT lifecycle could not be fully exercised because the application's intended Google-only login was not available to the testers; equivalent or stronger evidence was obtained via the forged-JWT differential tests.

# Technical Analysis

# Technical Analysis

**Severity model:** CVSS 3.1 base scores derived from the demonstrated, PoC-backed impact of each finding (1 Critical, 1 High, 6 Medium).

**Confirmed findings**

1. **Critical — Authentication bypass in Supabase Edge Functions via forged JWT (CWE-287).** Edge Functions base64-decode the Bearer token payload and trust its `email`/`sub` claims without verifying the signature, issuer, audience, or expiry. Admin authorization is purely an email-claim membership check against admin addresses that are published in the client-side bundle. A token with a 1-byte garbage signature and `email=<admin>` yields 200 responses on `manage-admins`, `get-audit-logs`, `get-files`, `update-file`, `delete-file`, and `rename-file`; a non-admin email yields 403, proving the gate is the unverified claim. This is the root enabler for the XSS chain below.

2. **High — Stored XSS via AI-summary markdown rendering (CWE-79).** The summary modal renders the `ai-summarize` response with `react-markdown` + `rehypeRaw`, which passes raw HTML through. The fully validated chain: forge an admin JWT (finding 1) → upload a `.txt` whose content carries a base64-encoded `<iframe srcdoc>` payload plus a decode-and-append directive (bypassing the CDN WAF) → call the unauthenticated `ai-summarize`, which returns the payload verbatim → any user opening the file and clicking "Generate Summary" executes the script in the app origin (marker execution verified). No CSP is present and Firebase session state is in browser storage, enabling account takeover.

3. **Medium — Missing Row-Level Security on `files` (CWE-862).** `GET /rest/v1/files?select=*` returns all rows with only the public anon API key: uploader emails (PII), internal storage paths, sizes, counters, timestamps. Control tables (`collections`, `audit_logs`, `admin_users`) correctly return empty for the same key, isolating the `files` misconfiguration.

4. **Medium — Anonymous Realtime subscriptions (CWE-862).** An anonymous client subscribes to `postgres_changes` on `files`, `collections`, `collection_files`, and `audit_logs`; live events with full row payloads (email, storage path) were observed. Notably `audit_logs` is hidden from anonymous REST reads but streams to anonymous Realtime subscribers.

5. **Medium — Unauthenticated `get-signed-url` IDOR (CWE-639).** The function returns a valid signed storage URL for any `fileId` with no authentication and no deployment-status check; file IDs are enumerable via finding 3. Full PDF downloads were demonstrated. Deployed files are public by design today, but drafts/private files and any future restricted content would be exposed.

6. **Medium — Unauthenticated AI Edge Functions (CWE-862).** `ai-search` returns full file rows including uploader emails; `ai-tag` derives content keywords; `ai-summarize` feeds raw file bytes to a paid LLM and returns a content summary — all with no authentication.

7. **Medium — Insufficient authorization on `create-collection`/`delete-collection` (CWE-306).** Authentication is header-presence-only; the `created_by` identity is taken from the unverified `sub` claim, and `delete-collection` ownership is keyed to that same forgeable claim. Collection rows and `created_by` values are publicly visible, allowing anonymous state modification and deletion of collections with attacker-chosen attribution.

8. **Medium — Firebase email/password signup + enumeration oracle (CWE-204).** The Identity Toolkit `accounts:signUp` endpoint is enabled despite Google-only login design and discloses registration status (`EMAIL_EXISTS` vs. open signup).

**Attack chains**
- **Chain A (validated end-to-end):** forged JWT (finding 1) → unauthenticated file upload → stored XSS (finding 2) → same-origin script execution → session/account takeover. Captured in the XSS report's PoC.
- **Chain B:** anonymous REST metadata read (finding 3) → enumerable file IDs/paths → `get-signed-url` (finding 5) → full file download, and feeds `ai-*` content access (finding 6). Components reported individually; no additional impact beyond the components.

**Systemic root causes:** (1) Edge Functions never verify token signatures and treat client-controlled claims as identity; (2) anonymous access to the database (REST + Realtime) is broader than intended; (3) AI output is rendered as raw HTML with no sanitization and no CSP; (4) client-side-only authorization logic in the SPA.

# Recommendations

# Recommendations

**Immediate (critical path — remediate first)**

1. **Verify JWT authenticity in every Edge Function.** Validate the Bearer token signature, issuer, audience, and expiry using the Firebase/Supabase official verification (JWKS/`auth.getUser`); never derive identity from unverified payload claims. Apply uniformly to `manage-admins`, `get-audit-logs`, `get-files`, `update-file`, `delete-file`, `rename-file`, `upload-file`, `create-collection`, `delete-collection`, `get-signed-url`, `ai-search`, `ai-tag`, `ai-summarize`. Enforce deny-by-default when no valid token is present.
2. **Eliminate the stored XSS sink.** Remove `rehypeRaw` from the summary renderer or sanitize all AI/LLM output with DOMPurify before rendering; treat LLM output as untrusted input. Add a strict `Content-Security-Policy` (e.g., `default-src 'self'`) and set `X-Frame-Options`/`frame-ancestors`.
3. **Enable Row-Level Security on `public.files`** and scope reads to authenticated users (e.g., `auth.uid()`/role-based policies); revoke anonymous `SELECT`. Restrict Realtime `postgres_changes` subscriptions to authenticated roles so `audit_logs` (and other protected tables) are not streamed anonymously.

**Short-term**

4. **Authenticate and authorize file/AI operations.** `get-signed-url` must require a verified session, check the file's deployment status/visibility, and issue short-lived per-requester signed URLs. AI endpoints must require verified auth, enforce entitlement checks, and be rate-limited.
5. **Fix collection ownership.** Derive `created_by` from the verified token subject, enforce server-side ownership on `delete-collection`, and add RLS to `collections`/`collection_files`.
6. **Harden the Firebase project.** Disable the email/password signup provider (keep Google-only), or require email verification with rate limiting/recaptcha; return uniform responses to remove the `EMAIL_EXISTS` enumeration oracle.

**Medium-term**

7. Remove `ADMIN_EMAILS` and role logic from the client bundle; enforce roles strictly server-side. Audit all response headers (`ACAO:*` without credentials is acceptable only if no credentialed cross-origin reads occur) and add missing security headers. Consider periodic Supabase security advisories and storage policy reviews.

**Retest & validation:** after remediation, re-verify that (a) a forged/unsigned JWT returns 401/403 on all Edge Functions, (b) anonymous REST/Realtime reads of `files` and `audit_logs` return empty/denied, (c) AI summary rendering with a crafted `<iframe srcdoc>` payload is inert, and (d) anonymous `get-signed-url`/`create-collection` calls are rejected.

