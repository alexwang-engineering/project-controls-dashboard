# Project Controls Dashboard

[![Status: Released](https://img.shields.io/badge/status-released-brightgreen.svg)](https://github.com/alexwang-engineering/project-controls-dashboard/releases/tag/v0.1.0)
[![E2E](https://github.com/alexwang-engineering/project-controls-dashboard/actions/workflows/e2e.yml/badge.svg)](https://github.com/alexwang-engineering/project-controls-dashboard/actions/workflows/e2e.yml)
[![CodeQL](https://github.com/alexwang-engineering/project-controls-dashboard/actions/workflows/codeql.yml/badge.svg)](https://github.com/alexwang-engineering/project-controls-dashboard/actions/workflows/codeql.yml)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

<p align="center">
  <a href="docs/media/demo-v2.mp4"><img src="docs/media/demo-poster.jpg" width="760" alt="The weekly position of the sample project: an Amber delivery-confidence rating with its reason, the decisions needed, and the evidence panel. Opens the walkthrough video."></a>
  <br>
  <em><a href="docs/media/demo-v2.mp4">83-second walkthrough</a> of the current version, with captions: the sample project, weekly position and its evidence, earned value and the EAC selection, key dates, the risk heatmap filtering the register, change control and the report's publication controls.</em>
</p>

A local-first project-controls application for turning your engineering
schedule, cost, milestone, risk, and change inputs into a concise management
position.

The current implementation is a tested local-first slice based on the Version
1.1 master plan. A new installation starts empty: no demonstration figures are
presented as project data.

## What it follows

The December 2026 redesign was rebuilt from published guidance rather than from taste:

| Area | Source | What the app does |
|---|---|---|
| Scope of project controls | APM, *What is project controls?* | Pages for time, cost, risk, change and reporting, plus data |
| Baselines, tolerances, reporting, risk, change | Government Functional Standard GovS 002 Project Delivery v2.1 (7.1, 7.2.5, 7.5, 7.6, 7.7) | SPI and CPI tolerances set by the sponsor; a weekly position that states progress, outlook, risks, issues and decisions needed; change requests recorded, assessed, decided, then the baseline updated |
| Delivery confidence | IPA, *Delivery Confidence Assessment guide for review teams* | Five-point rating (Green to Red) recorded by a person with a reason; never calculated |
| Earned value | PMI, *Earned Value Management: A Guide to Reading the Numbers*; APM EVM Guidelines | SV, CV, SPI, CPI, EAC, VAC, TCPI |
| Early warnings | NEC4 ECC clause 15 | Early warning register issued as numbered revisions |
| Screen design | Stephen Few, *Dashboard Confusion* (2004) | The weekly position fits one screen: judgement and decisions on the left, evidence on the right |

## Try it in your browser

[Open the public demo](https://alexwang-engineering.github.io/project-controls-dashboard/)
and choose **Load the sample project**. That runs the synthetic Aster Depot
Automation Upgrade files through the same validate-and-commit workflow as a real
import, so every page has something to show. The data stays in your browser.

The demo is a separate build (`VITE_PUBLIC_DEMO=true`). The product build is
unchanged: it has no sample shortcut and starts empty.

## A tour of the app

Every picture below is a real screenshot of the
[public demo](https://alexwang-engineering.github.io/project-controls-dashboard/)
with the synthetic Aster Depot Automation Upgrade loaded (data date 14 June
2026). None of the figures belong to a real project.

### First run

A new installation starts empty and asks for two CSV files. The public demo adds
one card that loads the sample project through the same validate-and-commit
import as real files.

![First run: "No project loaded", a card to load the sample project and a card to import project data](docs/media/tour/first-run.jpg)

### Weekly position

The page for the sponsor, on one screen: on the left, how confident we are of
delivery and the decisions that are needed; on the right, the evidence.

![Weekly position: an Amber delivery-confidence rating with its reason, eight decisions needed, and the evidence panel](docs/media/tour/weekly-position.jpg)

Delivery confidence is the IPA's five-point scale. It is recorded by a person
with a reason and a date, never calculated. The same form records the SPI and
CPI tolerances agreed with the sponsor:

![Recording a delivery-confidence assessment: Green to Red with the IPA definitions, why this rating, who and when, and the tolerances agreed with the sponsor](docs/media/tour/delivery-confidence.jpg)

<img src="docs/media/tour/evidence.jpg" width="420" align="right" alt="The evidence panel: SPI 0.90 and CPI 0.94 against a 0.95 to 1.05 tolerance, forecast cost £2.6m against a £2.4m budget, TCPI 1.09, the cost and progress curve and key dates">

The evidence panel compares this period with the last and with the tolerance:
SPI 0.90 and CPI 0.94 are outside 0.95 to 1.05, so they show in orange. The
formulas are written under the table in plain words (SPI = earned ÷ planned,
CPI = earned ÷ spent), followed by the planned, earned and spent curve and the
key dates with their movement.

<br clear="right">

Each decision opens the page behind it, overdue ones are marked, and *Copy as
text* puts the position on the clipboard for a message.

### Performance

Earned value for the whole project or one work package, with a sentence that
says what the numbers mean before the chart shows them.

![Performance: "To 14 Jun 2026 the work earned £1.4m against £1.5m planned and cost £1.4m", the cumulative curve with forecast, and each work package's earned against planned with its SPI and CPI](docs/media/tour/performance.jpg)

The forecast at completion is a choice, not a single number. Three formula-based
views sit side by side, and choosing one changes the management EAC, VAC and
TCPI without rewriting any imported cost:

![EAC sensitivity: budget-rate £2.5m, CPI-continuation £2.6m (selected) and CPI × SPI £2.7m, each with its formula and assumption](docs/media/tour/eac-sensitivity.jpg)

### Key dates

Each key date against its baseline: the tick is the baseline, the dot the
forecast or actual, and a red line shows a date forecast late.

![Key dates: eight milestones with baseline ticks and forecast dots, two forecast late by 7 and 8 days](docs/media/tour/key-dates.jpg)

Late dates carry a cause, a recovery action, an owner and a decision. Until the
recovery is complete, the weekly report cannot be published:

![Milestone position register with status, recovery control and logic evidence for each key date](docs/media/tour/milestone-position.jpg)

Search by name, owner or ID, and download the dates on screen as CSV. The change,
risk and early warning registers can be downloaded the same way.

### Risks and early warnings

The NEC4 early warning register comes first: either party warns as soon as it
knows of a matter that could increase the prices, delay completion or a key
date. The register is issued as numbered revisions.

![Early warning register, issue 1: two warnings with what they could do, the agreed action and due date](docs/media/tour/early-warnings.jpg)

The risk register sits below, with the risk appetite authorised for each
objective. The heatmap is a 5 × 5 of residual probability and impact; selecting
a cell filters the register to it.

![Risk heatmap: residual probability against impact, with the count and IDs of the risks in each cell](docs/media/tour/risk-heatmap.jpg)

![The risks page: early warning register, authorised risk appetite and the filters for the register](docs/media/tour/risks.jpg)

*Find a risk* looks through every word of a record. Overdue treatments and early
warning actions are marked against the data date.

### Change control

Only beneficial or necessary changes reach the baseline. Each request moves
through recorded, impact assessed, decided and baseline updated, and the page
warns when approved changes have not yet been put into the baseline.

![Change control: requests in four stages, totals for pending decisions and cost, and a warning that two approved changes worth £77,000 are not in the baseline](docs/media/tour/change-control.jpg)

The original baseline and past performance never change; only implemented
changes may explain the active baseline, and the reconciliation shows it:

![Original-to-current baseline reconciliation: original £2,400,000, implemented change £0, expected current £2,400,000, reconciled](docs/media/tour/baseline-reconciliation.jpg)

### Weekly report

The management report is built from the same facts as the screens. The author
writes the narrative, decisions required and next-period focus, then publishes
an immutable revision.

![Weekly management report: report author, management summary, decisions required and next-period focus, with Save current draft and Publish immutable revision](docs/media/tour/weekly-report.jpg)

Publishing stays locked while anything needed for a defensible report is
missing, and the report says exactly what:

![Publication controls need attention: five variance analyses required, a baseline version mismatch, two decisions without authority and six incomplete change records](docs/media/tour/publication-controls.jpg)

### Import data

Two CSV files, a schedule and a periodic performance file, go through four
steps: select, validate, confirm, commit. Blank templates can be downloaded
from the page.

![Import and data quality: the four steps, the two files and the template downloads](docs/media/tour/import.jpg)

### Settings and backup

Local storage use, a request for persistent storage, a versioned JSON backup and
a validated restore that creates a new generation instead of overwriting the current one.

![Settings and data: storage usage, persistence, active generation and schema, download a versioned backup and restore from a backup](docs/media/tour/settings.jpg)

The page says when there are changes that no backup contains yet. Forms, drafts
and reports ask before typed changes are lost.

### On a phone

<img src="docs/media/tour/phone.jpg" width="300" alt="The weekly position on a 390-pixel-wide phone: the delivery-confidence scale with Amber selected, the reason for the rating and the start of the decisions needed">

On a phone the weekly position becomes one column: the judgement and the
decisions first, then the evidence. The layout reflows down to 320 px wide,
and wide tables scroll inside their own box. The browser journeys include a
390 × 844 phone run that loads a full project and checks every page at 390,
360 and 320 px.


## Demo

[`docs/media/demo-v2.mp4`](docs/media/demo-v2.mp4) (83 seconds, captioned) walks
through the public demo build of the current version. It is recorded with
Playwright from a script, so it can be made again after the next redesign.

The first walkthrough, of version 0.1.0 before the redesign, is still attached
to the [v0.1.0 release](https://github.com/alexwang-engineering/project-controls-dashboard/releases/tag/v0.1.0)
([direct download](https://github.com/alexwang-engineering/project-controls-dashboard/releases/download/v0.1.0/pcd-demo.mp4)).

## Case study

**Problem.** Project controls staff assemble a defensible weekly management
position from disconnected schedule, cost, milestone, risk and change inputs.
That report is often a spreadsheet exercise: the figures are hard to audit, easy
to overwrite, and detached from the evidence meant to justify them.

**Approach.** This application treats the management report as a governed
artefact rather than a presentation. Earned-value figures are computed in a pure
domain layer with no dependence on React, storage, network state or browser
time, so every KPI is reproducible from its inputs. Registers persist as
immutable Dexie revisions behind a current-head pointer; stale writers are
rejected and authorised baseline facts cannot be silently rewritten. Weekly
publication is gated — unresolved schedule logic, incomplete risk recovery, or a
rewritten historical PV, EV or AC value block it.

**Deliberate constraints.**

- **Local-first, no telemetry.** No analytics or remote API path; automated
  browser journeys fail on any unexpected external request. Data stays on the
  device.
- **Empty on first launch.** A new install presents no demonstration figures
  dressed up as project data — the starting state is honest.
- **Synthetic fixtures only.** No CV, employer, client or confidential project
  data lives in the repository.

**What it demonstrates.** Beyond the React and TypeScript build, it shows
controls-domain judgement: separating calculation from presentation, designing
for auditability and evidence, and encoding governance rules — baseline
integrity, a change-control state machine, escalation versus authorised
acceptance — as software the tool will not let you bypass.

## What is working now

- Responsive, keyboard-accessible application shell and feature navigation.
- A compiled macOS AppKit/WebKit host that opens the dashboard in its own native
  window and owns its localhost-only server lifecycle; it does not launch a web
  browser.
- Decision-first management overview with KPI status, exceptions, and source
  metadata.
- Auditable earned-value calculations for BAC, PV, EV, AC, SV, CV, SPI, CPI,
  WR, three EAC views, ETC, VAC, and TCPI.
- Cumulative planned, earned, and actual curve. Future EV and AC values are not
  presented beyond the current reporting date.
- One global work-package scope across Overview, Schedule & Cost, Milestones,
  Risks and Changes, with scoped calculations, charts, summaries and records.
  Weekly publications and baseline reconciliation remain visibly locked to the
  full project so controlled evidence cannot be accidentally narrowed.
- Source-linked milestone import and refresh with reporting-date-derived status,
  baseline/previous/current movement, exception/next-30 filters, iterative
  predecessor evidence and structured cause/recovery/owner/due/decision fields.
  Adverse records with incomplete recovery or unresolved schedule logic block
  weekly-report publication; the evidence view never claims to calculate CPM.
- Validated add/edit/delete risk input with cause–event–effect statements,
  inherent/residual scoring, trend, combined filters, a selectable accessible
  5 × 5 heatmap, project-configurable objective tolerance with immutable
  authorised history, tested controls, overdue review/action exceptions, and
  evidenced escalation or authorised acceptance.
- Project-bound milestone, risk and change registers now persist as immutable
  Dexie revisions behind a current-head pointer. Stale writers are rejected,
  identical snapshots do not create noise revisions, and legacy flat
  local-storage records migrate only after a successful governed commit.
- A practical native keyboard pass created, saved and edited a complete risk,
  then deliberately triggered and recovered the required-title validation using
  the user's macOS Option+Tab link-focus behaviour without pointer input in the
  register.
- Validated add/edit/delete change input with signed impacts and an
  approved-but-not-baselined integrity warning.
- A controlled change state machine that prevents skipped decisions, locks the
  submitted impact case, retains authority/actor/date/rationale/evidence for
  each transition, and requires rebaseline evidence before implementation.
- Immutable compact evidence for every imported baseline generation, with a
  hard guard against changing authorised schedule/budget facts under a reused
  version and GC-safe original-to-current reconciliation.
- Effective-period before/after comparisons that preserve pre-change variance
  and block weekly-report publication if historical PV, EV or AC was rewritten.
- Route-level code splitting, semantic chart alternatives, reduced-motion and
  forced-colour support.
- Automated calculation, fixture, application, navigation, and accessibility-
  oriented component checks.
- Twenty-seven browser journeys across Chromium, Firefox, WebKit and a dedicated
  390 × 844 Chromium project. They prove the empty input-first launch, all page
  guides, real CSV validation and atomic commit, imported calculations,
  milestone recovery controls, 48 WCAG A/AA axe-scanned states, keyboard/skip/
  focus behaviour, 320 px reflow with WCAG text spacing, 24 px target sizing,
  reduced motion and forced colours in fresh isolated browser contexts.
- A restrictive production content-security policy without `unsafe-eval`, with
  the import worker constrained to same-origin assets and Zod placed in its
  supported CSP-safe jitless mode before schemas load. Every Playwright journey
  fails if the app makes an unexpected HTTP(S) request outside its local test
  origin.
- The native loopback server adds CSP, frame, MIME, referrer, permissions and
  cross-origin isolation headers, disables caching and directory listings, and
  rejects paths that resolve outside the packaged web root. Checked-in native
  server tests exercise those controls over a real ephemeral HTTP listener.
- A high-severity dependency audit runs in the release command and CI;
  Dependabot and CodeQL workflows provide ongoing dependency and static-analysis
  coverage after they run on GitHub.
- Guided schedule/performance CSV import with downloadable blank templates,
  field-level validation, checksum control, explicit registry confirmation, and
  pointer-last atomic persistence.
- A versioned Vite module worker for parsing and validation, with one pure
  processor shared by the explicitly labelled compatibility fallback.
- The complete ASTER import pair: 60 activities, eight schedule milestones and
  960 records spanning 16 weekly periods, all processed through the real import
  pipeline rather than loaded as a shortcut snapshot.
- Explicit additive project-registry revisions with confirmation, compare-and-
  set protection, revision history and mandatory post-update revalidation.
- A shared active-generation boundary that supplies project metadata and
  reconciled performance to the shell, Overview, and Schedule & Cost pages.
- Period/work-package filtering plus cumulative EVM and activity-level source
  trace on Schedule & Cost.
- Three transparent management EAC scenarios: remaining work at budget rate,
  CPI continuation, and CPI × SPI composite continuation. Each exposes its
  formula, assumption, VAC and performance-to-complete consequence.
- A generation-aware variance-analysis workflow with read-only facts, structured
  causes/impacts/actions, draft persistence, explicit ownership, sign-off gates,
  and immutable revision history.
- A deterministic weekly management-report preview that keeps current-period
  and cumulative facts distinct, presents three EAC sensitivities, requires a
  current signed variance analysis for every threshold breach, and separates
  approved-but-unincorporated changes from the active baseline.
- Editable management narrative with one source-bound draft, an exact
  fingerprint over the report calculations and complete source evidence,
  append-only published revisions, stale-generation protection, and a retained
  publication history.
- Accessible HTML is the authoritative report format. The secondary print/PDF
  action is enabled only for a selected persisted publication and therefore
  renders the same approved timestamp, facts and narrative. Publication remains
  disabled while source, variance, baseline, decision-authority or narrative
  controls are incomplete. Cmd/Ctrl+P follows the same boundary: a live preview
  prints only a rejection notice, while the report document is printable only
  when an immutable revision is selected. The packaged macOS app applies the
  same check to both its File-menu `Cmd+P` action and the in-page print button.
- Explicit setup-required screens whenever no validated import is active; the
  Overview, Schedule & Cost and report never substitute demonstration figures.
- A Settings & Data workflow with browser storage health, persistence requests,
  versioned governed-project backup, schema/domain-validated atomic restore,
  and an explicitly confirmed local reset.

Backup format version 2 contains the active imported generation, its confirmed
project registry, the current milestone/risk/change register snapshot and the
authorised risk-appetite history, plus every signed variance-analysis revision
and published weekly-report revision for the project. Restore commits the
dataset and governed records in one outer transaction; a stale register or
conflicting appetite history rolls the whole restore back. Signed and published
revisions are append-only: restore adds the ones this device lacks, skips
identical ones, and refuses the whole backup if a record with the same revision
differs. Each published report is rechecked against its source fingerprint
before anything is written. Backups do not contain older register revisions,
variance-analysis or weekly-report drafts, older manifests, checksum-detection
history, or the rows needed by **Revert to previous**. Keep
the original CSV files and local app data when those records are required. The
backup input limit is 20 MiB; each source CSV remains limited to 5 MiB.

The M1 closure increment was independently reviewed by Hermes and Claude in
isolated checkouts and approved with no blocking findings; the post-review
ratification and process-flag resolution are recorded in
[`M1_CLOSURE_EVIDENCE.md`](docs/M1_CLOSURE_EVIDENCE.md). Controlled register
workflow history and persisted report publication are now implemented. A
selected real-data publication has passed the three-page A4 Chromium layout
check, the live-preview rejection path has been rendered and inspected, and the
complete 1,020-row ASTER journey has produced an inspected four-page immutable
publication. The same full-ASTER revision has passed a practical four-sheet
Firefox preview and visually inspected A4 PDF after engine-specific card and
header corrections. A controlled native project has also passed fail-closed rejection
and a visibly populated three-page WKWebView preview through both the in-page
button and `Cmd+P`; the full-ASTER native repetition remains.
The M2 global-scope increment is recorded in
[`M2_GLOBAL_SCOPE_EVIDENCE.md`](docs/M2_GLOBAL_SCOPE_EVIDENCE.md). The M5
risk-control technical closure and remaining independent assurance are recorded in
[`M5_RISK_CONTROL_EVIDENCE.md`](docs/M5_RISK_CONTROL_EVIDENCE.md).
The completed M4 milestone-control contract and its bounded CPM limitation are
recorded in
[`M4_MILESTONE_CONTROL_EVIDENCE.md`](docs/M4_MILESTONE_CONTROL_EVIDENCE.md).
The repeatable cross-browser critical-flow gate is recorded in
[`M8_BROWSER_JOURNEY_EVIDENCE.md`](docs/M8_BROWSER_JOURNEY_EVIDENCE.md).
The automated accessibility findings, fixes and explicit manual-testing
boundary are recorded in
[`M8_ACCESSIBILITY_EVIDENCE.md`](docs/M8_ACCESSIBILITY_EVIDENCE.md).
The local security/privacy threat model, controls, negative findings and
explicit limitations are recorded in
[`M8_SECURITY_PRIVACY_EVIDENCE.md`](docs/M8_SECURITY_PRIVACY_EVIDENCE.md).
The signed app's route-by-route WKWebView semantic tree, macOS keyboard path,
real CSV picker, malformed-file recovery, guarded native print bridge,
populated immutable-publication preview, bundle/header proof and remaining
manual boundary are recorded in
[`M8_NATIVE_RELEASE_INSPECTION.md`](docs/M8_NATIVE_RELEASE_INSPECTION.md).

## Fixed Week 10 control fixture

| Measure | Expected result |
|---|---:|
| BAC | £2,400,000 |
| PV | £1,500,000 |
| EV | £1,350,000 |
| AC | £1,440,000 |
| SV | -£150,000 |
| CV | -£90,000 |
| SPI | 0.900 |
| CPI | 0.9375 |
| CPI-based EAC | £2,560,000 |
| VAC | -£160,000 |
| TCPI to BAC | 1.09375 |

The tests reproduce these values from the pure calculation library; presentation
rounding is applied only at the UI boundary.

## Run locally

Requirements: Node.js 22.12 or newer and pnpm 11.

```bash
pnpm install
pnpm dev
```

Open `http://127.0.0.1:4173`.

Run the complete quality gate:

```bash
pnpm check
```

This runs linting, strict TypeScript checks, all Vitest tests, and the production
build.

Install the pinned Playwright browser engines once, then run the release gate:

```bash
pnpm exec playwright install chromium firefox webkit
pnpm check:release
```

Playwright starts its own production preview server. Each test receives a new
browser context, so IndexedDB and local storage cannot leak between journeys.
Failure screenshots, video and first-retry traces are written only to ignored
test-artifact directories. The release command also audits dependencies at the
high-severity threshold and starts the real native loopback server for its
header, SPA fallback, traversal and directory-listing tests.

## Architecture

```text
src/
├── app/             routing and shared UI state
├── components/      reusable semantic interface components
├── data/            deterministic calculation fixtures used by automated tests
├── domain/          records, validation, graph rules, calculations and view models
├── features/        import, overview, schedule/cost and management registers
├── repositories/    atomic local generations and active-dataset reads
├── styles/          design tokens and responsive/accessibility rules
└── test/            shared test environment
```

The domain layer does not depend on React, storage, network state, or browser
time. Decimal.js protects calculation precision. Charts supplement rather than
replace semantic tables. The accepted stack decision is recorded in
[`ADR-0001`](docs/architecture-decisions/ADR-0001-frontend-stack.md). The M1
import, validation, worker, and generation-storage contract is recorded in
[`ADR-0002`](docs/architecture-decisions/ADR-0002-m1-import-trust-boundary.md).

## Privacy boundary

The repository fixtures are synthetic. Data you choose in the app is processed
and retained locally on that device; no CV, university, employer, client, or
confidential project data is included in the source repository. A cloud backend
and authentication are outside the portfolio-release scope.

The application has no analytics, telemetry or remote API path. Automated
browser journeys fail on any unexpected external HTTP(S) request. Imported and
user-entered data remain in browser/WebKit local storage until the user resets
it; a downloaded backup leaves that boundary only because the user explicitly
chooses a destination. This local-first design does not claim application-level
encryption at rest: device access, macOS account security and backup handling
remain user responsibilities.

## Delivery baseline

The source of truth is the local, uncommitted
`Project_Controls_Dashboard_Master_Plan.md` Version 1.1, dated 18 July 2026,
with a target portfolio release of 25 September 2026.
Current completion evidence and the next implementation slice are recorded in
[`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md).

## Contributing

Issues and pull requests are welcome. See [`CONTRIBUTING.md`](CONTRIBUTING.md)
for the development setup, the quality gate to run before a PR, the domain-layer
purity boundary, and the commit convention. Participation is governed by the
[Code of Conduct](CODE_OF_CONDUCT.md).

## License

Licensed under the [Apache License 2.0](LICENSE).
