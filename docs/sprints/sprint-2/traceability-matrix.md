# Requirements → Feature → Test → Result Traceability Matrix

**Version:** v1.0 — 30 พ.ย. 2026 · ทีม TH-040 Pun&Ice<br>
**Baseline ที่วัด:** `staging` @ `14206fb` (merge PR #64)<br>
**หลักฐานการรัน:** CI `test-and-docker` [run 46287803775](https://github.com/Davidice23/event-registration-attendance/actions/runs/46287803775) รันบน merge ref ของ PR #64 กับ `staging` `e49d97e` จึงได้ tree เดียวกับ `14206fb`. ผล: safety pass, client unit 46/46, server unit 79/79, PostgreSQL integration 55/55, Playwright E2E 19/19, build และ Docker build pass. **Test cases: failed 0, skipped 0** (safety 7 pass / 0 skipped / 0 todo; Vitest และ Playwright ไม่มี skipped). ระดับ workflow มี **1 step ที่ skipped** คือ `Note when no Dockerfile exists yet` ซึ่งรันเฉพาะเมื่อไม่มี Dockerfile — ข้ามตามเงื่อนไขเพราะ repo มี Dockerfile และ step `Verify production Docker image builds` ผ่าน; ไม่ใช่ test case ที่ถูกข้าม<br>
**Release:** ยัง**ไม่มี** release บน `main` สำหรับ Sprint 2 (`main` = Lab 7 `fb8fea2`, revision `00008-4vs`). ทุกแถวด้านล่างจึงเป็น "tested on staging" ไม่ใช่ "accepted/released"

**ความหมายของคอลัมน์ผล:** **PASS** = มีเทสที่ระบุและผ่านใน run ข้างต้น · **PARTIAL** = ผ่านเฉพาะส่วนที่ระบุ ส่วนที่เหลือเขียนไว้ใน Gap · **PLANNED** = ยังไม่มีเทสหรือยังไม่ได้รัน · **NOT IMPLEMENTED** = ยังไม่มีโค้ด

แหล่งข้อกำหนด: [S1-01 v0.4](../sprint-1/s1-01-product-scope-and-baseline.md) §3, [Sprint 1 Feature Contracts & STS](../sprint-1/s1-02-feature-contracts-and-sts.md), [สัญญา F-05/F-06 v1.0](f05-f06-contract-proposal.md) §4–§5, [System-Level SDS v0.4](../sprint-1/s1-02-system-level-sds.md)

## 1. Requirement-level matrix

| Requirement | Feature / Sprint | AC | STS (planned) | Actual test (file → test) | Result @ `14206fb` | Gap |
|---|---|---|---|---|---|---|
| FR-01 Login/logout/current user | F-01 / 1 | AC-01, AC-02, AC-03 | T-01, T-02, T-03, T-13 | `server/src/auth.integration.test.ts` (login Organizer/Participant, `/me`, replace session, identical 401, expired session, logout + replay, Origin/media type); `e2e/registration.spec.ts` T-13 | PASS | — |
| FR-02 Publish & discover | F-02 / 1 | AC-04, AC-05, AC-06, AC-13 | T-04, T-05, T-05b, T-06, T-06b | `server/src/events.integration.test.ts` T-04, T-05, T-06, T-06b; `server/src/events/service.test.ts` T-05b; `e2e/registration.spec.ts` AC-13 | PASS | — |
| FR-03 Register & my registrations (ACTIVE-only "registered" since Sprint 2) | F-03 / 1, F-05 / 2 | AC-07, AC-10, S2-AC02, S2-AC06 | T-07, T-10, T-12, S2-T04, S2-T12 | `server/src/registrations.integration.test.ts` T-07, T-10, T-12, S2-T01/T02/T04, S2-T12; `client/src/api/registrations.test.ts` (`hasActiveRegistration`); `client/src/ui/MyRegistrations.test.ts` | PARTIAL | ส่วนที่ผ่าน: สมัคร/อ่านกลับ, owner scope, ACTIVE-only, สมัครใหม่หลังยกเลิก (ลำดับต่อเนื่อง). ยังไม่ทดสอบ: **register vs cancel race PLANNED** (S2-AC02, owner Davidice23) |
| FR-04 Organizer roster (ACTIVE only since Sprint 2) | F-04 / 1, F-05 / 2 | AC-11, AC-12, S2-AC06 | T-11, T-13, T-14, S2-T01 | `server/src/events.integration.test.ts` T-11 ×2; `server/src/events/roster.test.ts`; `registrations.integration.test.ts` S2-T01/T02/T04 (roster excludes CANCELLED); `e2e/registration.spec.ts` T-13, T-14 | PASS | — |
| FR-05 Cancel own registration | F-05 / 2 | S2-AC01, S2-AC05, S2-AC06 | S2-T01–T05, S2-T11 | `registrations.integration.test.ts` S2-T01/T02/T04, S2-T05 (cancellation ×4), "cancellation keeps foreign/missing IDs indistinguishable…", "cancellation preserves auth/role before UUID validation"; `client/src/api/cancellation.test.ts`; `e2e/cancellation.spec.ts` (6 tests) | PARTIAL | S2-T11 manual keyboard/mobile QA **not run** |
| FR-06 Deadline & capacity management | F-06 / 2 | S2-AC03, S2-AC04, S2-AC05 | S2-T05–T09, S2-T11 | `server/src/events/deadline-capacity.test.ts` (24 unit); `server/src/events-f06.integration.test.ts` (8: S2-T06 ×3, S2-T07 ×4, S2-T08); `client/src/ui/EventSettingsForm.test.ts`; `e2e/event-settings.spec.ts` (2) | PARTIAL | screen-reader QA **not run** |
| BR-01 Capacity integer > 0 | F-02 / 1, F-06 / 2 | AC-05, S2-AC04 | T-05, T-06, S2-T06 | `events/service.test.ts` capacity cases; `events.integration.test.ts` T-05; `deadline-capacity.test.ts` "rejects capacity …" | PASS | — |
| BR-02 ≤ 1 ACTIVE per participant/event | F-03 / 1, F-05 / 2 | AC-08, S2-AC02 | T-08, S2-T04, S2-T10 | `registrations.integration.test.ts` T-08 (sequential + concurrent), S2-T10 (partial unique, P2002 classification); `f05-migration.integration.test.ts` (`pg_index`) | PASS | — |
| BR-03 ACTIVE ≤ capacity under concurrency | F-03 / 1, F-05/F-06 / 2 | AC-09, S2-AC02, S2-AC04 | T-09, S2-T09 + 2 pairs | `registrations.integration.test.ts` T-09 (last seat), S2-T09 (register vs reduce, #63), "cancellation and capacity reduction contend…" (#64) | PARTIAL | **register vs cancel pair PLANNED** (owner Davidice23) |
| BR-04 Identity/role/ownership from server session | F-01–F-06 | AC-06, AC-10, AC-12, S2-AC05 | T-06, T-10, T-11, T-14, S2-T03, S2-T08 | `events.integration.test.ts` T-06, T-11; `registrations.integration.test.ts` T-10, cancellation no-leak + auth order; `events-f06.integration.test.ts` S2-T08 | PASS | — |
| BR-05 Cutoff `registrationClosesAt ?? startsAt`; cancel/re-register; capacity ≥ ACTIVE | F-05/F-06 / 2 | S2-AC01–S2-AC04 | S2-T05, S2-T06, S2-T07 | `registrations.integration.test.ts` S2-T05 (fallback/explicit × register/cancel, ±1 ms); `deadline-capacity.test.ts`; `events-f06.integration.test.ts` | PASS | — |
| BR-06 Publish ≥ 24 h ahead | F-02 / Lab 7 | AC-13, S2-AC07 | T-05b, T-06b, S2-T12 | `events/service.test.ts` T-05b; `events.integration.test.ts` T-06b; `deadline-capacity.test.ts` S2-AC07; `e2e/registration.spec.ts` AC-13 | PASS | — |
| NFR-01 Persistence across restart; migration keeps data | F-02–F-05 | AC-07, S2-AC06 | T-12, S2-T10 | `registrations.integration.test.ts` T-12, S2-T01/T02/T04 (restart read-back); `f05-migration.integration.test.ts` | PARTIAL | persistence **after a GCP deploy of Sprint 2 not run** (no candidate) |
| NFR-02 No data leak on unauthorized requests | F-01–F-06 | AC-12, S2-AC05 | T-02, T-11, S2-T03, S2-T08 | `auth.integration.test.ts` (anonymous GET without leaking state); `events.integration.test.ts` T-11 AC-12; cancellation no-leak (`toEqual` on body); `events-f06.integration.test.ts` S2-T08 (other owner body = missing body) | PASS | — |
| FR-07 Check-in | F-07 / 3 | S3-AC01–03 | S3-T01–T08 | — | NOT IMPLEMENTED | [contract v1.0](../sprint-3/f07-f08-contract.md) agreed 30 Nov; no code/tests yet |
| FR-08 Attendance summary | F-08 / 3 | S3-AC04 | S3-T09–T11 | — | NOT IMPLEMENTED | [contract v1.0](../sprint-3/f07-f08-contract.md) agreed 30 Nov; no code/tests yet |

## 2. Sprint 2 acceptance criteria

| AC | Requirement | STS | Implemented (PR → staging) | Executed / Result | Gap |
|---|---|---|---|---|---|
| S2-AC01 cancel own, frees seat once, keeps history | FR-05 | S2-T01–T04, S2-T11 | #59 `0cbfe97`, #61 `0567c10` | PASS (integration + E2E) | manual QA |
| S2-AC02 re-register, never two ACTIVE, never over capacity | FR-03, BR-02, BR-03 | S2-T04, S2-T07, S2-T09, S2-T10, S2-T12 | #59, #60 `5f3f92e`, #63 `6c0ace9` | PARTIAL — ผ่าน: สมัครใหม่ได้ ID ใหม่ (S2-T04), partial unique (S2-T10), สมัครชนลด capacity (S2-T09), ยกเลิกชนลด capacity (#64) | **register vs cancel race PLANNED** (owner Davidice23) |
| S2-AC03 cutoff by server time; reopen/clear | FR-06, BR-05 | S2-T05–T07 | #59, #60, #62 `e49d97e` | PASS | — |
| S2-AC04 PATCH only allowed fields, atomic, capacity ≥ ACTIVE | FR-06 | S2-T06, S2-T07, S2-T09 | #60, #62, #63, #64 `14206fb` | PASS | — |
| S2-AC05 backend ownership, 404 no-leak | BR-04, NFR-02 | S2-T03, S2-T08 | #59, #60 | PASS | — |
| S2-AC06 reads show status/time/counts; history own; roster ACTIVE | FR-03, FR-05, NFR-01 | S2-T01, S2-T04, S2-T10–T12 | #59, #60, #61, #62 | PARTIAL | manual QA (keyboard/mobile F-05; screen reader F-06) |
| S2-AC07 BR-06 and Sprint 1 still work | BR-06 + Sprint 1 | S2-T12 | regression on every PR | PASS (full suite in run 46287803775) | no deployed regression |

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
| S2-T09 | PostgreSQL concurrency | register vs reduce (#63) PASS; cancel vs reduce (#64) PASS; **register vs cancel PLANNED** | PARTIAL |
| S2-T10 | migration/DB | `f05-migration.integration.test.ts`; `registrations.integration.test.ts` S2-T10 | PASS |
| S2-T11 | UI/E2E + manual | `e2e/cancellation.spec.ts` (6), `e2e/event-settings.spec.ts` (2); **manual QA not run** | PARTIAL |
| S2-T12 | regression | `registrations.integration.test.ts` S2-T12 + full Sprint 1 suite | PASS |

## 4. TDD and review chain (selected)

| Feature | Issue | Commits (RED → GREEN only where a RED commit exists: F-05/F-06 server) | Review | Staging merge |
|---|---|---|---|---|
| F-05 server | #55 | `089bd66` → `fbe3531` → fix `fb2d52e` | #59 Request changes → Approve (Khawpun124) | `0cbfe97` |
| F-05 UI | #55 | `b92833a` → fixes `5b602b9`, `4060b47` | #61 Request changes → Approve (Khawpun124) | `0567c10` |
| F-06 server | #56 | `801bfe2` (CI 24 failed) → `c053dd1` → `0bd596f` | #60 Approve (Davidice23) | `5f3f92e` |
| F-06 UI | #56 | `4a74fc9` → fixes `00b1d84`, `c369a7f` | #62 comments → fixes → Approve (Davidice23) | `e49d97e` |
| S2-T09 | #56 | `c6d72a7` → fix `5385687` | #63 comment → fix → Approve (Davidice23) | `6c0ace9` |
| Cancel vs capacity | #55/#56 | `66751b8` | #64 Approve (Davidice23) | `14206fb` |

## 5. Open gaps (must be closed or reported before the final release)

1. **Concurrency: registration vs cancellation** — PLANNED, owner Davidice23.
2. **Manual QA** — F-05 keyboard/mobile and F-06 screen reader: not run.
3. **Sprint 3 (FR-07, FR-08)** — [contract v1.0](../sprint-3/f07-f08-contract.md) agreed 30 Nov 2026; no implementation or tests yet. Plan: [Sprint 3 plan](../sprint-3/plan.md).
4. **Release** — no reviewed release PR, tag, deploy or post-deploy check for Sprint 2 on `main`; NFR-01 after deploy not shown.
5. **Combined CI on `14206fb` itself** — covered by the PR #64 merge-ref run (same tree); no separate run on the merge commit.
