# Changelog

All notable changes to this project are documented in this file. The format is
based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Public demo build (`VITE_PUBLIC_DEMO=true`) published to GitHub Pages: the
  empty overview offers one click to load the synthetic Aster Depot project
  through the normal validate-and-commit import. The product build is
  unchanged and still opens empty (#21).
- Share-card tags and picture for the public demo page (#28).
- A captioned 83-second walkthrough of the current version
  (`docs/media/demo-v2.mp4`) and the Playwright script that records it
  (`scripts/record-demo.mjs`).

### Changed

- Project panel redesigned from published guidance: APM, GovS 002 v2.1, the
  IPA delivery confidence guide, PMI earned value guidance, NEC4 clause 15
  and Few (2004); see "What it follows" in the README (#24).
- Phone layout: navigation is one scrolling row so pages start on the first
  screen (#26), the weekly position shows again at 390 px and pages no longer
  scroll sideways (#29).
- Browser routing moved to the consolidated `react-router` package (#9).
- CI: Actions moved to current majors, including `configure-pages` v6 on
  Node 24 (#1, #2, #3, #27); pinned security audit and CI reliability fixes
  (#5, #8).

### Fixed

- Import worker rejects messages that carry a document origin, checked before
  the payload is read (CodeQL `js/missing-origin-check`) (#11).
- Overdue risk treatments and reviews are flagged against the date of the
  imported data; before, they never were.
- A register form shows the record that was chosen, comes into view when it
  opens, and a failed save is reported on every page.
- Key date totals and the slip chart follow the work package scope.
- Each page starts at its top with its own tab title; an unknown address and a
  page that cannot be drawn are explained instead of left blank.
- No page asks for an import while the saved project is still opening.
- No "-£0", and work exactly on plan is described as such.
- New records get the next free number, and forms offer the project's own work
  packages.
- Key dates are listed in date order, and overdue early warning actions come
  first.
- An early warning can be revised, and one removed by mistake can be put back
  before the register is issued.
- The weekly position keeps coming key dates in view, says how many rows it does
  not show, and lists earlier delivery confidence assessments.
- Counts of one are written in the singular, and the page says correctly what a
  backup contains.
- Forms, drafts and the weekly report ask before typed changes are lost.
- The risk, key date and change registers can be downloaded as CSV, and a risk
  can be found by any word in its record.
- A corrected CSV file can be chosen again under the same name, and a finished
  import leads on to the weekly position.
- Each decision on the weekly position opens the page behind it and is marked
  when overdue; the report says what is missing before it can be published and
  writes statuses in plain words.
- The unused chart library was removed, which also removes its known
  vulnerability; the test-only parse5 was updated for the same reason.
- Settings says when there are changes that no backup contains, and a restore
  preview lists assessments and early warnings.
- Change requests and key dates can be searched; overdue treatments and
  decisions are marked in the tables.
- Escape closes a register form, asking first when something was typed.
- An index printed as 1.000 is no longer marked adverse, and the key date chart
  stays readable on a phone.
- Forms offer owners and categories already used, and an empty register leads
  back to the whole project.
- Early warnings can be downloaded as CSV, a failed save is shown as an error,
  and overdue recovery actions are marked.
- The weekly position can be copied as text for a message.
- Failed GitHub Pages deployments are retried once after 60 seconds (#25).

### Security

- React Router 8.3.0, zod and Vite updated to patched versions (#9, #22);
  Vitest 4.1.12 clears three moderate advisories (#23); dependency refreshes
  (#10, #25).

## [0.1.0] - 2026-07-22

Initial public release — a tested local-first slice of the Version 1.1 master
plan.

### Added

- Earned-value calculation engine (BAC, PV, EV, AC, SV, CV, SPI, CPI, three EAC
  views, ETC, VAC, TCPI) in a pure domain layer independent of React, storage,
  network state and browser time.
- Guided schedule/performance CSV import with field-level validation, checksum
  control, an isolated module worker, explicit registry confirmation, and
  pointer-last atomic persistence.
- Milestone, risk and change registers persisted as immutable Dexie revisions
  behind a current-head pointer, with stale-writer rejection and mandatory
  post-update revalidation.
- Controlled change-control state machine with an approved-but-not-baselined
  integrity guard, and a selectable 5×5 risk heatmap with immutable authorised
  risk-appetite history.
- Deterministic weekly management report with publication gating — unresolved
  schedule logic, incomplete recovery, or a rewritten historical PV/EV/AC value
  block publication — plus append-only published revisions and an exact source
  fingerprint.
- Accessible HTML as the authoritative report format, with a guarded print/PDF
  path enabled only for a selected persisted publication.
- Compiled macOS AppKit/WebKit host with a hardened `127.0.0.1`-only server and
  checked-in native server tests.
- Twenty-seven cross-browser Playwright journeys (Chromium, Firefox, WebKit and
  a 390×844 mobile project) covering empty first-run, imported calculations,
  milestone recovery, WCAG A/AA axe scans, keyboard/skip/focus, reflow and
  reduced-motion states.
- Restrictive production CSP without `unsafe-eval`; Dependabot and CodeQL
  workflows.
- Apache-2.0 license, plus a case study and a 70-second demo video in the
  README.

[Unreleased]: https://github.com/alexwang-engineering/project-controls-dashboard/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/alexwang-engineering/project-controls-dashboard/releases/tag/v0.1.0
