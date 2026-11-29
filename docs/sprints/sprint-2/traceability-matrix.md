# Requirements → Feature → Test → Result Traceability Matrix

**Version:** v1.3 — 30 พ.ย. 2026 · ทีม TH-040 Pun&Ice; candidate evidence update (v1.1 = staging baseline, see history below)<br>
**Baseline ที่วัด:** release candidate PR #79 application source `8b0acdf971d5058ae4d19631a0d9950e9fd33e74`; candidate docs include plan v2.8. The evidence below records the CI-tested head `850812d0e356ad21ad4c5210b9fd0ae342755c6f`; this matrix is a later docs-only update, so fresh CI must pass on the resulting PR head before release.<br>
**หลักฐานการรัน:** CI [run 46315982956](https://github.com/Davidice23/event-registration-attendance/actions/runs/46315982956), event `pull_request`, รันกับ head `850812d0e356ad21ad4c5210b9fd0ae342755c6f` ผ่าน synthetic merge ref `fa5c2b9efa27e510ad44466dda1c7b67bb6118a1` (candidate application SHA `8b0acdf` + base `fb8fea2` + docs-only commits). ผล: safety 7, client unit 64/64, server unit 79/79, PostgreSQL integration 69/69, Playwright E2E 23/23, build, Prisma validation, deployment-helper tests และ Docker build ผ่าน. **Test cases: failed 0, skipped 0**; 1 workflow step `Note when no Dockerfile exists yet` skipped ตามเงื่อนไขเพราะมี Dockerfile (ไม่ใช่ test case). นี่คือ automated CI candidate evidence; ไม่ใช่ GCP/deployed verification.<br>
**Release:** ยัง**ไม่มี** release บน `main` สำหรับ Sprint 2–3 (`main` = Lab 7 `fb8fea2`, revision `00008-4vs`). PR #79 ยังเปิดและรอ manual QA, final post-QA traceability refresh และ approval; แถว PASS ด้านล่างหมายถึง automated test result บน PR candidate เท่านั้น ไม่ใช่การยอมรับหรือการปล่อย production.

**ความหมายของคอลัมน์ผล:** **PASS** = automated test ที่ระบุผ่านใน candidate CI ข้างต้น · **PARTIAL** = ส่วน automated ผ่าน แต่ยังมี gap ตามคอลัมน์ Gap · **PLANNED** = ยังไม่มีผล · **NOT IMPLEMENTED** = ยังไม่มีโค้ด. **Manual QA ทุกข้อยังไม่ได้ทำ** จึงไม่มีแถวใดที่อ้างว่า manual ผ่าน.

แหล่งข้อกำหนด: [S1-01 v0.5](../sprint-1/s1-01-product-scope-and-baseline.md) §3, [Sprint 1 Feature Contracts & STS](../sprint-1/s1-02-feature-contracts-and-sts.md), [สัญญา F-05/F-06 v1.0](f05-f06-contract-proposal.md) §4–§5, [สัญญา F-07/F-08 v1.0](../sprint-3/f07-f08-contract.md) §6, [System-Level SDS v0.5](../sprint-1/s1-02-system-level-sds.md), [แผน Sprint 3 v2.8](../sprint-3/plan.md)

## 1. Requirement-level matrix

| Requirement | Feature / Sprint | AC | STS (planned) | Actual test (file → test) | Result @ candidate `8b0acdf` (CI #46315982956) | Gap |
|---|---|---|---|---|---|---|
| FR-01 Login/logout/current user | F-01 / 1 | AC-01, AC-02, AC-03 | T-01, T-02, T-03, T-13 | `server/src/auth.integration.test.ts` (login Organizer/Participant, `/me`, replace session, identical 401, expired session, logout + replay, Origin/media type); `e2e/registration.spec.ts` T-13 | PASS | — |
| FR-02 Publish & discover | F-02 / 1 | AC-04, AC-05, AC-06, AC-13 | T-04, T-05, T-05b, T-06, T-06b | `server/src/events.integration.test.ts` T-04, T-05, T-06, T-06b; `server/src/events/service.test.ts` T-05b; `e2e/registration.spec.ts` AC-13 | PASS | — |
| FR-03 Register & my registrations (ACTIVE-only "registered" since Sprint 2) | F-03 / 1, F-05 / 2 | AC-07, AC-10, S2-AC02, S2-AC06 | T-07, T-10, T-12, S2-T04, S2-T12 | `server/src/registrations.integration.test.ts` T-07, T-10, T-12, S2-T01/T02/T04, S2-T12, "registration vs cancellation on the Event lock" ×2 (#73); `client/src/api/registrations.test.ts` (`hasActiveRegistration`); `client/src/ui/MyRegistrations.test.ts` | PASS | — (v1.0: PARTIAL — register vs cancel race; ปิดด้วย #73) |
| FR-04 Organizer roster (ACTIVE only since Sprint 2; `checkedInAt` since Sprint 3) | F-04 / 1, F-05 / 2, F-07 / 3 | AC-11, AC-12, S2-AC06, S3-AC01 | T-11, T-13, T-14, S2-T01, S3-T02 | `server/src/events.integration.test.ts` T-11 ×2 (key list revised for F-07 baseline change in #69); `server/src/events/roster.test.ts`; `registrations.integration.test.ts` S2-T01/T02/T04; `check-in-f07.integration.test.ts` S3-T02; `e2e/registration.spec.ts` T-13, T-14 | PASS | — |
| FR-05 Cancel own registration | F-05 / 2 | S2-AC01, S2-AC05, S2-AC06 | S2-T01–T05, S2-T11 | `registrations.integration.test.ts` S2-T01/T02/T04, S2-T05 (cancellation ×4), "cancellation keeps foreign/missing IDs indistinguishable…", "cancellation preserves auth/role before UUID validation"; `client/src/api/cancellation.test.ts`; `e2e/cancellation.spec.ts` (6 tests) | PARTIAL | S2-T11 manual keyboard/mobile QA **not run** |
| FR-06 Deadline & capacity management | F-06 / 2 | S2-AC03, S2-AC04, S2-AC05 | S2-T05–T09, S2-T11 | `server/src/events/deadline-capacity.test.ts` (24 unit); `server/src/events-f06.integration.test.ts` (8: S2-T06 ×3, S2-T07 ×4, S2-T08); `client/src/ui/EventSettingsForm.test.ts`; `e2e/event-settings.spec.ts` (2) | PARTIAL | screen-reader QA **not run** |
| FR-07 Check-in | F-07 / 3 | S3-AC01, S3-AC02, S3-AC03, S3-AC05 | S3-T01–T08, S3-T12 | `server/src/check-in-f07.integration.test.ts` S3-T01–T05, S3-T07, S3-T08 ×2; `server/src/f07-migration.integration.test.ts` S3-T12; `client/src/api/check-in.test.ts`; `e2e/check-in.spec.ts` S3-T06 ×3 | PARTIAL | S3-T06 manual screen-reader QA **not run** |
| FR-08 Attendance summary | F-08 / 3 | S3-AC04, S3-AC05 | S3-T09–T11 | `server/src/attendance-summary-f08.integration.test.ts` S3-T09, S3-T10, S3-T11; `client/src/api/attendance-summary.test.ts`; `e2e/attendance-summary-f08.spec.ts` | PARTIAL | screen-reader QA **not run** |
| BR-01 Capacity integer > 0 | F-02 / 1, F-06 / 2 | AC-05, S2-AC04 | T-05, T-06, S2-T06 | `events/service.test.ts` capacity cases; `events.integration.test.ts` T-05; `deadline-capacity.test.ts` "rejects capacity …" | PASS | — |
| BR-02 ≤ 1 ACTIVE per participant/event | F-03 / 1, F-05 / 2 | AC-08, S2-AC02 | T-08, S2-T04, S2-T10 | `registrations.integration.test.ts` T-08 (sequential + concurrent), S2-T10 (partial unique, P2002 classification), register vs cancel case (b) "A re-registers while cancelling" (#73); `f05-migration.integration.test.ts` (`pg_index`) | PASS | — |
| BR-03 ACTIVE ≤ capacity under concurrency | F-03 / 1, F-05/F-06 / 2 | AC-09, S2-AC02, S2-AC04 | T-09, S2-T09 + 2 pairs | `registrations.integration.test.ts` T-09 (last seat), S2-T09 (register vs reduce, #63), "cancellation and capacity reduction contend…" (#64), "registration vs cancellation on the Event lock" ×2 (#73) | PASS | — (v1.0: PARTIAL; ครบสามคู่ด้วย #73) |
| BR-04 Identity/role/ownership from server session | F-01–F-08 | AC-06, AC-10, AC-12, S2-AC05, S3-AC03, S3-AC04 | T-06, T-10, T-11, T-14, S2-T03, S2-T08, S3-T04, S3-T05, S3-T10 | `events.integration.test.ts` T-06, T-11; `registrations.integration.test.ts` T-10, cancellation no-leak + auth order; `events-f06.integration.test.ts` S2-T08; `check-in-f07.integration.test.ts` S3-T04, S3-T05; `attendance-summary-f08.integration.test.ts` S3-T10 | PASS | — |
| BR-05 Cutoff `registrationClosesAt ?? startsAt`; cancel/re-register; capacity ≥ ACTIVE | F-05/F-06 / 2 | S2-AC01–S2-AC04 | S2-T05, S2-T06, S2-T07 | `registrations.integration.test.ts` S2-T05 (fallback/explicit × register/cancel, ±1 ms); `deadline-capacity.test.ts`; `events-f06.integration.test.ts` | PASS | — |
| BR-06 Publish ≥ 24 h ahead | F-02 / Lab 7 | AC-13, S2-AC07 | T-05b, T-06b, S2-T12 | `events/service.test.ts` T-05b; `events.integration.test.ts` T-06b; `deadline-capacity.test.ts` S2-AC07; `e2e/registration.spec.ts` AC-13 | PASS | — |
| BR-07 Check-in only ACTIVE, at/after `startsAt`, idempotent, no undo; CANCELLED never checked in | F-07 / 3 | S3-AC01, S3-AC02, S3-AC03 | S3-T01, S3-T03, S3-T05, S3-T07, S3-T08, S3-T12 | `check-in-f07.integration.test.ts` S3-T01 (startsAt − 1 ms → 409, startsAt → 200), S3-T03, S3-T05, S3-T07, S3-T08 ×2 (both lock orders + no checked-in CANCELLED); `f07-migration.integration.test.ts` S3-T12 (CHECK rejects CANCELLED + checkedInAt) | PASS | — |
| NFR-01 Persistence across restart; migration keeps data | F-02–F-07 | AC-07, S2-AC06, S3-AC01, S3-AC05 | T-12, S2-T10, S3-T02, S3-T12 | `registrations.integration.test.ts` T-12, S2-T01/T02/T04 (restart read-back); `f05-migration.integration.test.ts`; `f07-migration.integration.test.ts`; `check-in-f07.integration.test.ts` S3-T02; `e2e/check-in.spec.ts` (reload) | PARTIAL | persistence **after a GCP deploy of Sprint 2–3 not run** (candidate not deployed) |
| NFR-02 No data leak on unauthorized requests | F-01–F-08 | AC-12, S2-AC05, S3-AC03, S3-AC04 | T-02, T-11, S2-T03, S2-T08, S3-T04, S3-T05, S3-T10 | `auth.integration.test.ts` (anonymous GET without leaking state); `events.integration.test.ts` T-11 AC-12; cancellation no-leak (`toEqual` on body); `events-f06.integration.test.ts` S2-T08; `check-in-f07.integration.test.ts` S3-T04/T05 (other owner = missing, `no-store`); `attendance-summary-f08.integration.test.ts` S3-T10 (`no-store` on every response) | PASS | — |

## 2. Sprint 2 acceptance criteria

| AC | Requirement | STS | Implemented (PR → staging) | Executed / Result | Gap |
|---|---|---|---|---|---|
| S2-AC01 cancel own, frees seat once, keeps history | FR-05 | S2-T01–T04, S2-T11 | #59 `0cbfe97`, #61 `0567c10` | PASS (integration + E2E) | manual QA |
| S2-AC02 re-register, never two ACTIVE, never over capacity | FR-03, BR-02, BR-03 | S2-T04, S2-T07, S2-T09, S2-T10, S2-T12 | #59, #60 `5f3f92e`, #63 `6c0ace9`, #64 `14206fb`, #73 `fcaf35c` | PASS — สมัครใหม่ได้ ID ใหม่ (S2-T04), partial unique (S2-T10), concurrency ครบสามคู่ (#63, #64, #73) | — |
| S2-AC03 cutoff by server time; reopen/clear | FR-06, BR-05 | S2-T05–T07 | #59, #60, #62 `e49d97e` | PASS | — |
| S2-AC04 PATCH only allowed fields, atomic, capacity ≥ ACTIVE | FR-06 | S2-T06, S2-T07, S2-T09 | #60, #62, #63, #64 | PASS | — |
| S2-AC05 backend ownership, 404 no-leak | BR-04, NFR-02 | S2-T03, S2-T08 | #59, #60 | PASS | — |
| S2-AC06 reads show status/time/counts; history own; roster ACTIVE | FR-03, FR-05, NFR-01 | S2-T01, S2-T04, S2-T10–T12 | #59, #60, #61, #62 | PARTIAL | manual QA (keyboard/mobile F-05; screen reader F-06) |
| S2-AC07 BR-06 and Sprint 1 still work | BR-06 + Sprint 1 | S2-T12 | regression on every PR | PASS (full suite in run 46303942738) | no deployed regression |

## 3. Sprint 2 STS → actual test

| STS | Level | Actual test | Result |
|---|---|---|---|
| S2-T01 | API/DB | `registrations.integration.test.ts` "S2-T01/T02/T04: cancellation frees a seat…" | PASS |
| S2-T02 | API/DB | same test (already-cancelled ID → 409, new ID untouched) | PASS |
| S2-T03 | API/DB | "cancellation keeps foreign/missing IDs indistinguishable…", "cancellation preserves auth/role before UUID validation" | PASS |
| S2-T04 | API/DB | "S2-T01/T02/T04 …" (new ID on re-register, history kept) | PASS |
| S2-T05 | unit + API/DB | `registrations.integration.test.ts` S2-T05 ×4 (register/cancel × fallback/explicit, before/at/after) | PASS |
| S2-T06 | unit + API/DB | `deadline-capacity.test.ts`; `events-f06.integration.test.ts` S2-T06 ×3 | PASS |
| S2-T07 | API/DB | `events-f06.integration.test.ts` S2-T07 ×4 (equal/below ACTIVE, CANCELLED ignored, atomic, EVENT_STARTED) | PASS |
| S2-T08 | API/DB | `events-f06.integration.test.ts` S2-T08 | PASS |
| S2-T09 | PostgreSQL concurrency | register vs reduce (#63), cancel vs reduce (#64), register vs cancel ×2 (#73) — all prove both waiters block on the Event lock | PASS |
| S2-T10 | migration/DB | `f05-migration.integration.test.ts`; `registrations.integration.test.ts` S2-T10 | PASS |
| S2-T11 | UI/E2E + manual | `e2e/cancellation.spec.ts` (6), `e2e/event-settings.spec.ts` (2); **manual QA not run** | PARTIAL |
| S2-T12 | regression | `registrations.integration.test.ts` S2-T12 + full Sprint 1 suite | PASS |

## 4. Sprint 3 acceptance criteria

| AC | Requirement | STS | Implemented (PR → staging) | Executed / Result | Gap |
|---|---|---|---|---|---|
| S3-AC01 owner checks in ACTIVE at/after startsAt; read back after reload/restart | FR-07, BR-07, NFR-01 | S3-T01, S3-T02, S3-T06 | #69 `0417d2e`, #70 `e0886f5` | PARTIAL — S3-T01, S3-T02, S3-T06 automated PASS | S3-T06 manual screen reader |
| S3-AC02 repeat/concurrent check-in keeps one time | FR-07, BR-07 | S3-T03, S3-T07 | #69, #70 | PASS | — |
| S3-AC03 auth/role/owner/registration mismatch, CANCELLED, bad body rejected without leak or write | FR-07, BR-04, NFR-02 | S3-T04, S3-T05, S3-T08 | #69, #70 | PASS | — |
| S3-AC04 summary counts ACTIVE only, matches data, zero for empty, no leak | FR-08, NFR-02 | S3-T09, S3-T10, S3-T11 | #71 `50797b9` | PASS — S3-T11 invariant `active = checkedIn + notCheckedIn` holds by construction (single-statement snapshot); the test checks bounds and final DB match | screen-reader QA of the summary |
| S3-AC05 migration keeps data/constraints; Sprint 1–2 no regression | FR-07, FR-08, BR-02–BR-06 | S3-T12, S3-T13 | #69 (migration) | PARTIAL — S3-T12 PASS; S3-T13 full automated suite PASS on PR #79 run 46315982956 | **No post-deploy GCP regression/persistence result yet** |

## 5. Sprint 3 STS → actual test

| STS | Level | Actual test | Result |
|---|---|---|---|
| S3-T01 | API/DB | `check-in-f07.integration.test.ts` "S3-T01 / S3-AC01: … refused 1 ms before startsAt and accepted exactly at startsAt" | PASS |
| S3-T02 | API/DB | "S3-T02 / S3-AC01: the roster shows checkedInAt …" | PASS |
| S3-T03 | API/DB | "S3-T03 / S3-AC02: a repeated check-in returns 200 with the original time …" | PASS |
| S3-T04 | API/DB | "S3-T04 / S3-AC03: auth, role and ownership …" (incl. `no-store`) | PASS |
| S3-T05 | API/DB | "S3-T05 / S3-AC03: missing, other-event and CANCELLED registrations get the same 404 …" | PASS |
| S3-T06 | UI/E2E + manual | `e2e/check-in.spec.ts` ×3 (keyboard check-in + reload at 375px, EVENT_NOT_STARTED, 503 not retried); **manual screen reader not run** | PARTIAL |
| S3-T07 | PostgreSQL concurrency | "S3-T07 / S3-AC02: two concurrent check-ins … single checkedInAt" | PASS |
| S3-T08 | PostgreSQL concurrency | "S3-T08 / S3-AC03: check-in vs cancellation …" ×2 (released at / 1 ms before startsAt; every lock order allowed by the contract) | PASS |
| S3-T09 | API/DB | `attendance-summary-f08.integration.test.ts` S3-T09 (0/0/0 then 3/2/1, CANCELLED excluded) | PASS |
| S3-T10 | API/DB | S3-T10 (401/403/400/400/404, other owner = missing, `no-store` everywhere) | PASS |
| S3-T11 | PostgreSQL concurrency | S3-T11 (24 reads during 8 check-ins; bounds + final DB match) | PASS |
| S3-T12 | migration | `f07-migration.integration.test.ts` S3-T12 | PASS |
| S3-T13 | regression on candidate | Full CI on PR #79: safety 7, client unit 64, server unit 79, PostgreSQL integration 69, Playwright E2E 23; run 46315982956, event `pull_request`, synthetic merge ref `fa5c2b9` | PASS — automated candidate regression; not GCP/deployed |

## 6. TDD and review chain (selected)

"AI-assisted" means the review text was drafted with an AI assistant and posted by the named human reviewer. #70 and #71 state this in the review itself; for #59 and #61 it is recorded here by the reviewer (Khawpun124). Other reviews are listed as posted, without a claim either way. "Approve (no text)" means the approval carried no written review body.

| Feature | Issue | Commits | Review | Staging merge |
|---|---|---|---|---|
| F-05 server | #55 | RED `089bd66` → GREEN `fbe3531` → fix `fb2d52e` | #59 Request changes → Approve (Khawpun124, AI-assisted) | `0cbfe97` |
| F-05 UI | #55 | `b92833a` → fixes `5b602b9`, `4060b47` | #61 Request changes → Approve (Khawpun124, AI-assisted) | `0567c10` |
| F-06 server | #56 | RED `801bfe2` (CI 24 failed) → GREEN `c053dd1` → `0bd596f` | #60 Approve (Davidice23, no text) | `5f3f92e` |
| F-06 UI | #56 | `4a74fc9` → fixes `00b1d84`, `c369a7f` | #62 comments → fixes → Approve (Davidice23) | `e49d97e` |
| S2-T09 | #56 | `c6d72a7` → fix `5385687` | #63 comment → fix → Approve (Davidice23) | `6c0ace9` |
| Cancel vs capacity | #55/#56 | `66751b8` | #64 Approve (Davidice23, no text) | `14206fb` |
| F-07 server | #66 | RED `5535fa7` (CI 6 failed) → GREEN `4316d5f` | #69 Approve (Davidice23, no text) | `0417d2e` |
| F-07 UI + S3-T06–T08 | #66 | `608d7ca` → fix `a814be4` | #70 comments → fix → Approve (Davidice23, Codex-assisted) | `e0886f5` |
| F-08 | #67 | RED `17106dc` (CI 3 failed) → GREEN `8429295`, `f06bf30` → fixes `a8a6c2a`, `98c5460`, `d41487c` | #71 Request changes → Approve (Khawpun124, AI-assisted) | `50797b9` |
| Register vs cancel | #55 | `e6425ac` | #73 Approve (Davidice23, no text) | `fcaf35c` |

## 7. Open gaps (must be closed or reported before the final release)

1. **Manual QA** — F-05 keyboard/mobile; F-06, F-07 and F-08 screen reader: **not run** (plan v2.8 row 7). Not claimed as passed.
2. **Deployed verification** — S3-T13 automated candidate CI passed, but no GCP/deployed regression or post-deploy persistence run exists; do not claim production acceptance (plan row 9b).
3. **Release** — PR #79 is open and not approved/merged; no Sprint 2–3 deploy, tag or post-deploy check on `main`; NFR-01 after deploy not shown. Davidice23 must confirm before merging `main`.
4. **Review evidence** — #60, #64, #69 and #73 were approved without a written review body.
5. **Candidate CI limitation** — run 46315982956 tested the PR synthetic merge ref, not the branch head directly; there is no deployed/GCP run yet. Fresh CI on the final PR head remains required.

## 8. Version history

| Version | Date | Baseline | Change |
|---|---|---|---|
| v1.0 | 30 พ.ย. 2026 | `14206fb` (PR #65) | First matrix for Sprint 1–2 |
| v1.1 | 30 พ.ย. 2026 | `b698c80` | Adds FR-07, FR-08, BR-07 and Sprint 3 AC/STS tables; FR-03, BR-03, S2-AC02 and S2-T09 move to PASS after #73; S3-T13 and manual QA kept PLANNED/not run; review chain extended with AI-assisted disclosure |
| v1.2 | 30 พ.ย. 2026 | `8b0acdf` + docs-only head `3f1ee23` | Records candidate PR #79 CI run 46314967448, marks automated S3-T13 candidate regression PASS, updates evidence baseline and release gaps; manual QA and GCP/deployed verification remain explicitly pending |

| v1.3 | 30 พ.ย. 2026 | application `8b0acdf`, CI-tested docs head `850812d` | Aligns primary S3-T13 evidence with plan to run 46315982956; clarifies synthetic merge ref and pending deployed/manual QA. Fresh CI on this docs revision is required. |
