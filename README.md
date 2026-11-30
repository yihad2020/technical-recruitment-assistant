# Technical Recruitment Assistant

A free, bilingual workspace for recruiters to prepare technical screening interviews. Paste a job description and résumé or upload documents, confirm the requirements, then review source excerpts, interview questions and notes. No accounts, candidate ranking, or stored candidate profiles.

## Run locally

Node.js 22+ is required. Run npm install first; PDF.js is the only direct npm dependency. No API keys are needed.

```bash
npm install
npm start
```

Open http://localhost:3000. Try the fictional sample candidate to explore the complete workflow. Text, Markdown and PDF uploads work in the browser. DOCX extraction requires `unzip` on the server; scanned PDFs are not OCR'd. On Windows, Docker is the simplest option for the full document workflow.

```bash
docker build -t recruitment-assistant .
docker run --rm -p 3000:3000 recruitment-assistant
```

## Public preview

This release is intended for fictional or anonymized documents only. The interface now includes a floating Appearance button with six palettes and six backgrounds (five bundled vector wallpapers and a solid color). Appearance preferences are stored in the browser. Saving review content is separately opt-in.

## Install and work offline (v1.1.0)

1. Open the HTTPS deployment (or localhost for development) in Chrome or Edge.
2. Click **Install app**, then accept the browser prompt. If the prompt is unavailable, the button opens browser-specific installation instructions. Safari on supported macOS versions uses File → Add to Dock.
3. Open **Local draft** to opt into saving one review. Restore it explicitly on a later visit, or delete it. Autosave is off by default. Browser storage is unencrypted, may be lost and is not a backup; use fictional/anonymized documents, export reports and avoid simultaneous editing in multiple tabs.
4. After the first successful cache installation, pasted text, TXT/MD, review and report generation work without a network. DOCX extraction and GitHub metadata require connectivity. PDF extraction is browser-side and can work offline once the required PDF.js assets are cached. API responses and candidate documents are never added to service-worker caches.
5. Updates download in the background. When notified, save/export progress, close all workspace tabs/windows, and reopen. The worker does not force reload active reviews.

Deployment must serve this app at the origin root over HTTPS (localhost is also supported). No accounts or database server are needed. PDF.js is installed with npm. A dedicated origin is recommended. Validate native installation and offline operation on the actual deployment.

## Features

- Unbranded desktop-style wizard: role details, candidate documents, requirement review and summary. Responsive, keyboard-accessible English/Spanish interface with customizable bundled wallpapers.
- Optional company, role title, region and compensation fields included in reports. Close/reopen preserves information in the current tab. Optionally enable one local draft to resume after closing.
- Job requirement suggestions based on an editable technology catalog. Recruiter confirms each requirement and priority; custom requirements can be added.
- Literal technology mentions with original résumé excerpts; no fit score or hiring recommendation.
- Role-specific interview prompts and plain-language guidance (template-based).
- Optional public GitHub repository metadata via GitHub's REST API; no attribution of repository code to a candidate.
- In-session notes preserved while editing documents and requirements, plain-text report download and printable PDF through the browser. Clear the workspace before switching to a different candidate.
- PDF extraction runs in the browser using PDF.js; DOCX extraction runs on the Node HTTP server after explicit upload confirmation; text/Markdown stay client-side. Pending uploads disable workflow advancement, and manual edits invalidate stale file reads.

## Architecture

```mermaid
flowchart TD
    A[Responsive browser interface] --> B[Client-side requirement and evidence engine]
    B --> C[Interview questions and export]
    A --> D[Node HTTP server]
    D --> E[Temporary PDF/DOCX text extraction]
    D --> F[Public GitHub metadata API]
```

The MVP deliberately uses vanilla JavaScript ES modules and Node's standard library, rather than a frontend framework or external LLM. It runs without paid services; install the pinned PDF.js dependency first. The analysis is a transparent keyword/alias heuristic, not semantic retrieval or verification of skills. It has limited handling of negation, mixed-language text, experience levels and formatting; review the original document and edit suggestions. This version does not include RAG, embeddings, AWS, LangGraph, candidate portfolio crawling, or repository source-code analysis.

## Privacy and security

Use only documents you have permission to review. Pasted and TXT/MD text is processed in memory in the browser; PDF files stay in the browser; DOCX files travel to the server, are stored temporarily in an isolated temp directory, and are removed in a finally block. Avoid sending confidential material to an untrusted deployment. The server does not persist candidate profiles or log document content. Optional local drafts store one review in IndexedDB, including text, requirements and notes; the draft is not encrypted. GitHub receives repository API requests; no résumé data is sent to GitHub. Browser downloads persist on your device. Clear workspace removes the session's contents and deletes the active autosaved draft, if enabled. An independently saved draft can be deleted from Local draft. No protected-trait inference or automated selection decisions.

The server uses input and extraction size limits, process timeouts, request throttling, a concurrency cap, strict URL validation, same-origin controls and a content security policy. Rate limiting is in-memory and keyed to socket IP; behind a reverse proxy it may apply to all users together. For a public pilot, configure HTTPS, a reverse proxy with per-client limits, isolated non-root extraction workers, resource limits, monitoring, and an applicable privacy notice. Do not treat this as audited production infrastructure.

## Test

```bash
npm run check
npm test
```

## Deploy

### Vercel

The Node entry point `src/server.mjs` exports an HTTP handler by default for Vercel's Node runtime, while `npm start` continues to run the local HTTP server. Static asset reads are explicit so the function bundler can trace them. Import the repository at its root, use the detected Node.js backend and Node 22, and leave build/output overrides unset. The PWA is served at the origin root. PDF extraction uses locally served PDF.js modules and does not need native executables on Vercel. DOCX extraction still requires `unzip`, which is not guaranteed in a regular Vercel Functions runtime. If unavailable, export DOCX to PDF, paste text or use TXT/MD, or deploy the Docker image below. Standard Vercel function payload limits also apply. Validate the deployed site and installation before sharing.

### Docker

Deploy the Dockerfile to a container host with HTTPS, e.g. a Docker-capable service. It listens on `PORT` (default 3000). `REQUESTS_PER_MINUTE` defaults to 12. No secrets are required; GitHub unauthenticated API limits apply. Review privacy and infrastructure controls before enabling real candidate uploads in a public deployment.

## Roadmap

1. Validate the workflow with recruiters using synthetic résumés.
2. Add optional grounded model outputs with explicit consent, structured schema validation, evaluation datasets and a server-side provider adapter; add semantic retrieval only when multiple evidence documents justify it.
3. Add richer source evidence (candidate-authorized repository files, portfolio material), stronger document isolation and deployment telemetry that excludes candidate data.

Developed by [Yihad Salek](https://yihadsalek.vercel.app/) · [GitHub](https://github.com/yihad2020)

## Appearance verification

Version 1.0.4 applies the chosen palette directly to the selected wallpaper using CSS luminosity blending. Wallpaper and palette choices persist independently; the six palettes and six backgrounds offer 36 combinations. Existing v1 preferences migrate automatically; the old dots setting maps to Grid. If browser storage is unavailable, preferences apply for the session only. After updating, stop the old server, run `npm start` again, and refresh the page. Open the app through the Node server, not by double-clicking index.html.

The floating Appearance launcher uses an artist-palette icon. Regression verification: `npm run check` and all 14 Node tests passed. Chromium rendering of all 36 combinations, selector controls, sample workflow, note preservation, Spanish and mobile layout passed using an offline harness with embedded source assets and simulated browser storage. Native browser persistence and deployed-site behavior still require a live smoke test.

## PDF extraction (v1.1.1)

Both job-description and résumé PDFs are parsed in the browser via PDF.js 6.5.438 (Apache-2.0). Files are never sent to `/api/extract` by the PDF upload UI. The worker and engine are served from the same origin; no CDN or external parser is used. Limits: 5 MB, 100 pages, 60,000 extracted characters and a 30-second processing timeout. Text-only extraction is not OCR and does not unlock encrypted PDFs. Review extracted text for complex layouts. The service worker caches successfully requested reader resources, so offline PDF support depends on which resources have already been cached. DOCX remains server-side.

Install dependencies with `npm install` (or `npm install --omit=optional`). The lockfile from the previous dependency-free version has been removed; regenerate and commit it after installing. Vercel must install dependencies during its build. Reopen all PWA windows to activate the new service worker. Run `npm run check` and `npm test` before publishing.
