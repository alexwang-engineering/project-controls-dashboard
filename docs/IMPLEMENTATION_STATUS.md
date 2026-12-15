# Implementation status

**Status date:** 21 July 2026
**Baseline:** Master Plan Version 1.1  
**Release target:** 25 September 2026  
**Current increment:** Governed risk appetite and revisioned management registers

**Product engineering:** 100% of the scoped MVP capabilities
**Evidence-weighted release progress:** 94% (88.8 of 94 planned hours)

## Delivered evidence

| Area | Evidence | State |
|---|---|---|
| Application foundation | React 19, TypeScript 7, Vite 8, router, responsive shell | Working |
| Test fixture dataset | 5 WPs, 60 activities, 16 periods, 8 milestones, 12 risks, 6 changes; never shown on a clean production launch | Tested |
| Calculation engine | Fixed Week 10 EVM fixture plus missing/zero/boundary behaviour | Tested |
| Management overview | Active-import KPI cards, decision headline, curve, WP reconciliation, source status and globally scoped exceptions | Working |
| Schedule and cost | Global WP scope, period filter, cumulative EVM, WP reconciliation and activity-level source trace | Working slice |
| Milestones | Source-linked import/refresh, reporting-date-derived six-state status, movement filters, iterative predecessor evidence, logic warnings, structured recovery/decision control and publication gates | Complete technical milestone |
| Risks | Global WP scope, cause–event–effect input, inherent/residual score and trend, project-bound immutable register revisions, authorised appetite history, combined filters, selectable accessible heatmap, control tests, overdue exceptions and escalation/acceptance evidence | Complete technical milestone |
| Changes | Complete impact input, enforced state machine, decision authority/history, retained generation baselines, exact BAC/finish reconciliation, pre/post performance comparison and historical-value publication gate | Working |
| Accessibility | WCAG A/AA axe scans over input-first and active project states in three engines; skip link, visible keyboard focus, valid semantics, named keyboard-scroll tables, text spacing, reduced motion and forced colours; manual assistive-technology review remains | Automated working evidence |
| Responsive layout | Automated all-route 320 px reflow with WCAG text spacing, 390 × 844 overflow/24 px target checks and a reachable mobile milestone editor | Verified |
| Security and privacy | Restrictive CSP without unsafe-eval, CSP-safe schema runtime, loopback response headers, path/listing controls, native regression tests, no-external-request browser diagnostics, dependency audit, Dependabot and CodeQL configuration | Tested local baseline |
| Native release inspection | Signed/exact bundle, readiness-probed cold launch, live headers, all eight input-first routes exposed through WKWebView accessibility, macOS link-focus skip path, real CSV open panel, malformed-file recovery, keyboard-only risk create/edit/required-field recovery, fail-closed print preflight and visible three-page immutable-publication preview | Partial manual evidence |
| Quality gate | Deterministic serial-file Vitest and two-worker Playwright execution; lint, strict application/E2E type check, 316 Vitest tests, 4 native-server tests, 27 browser journeys, dependency audit and production build | Passing |
| Cross-browser journeys | Fresh-context input-first launch, eight page guides, CSV review/registry/atomic commit, calculated KPI evidence, imported-milestone recovery controls, 48 axe-scanned states and an automatic external-network guard in Chromium, Firefox and WebKit | Passing |
| M1 architecture review | Independent Claude review plus accepted import-contract ADR | Complete |
| M1 fixture/parser boundary | 29 checksum-pinned RFC/hostile/limit files, scalar grammars, safe export with explicit trust policy, manual headers | Tested increment |
| M1 row schemas | Branded activities/performance, strict row and cross-field rules, stable machine codes | Tested increment |
| M1 candidate validation | Duplicate keys, registries, cross-file agreement, EV cap, cadence/data date | Tested increment |
| M1 schedule graph | Self/missing links, exact cycle members, lag/open-end/constraint warnings, iterative 10,000-node proof | Tested increment |
| M1 import orchestration | Accepted-row stage isolation, explicit quarantine loop, manifest/count reconciliation | Tested increment |
| M1 generation repository | Pointer-last Dexie commit, active reads, rollback/quota injection, confirmation, duplicate history, revert and GC | Tested increment |
| Baseline evidence repository | Every committed generation retains compact authorised-definition and period evidence; reused versions cannot change schedule/budget facts and GC never removes snapshots | Tested increment |
| M1 import interface | Guided manual two-file selection, blank header templates, validation evidence, first-registry/repeated-checksum confirmation and atomic receipt | Working |
| M1 worker boundary | Versioned module-worker protocol and structurally identical pure fallback result | Tested |
| M1 complete import pair | 60 activities, 8 schedule milestones and 960 performance rows across 16 periods | Tested |
| M1 performance | 1,000 activities plus their performance rows processed in 41 ms on the development machine; gate is under 2 seconds | Passing |
| M1 registry evolution | Additive-only revisions, explicit confirmation, CAS transaction, history and automatic revalidation | Tested |
| M1 closure evidence | Hermes and Claude approved `ce27219..2c858c4` in isolated checkouts; the post-review ratification resolves both process flags and the live packaged app accepted 1,020 rows | Complete |
| Active-data integration | One shared dataset boundary refreshes after commit and supplies the shell, Overview and Schedule & Cost | Working |
| EAC sensitivity | Budget-rate, CPI-continuation and CPI × SPI scenarios expose formulas, assumptions, VAC and TCPI consequences | Tested working slice |
| Variance analysis | Generation-aware draft, structured impacts/actions, ownership, sign-off validation and immutable revisions | Tested working slice |
| Weekly management report | Deterministic reconciliation, editable narrative, exact source fingerprint, source-bound draft, append-only revisions, exact selected-revision narrative display, rollback/race evidence, OS-print provenance guard and inspected four-page A4 full-ASTER publication PDFs in Chromium and practical Firefox | Working slice |
| Backup and recovery | Version 2 governed-project JSON, legacy v1 read support, strict schema/domain preview and atomic dataset/register/appetite restore | Tested |
| Storage settings | Usage/quota status, persistence request, lifecycle history and explicitly confirmed local reset | Working |
| Desktop review build | Signed native AppKit/WebKit macOS window, readiness-probed app-owned private server, SPA route fallback and repeatable packaging command | Verified |

## Milestone position against the accepted plan

| Milestone | Target | Current evidence | Remaining gate work |
|---|---:|---|---|
| M0 — Specification and architecture | 22 Jul | Master plan, two ADRs, data dictionary, stack, fixed fixture, independent M1 review | Record remaining governance registers and formal gate decision |
| M1 — Foundation and import | 31 Jul | Worker/fallback validation, complete ASTER pair, controlled registry revisions, atomic generations and recovery | Closed 19 Jul: independent review approved and live module worker confirmed |
| M2 — Overview | 9 Aug | Global WP scope across Overview calculations/chart, Schedule & Cost and matching milestone/risk/change records; full-project publication/baseline boundary; active-generation source trace and setup-required state | Error browser QA and research round |
| M3 — Variance engine | 16 Aug | Core formulas, precision, thresholds, three EAC scenarios, imported aggregation, cumulative trace, signed variance-analysis revisions and weekly-report reconciliation | Independent M3 calculation/closure review |
| M4 — Milestones | 20 Aug | All MIL-001–009 controls: schedule mapping/refresh, six derived statuses, variance/movement, exception/next-30 filters, predecessor evidence/warnings, structured recovery and report gates | Technical exit criteria complete; evidence retained for release review |
| M5 — Risks | 28 Aug | Project-bound immutable register revisions, cause–event–effect CRUD, inherent/residual comparison and trend, AND filters, selectable heatmap, authorised appetite revisions, governed backup, control evidence, overdue exceptions and controlled escalation/acceptance | Technical scope complete; independent review and moderated usability remain release evidence |
| M6 — Changes | 4 Sep | Complete impact case, enforced transitions, immutable decisions, retained original/current baselines, cost/schedule reconciliation, effective-period comparison and preserved historical variance | Technical exit criteria complete; closure evidence is retained for release review |
| M7 — Weekly report | 13 Sep | Deterministic builder, source-bound narrative, immutable revisions, active-pointer CAS, exact stored-snapshot rendering, live-print rejection and inspected four-page A4 publications from the complete 1,020-row ASTER journey in Chromium and practical Firefox | Full-ASTER WKWebView print check and fewer-than-five-actions usability evidence |
| M8 — Release gate | 25 Sep | Repeatable native build plus 27 isolated browser runs, 48 axe-scanned states, accessibility/responsive preferences, CSP/external-network checks, native-server tests, readiness-probed cold launch, eight-route WKWebView inspection, native malformed-file recovery, keyboard-only risk creation/edit/error recovery and gated populated print preview | VoiceOver, full-ASTER native print repetition, moderated research and portfolio assets |

## Next implementation slice

1. Complete VoiceOver, recording exact announcements and outcomes.
2. Run the M2 moderated comprehension study and record the findings.
3. Repeat native WKWebView print preview against the approved full-ASTER
   publication; practical Firefox evidence is complete.
4. Evaluate project-calendar definitions as a post-MVP enhancement so schedule-
   change reconciliation can move from explicit calendar-day arithmetic to
   source working days without overstating the current calculation basis.
5. Complete the independent M3/M5 closure reviews without changing the verified product data boundary.

## Known limitations

- Backup version 2 includes the current milestone/risk/change snapshot,
  appetite history, signed variance-analysis revisions and published report
  revisions, but not older register revisions, drafts or the full
  multi-generation baseline evidence ledger. A published report's narrative is
  outside its source fingerprint, so restore cannot detect a hand-edited
  narrative in a backup file.
- Milestone dependency evidence deliberately does not claim CPM or
  critical-path status because total float and working-time definitions are not
  imported. Baseline finish reconciliation currently treats entered
  schedule-impact days as calendar days because the
  imported calendar registry identifies calendars but does not define working
  time.
- Weekly reporting now persists editable source-bound drafts and append-only
  publications; both the UI and OS print path limit report output to a selected
  stored revision. Four-page full-ASTER Chromium and practical Firefox PDFs are
  approved, while the full-ASTER WKWebView repetition remains. Signed variance
  analyses and published report revisions are carried in governed-project JSON
  backups and restored append-only; drafts are not. Variance sign-off is not yet linked to approved baseline revisions.
- Automated browser QA covers the input-first, controlled-import and imported-
  milestone journeys and automatically detectable WCAG A/AA issues in Chromium,
  Firefox and WebKit, plus 320/390 px layout and target checks. Automated scans
  cannot prove WCAG conformance. The signed WKWebView now has a route/semantic/
  keyboard, file-recovery, register create/edit/error-recovery and controlled-
  publication print check, but actual VoiceOver announcements still require
  manual release inspection; the native preview must also be repeated with full
  ASTER. Variance-analysis and report drafts remain outside the governed-project
  JSON backup.
- The web entry point enforces CSP from a meta policy and the packaged native
  server adds header-only controls such as `frame-ancestors`. Runtime chart
  layout still requires CSP `style-src 'unsafe-inline'`; script evaluation is
  not allowed. CodeQL and Dependabot are configured but their remote GitHub
  results must be reviewed after the workflows run. Local application data is
  not encrypted by a separate app-managed key.

## Verification command

```bash
pnpm check
```

The release gate adds the four-project browser matrix:

```bash
pnpm check:release
```
