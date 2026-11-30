# Requirements → Feature → Test → Result Traceability Matrix

**Version:** v2.1 Final — 30 พ.ย. 2026 · ทีม TH-040 Pun&Ice; final results for the released product (v1.6 and earlier = release-candidate history, see §8)<br>
**Final version ที่ประเมิน:** application source `main` `384dc083b874fc7861ce792cb03f5fcde61017ff` (PR #84 merge, tag `d2-sec131-punice-final`), เหมือน RC3 `5725869` ทุกไฟล์นอก `docs/`. **Final release:** docs-only `main` `99e892d94fdf7fefad332dc269cca9773b704d38` (PR #87), deploy run [46448030466](https://github.com/Davidice23/event-registration-attendance/actions/runs/46448030466) (test gate + deploy ผ่าน; migration job `sbdec8d5b-migrate-mwpbg`; smoke PASS `/api/health`, `/api/ready`, `/`, `/events`, login SKIP), revision `sbdec8d5b-00010-69s`, image digest `sha256:8e85fc1fe0e9d72a95c6858d84744f86d47c73c37443d01f41af60614b0dbdc4`. `384dc08` คงเป็น frozen application source และ D2 baseline (tag `d2-sec131-punice-final` ไม่เปลี่ยน); tag ของ Final รอยืนยันชื่อ.<br>
**หลักฐานการรันบน final version:** (a) deploy run [46399980844](https://github.com/Davidice23/event-registration-attendance/actions/runs/46399980844) บน push ของ `384dc08` เอง: unit safety 7 + client 72 + server 79, integration 69 — ผ่านทั้งหมด; (b) PR #84 CI [46398280406](https://github.com/Davidice23/event-registration-attendance/actions/runs/46398280406) บน merge ref `5d7b858` (parents เดียวกับ `384dc08`): unit 7 + 72 + 79, integration 69, Playwright E2E 31 — ผ่านทั้งหมด; (c) post-deploy บน GCP revision `sbdec8d5b-00009-2h2` (image digest `sha256:6d28a8b1…4c88b`): `/api/health` = `384dc08`, migration job สำเร็จ, smoke ผ่าน และ live journeys D2 Demo 1–9 (30 พ.ย. 2026); (d) manual retest คีย์บอร์ด + Windows Narrator บน RC3 [RC3 manual QA](../sprint-3/rc3-manual-qa.md) และ RC2 [RC2 manual QA](../sprint-3/rc2-manual-qa.md). ผล CI ของ RC1/RC2 (#46317842207, #46320464118) และ RC3 PR head (#46384523858) เป็นประวัติ.<br>
**Release:** RC3 merged เข้า `main` เป็น `384dc08` (approve และ merge โดย Davidice23 หลังยืนยันแยก, 30 พ.ย. 2026); deploy run 46399980844 สำเร็จ; tag `d2-sec131-punice-final`. ทีม freeze โค้ดที่ `384dc08` สำหรับ Final. **ยังไม่มี** independent UAT บน final version (ทำหลัง final release deploy แล้ว ตามที่ Davidice23 กำหนด).

**ความหมายของคอลัมน์ผล (ตาม Final spec):** **PASS** = การตรวจที่ระบุรันบน final version แล้วผ่าน · **FAIL** = รันแล้วไม่ผ่าน · **SKIPPED** = ตั้งใจไม่รัน (ระบุเหตุผล) · **INCOMPLETE** = มีผลบางส่วน แต่ยังขาดการตรวจที่เป้าหมายกำหนด (ดูคอลัมน์ Gap). รุ่นก่อน v2.0 ใช้ PARTIAL ซึ่งตรงกับ INCOMPLETE. Manual retest RC2 ครอบคลุมสมัคร ยกเลิก เช็กชื่อ และฟอร์มตั้งค่า F-06 ด้วยคีย์บอร์ดและ Windows Narrator + Edge (พบ QA-8). RC3 retest roster, เช็กชื่อ และฟอร์มตั้งค่า ด้วยคีย์บอร์ดและ Narrator + Edge หลังแก้ QA-6/QA-8 (#83); ส่วน F-05 ที่ #83 ไม่แตะใช้ผล RC2 manual และ RC3 CI. ไม่ได้ทดสอบบนมือถือจริง.

แหล่งข้อกำหนด: [S1-01 v1.0](../sprint-1/s1-01-product-scope-and-baseline.md) §3, [Sprint 1 Feature Contracts & STS](../sprint-1/s1-02-feature-contracts-and-sts.md), [สัญญา F-05/F-06 v1.0](f05-f06-contract-proposal.md) §4–§5, [สัญญา F-07/F-08 v1.0](../sprint-3/f07-f08-contract.md) §6, [System-Level SDS v1.0](../sprint-1/s1-02-system-level-sds.md), [แผน Sprint 3 v2.14](../sprint-3/plan.md), [RC3 manual QA](../sprint-3/rc3-manual-qa.md), [RC2 manual QA](../sprint-3/rc2-manual-qa.md)

## 1. Requirement-level matrix

| Requirement | Feature / Sprint | AC | STS (planned) | Actual test (file → test) | Final result (application `384dc08`; final release `99e892d`) | Gap |
|---|---|---|---|---|---|---|
| FR-01 Login/logout/current user | F-01 / 1 | AC-01, AC-02, AC-03 | T-01, T-02, T-03, T-13 | `server/src/auth.integration.test.ts` (login Organizer/Participant, `/me`, replace session, identical 401, expired session, logout + replay, Origin/media type); `e2e/registration.spec.ts` T-13 | PASS | — |
| FR-02 Publish & discover | F-02 / 1 | AC-04, AC-05, AC-06, AC-13 | T-04, T-05, T-05b, T-06, T-06b | `server/src/events.integration.test.ts` T-04, T-05, T-06, T-06b; `server/src/events/service.test.ts` T-05b; `e2e/registration.spec.ts` AC-13 | PASS | — |
| FR-03 Register & my registrations (ACTIVE-only "registered" since Sprint 2) | F-03 / 1, F-05 / 2 | AC-07, AC-10, S2-AC02, S2-AC06 | T-07, T-10, T-12, S2-T04, S2-T12 | `server/src/registrations.integration.test.ts` T-07, T-10, T-12, S2-T01/T02/T04, S2-T12, "registration vs cancellation on the Event lock" ×2 (#73); `client/src/api/registrations.test.ts` (`hasActiveRegistration`); `client/src/ui/MyRegistrations.test.ts` | PASS | — (v1.0: PARTIAL — register vs cancel race; ปิดด้วย #73) |
| FR-04 Organizer roster (ACTIVE only since Sprint 2; `checkedInAt` since Sprint 3) | F-04 / 1, F-05 / 2, F-07 / 3 | AC-11, AC-12, S2-AC06, S3-AC01 | T-11, T-13, T-14, S2-T01, S3-T02 | `server/src/events.integration.test.ts` T-11 ×2 (key list revised for F-07 baseline change in #69); `server/src/events/roster.test.ts`; `registrations.integration.test.ts` S2-T01/T02/T04; `check-in-f07.integration.test.ts` S3-T02; `e2e/registration.spec.ts` T-13, T-14 | PASS | — |
| FR-05 Cancel own registration | F-05 / 2 | S2-AC01, S2-AC05, S2-AC06 | S2-T01–T05, S2-T11 | `registrations.integration.test.ts` S2-T01/T02/T04, S2-T05 (cancellation ×4), "cancellation keeps foreign/missing IDs indistinguishable…", "cancellation preserves auth/role before UUID validation"; `client/src/api/cancellation.test.ts`; `client/src/ui/focus.test.ts` (QA-1); `e2e/cancellation.spec.ts` (6 tests); RC2 manual C1–C3 (keyboard + Narrator, real confirm dialog) | PASS | Mobile checked only at an emulated 375 px viewport on RC1, not on a real phone |
| FR-06 Deadline & capacity management | F-06 / 2 | S2-AC03, S2-AC04, S2-AC05 | S2-T05–T09, S2-T11 | `server/src/events/deadline-capacity.test.ts` (24 unit); `server/src/events-f06.integration.test.ts` (8: S2-T06 ×3, S2-T07 ×4, S2-T08); `client/src/ui/EventSettingsForm.test.ts`; `e2e/event-settings.spec.ts` (2); `e2e/roster-context-settings-focus.spec.ts` QA-8 ×3; RC2 manual S1–S2 + F1–F4; RC3 manual K8–K10 (keyboard) + N4–N5 (Narrator) | PASS | QA-8 fixed in #83 and retested on RC3; QA-5 (field labels do not name the event) deferred; no real-phone check |
| FR-07 Check-in | F-07 / 3 | S3-AC01, S3-AC02, S3-AC03, S3-AC05 | S3-T01–T08, S3-T12 | `server/src/check-in-f07.integration.test.ts` S3-T01–T05, S3-T07, S3-T08 ×2; `server/src/f07-migration.integration.test.ts` S3-T12; `client/src/api/check-in.test.ts`; `e2e/check-in.spec.ts` S3-T06 ×3; `client/src/ui/rosterContext.test.ts`; `e2e/roster-context-settings-focus.spec.ts` QA-6 ×5 (event named, cross-owner, check-in blocked while loading/error/missing); RC2 manual K1 + EVENT_NOT_STARTED; RC3 manual K1–K7 + N1–N3 | PASS | QA-6 fixed in #83 and retested on RC3 (it caused a wrong-roster mix-up in the RC2 retest) |
| FR-08 Attendance summary | F-08 / 3 | S3-AC04, S3-AC05 | S3-T09–T11 | `server/src/attendance-summary-f08.integration.test.ts` S3-T09, S3-T10, S3-T11; `client/src/api/attendance-summary.test.ts`; `e2e/attendance-summary-f08.spec.ts`; RC2 manual K2 (Narrator reads updated totals) | PASS | QA-7: totals are not announced by themselves; reached with one down-arrow press after the focused message (not a blocker) |
| BR-01 Capacity integer > 0 | F-02 / 1, F-06 / 2 | AC-05, S2-AC04 | T-05, T-06, S2-T06 | `events/service.test.ts` capacity cases; `events.integration.test.ts` T-05; `deadline-capacity.test.ts` "rejects capacity …" | PASS | — |
| BR-02 ≤ 1 ACTIVE per participant/event | F-03 / 1, F-05 / 2 | AC-08, S2-AC02 | T-08, S2-T04, S2-T10 | `registrations.integration.test.ts` T-08 (sequential + concurrent), S2-T10 (partial unique, P2002 classification), register vs cancel case (b) "A re-registers while cancelling" (#73); `f05-migration.integration.test.ts` (`pg_index`) | PASS | — |
| BR-03 ACTIVE ≤ capacity under concurrency | F-03 / 1, F-05/F-06 / 2 | AC-09, S2-AC02, S2-AC04 | T-09, S2-T09 + 2 pairs | `registrations.integration.test.ts` T-09 (last seat), S2-T09 (register vs reduce, #63), "cancellation and capacity reduction contend…" (#64), "registration vs cancellation on the Event lock" ×2 (#73) | PASS | — (v1.0: PARTIAL; ครบสามคู่ด้วย #73) |
| BR-04 Identity/role/ownership from server session | F-01–F-08 | AC-06, AC-10, AC-12, S2-AC05, S3-AC03, S3-AC04 | T-06, T-10, T-11, T-14, S2-T03, S2-T08, S3-T04, S3-T05, S3-T10 | `events.integration.test.ts` T-06, T-11; `registrations.integration.test.ts` T-10, cancellation no-leak + auth order; `events-f06.integration.test.ts` S2-T08; `check-in-f07.integration.test.ts` S3-T04, S3-T05; `attendance-summary-f08.integration.test.ts` S3-T10 | PASS | — |
| BR-05 Cutoff `registrationClosesAt ?? startsAt`; cancel/re-register; capacity ≥ ACTIVE | F-05/F-06 / 2 | S2-AC01–S2-AC04 | S2-T05, S2-T06, S2-T07 | `registrations.integration.test.ts` S2-T05 (fallback/explicit × register/cancel, ±1 ms); `deadline-capacity.test.ts`; `events-f06.integration.test.ts` | PASS | — |
| BR-06 Publish ≥ 24 h ahead | F-02 / Lab 7 | AC-13, S2-AC07 | T-05b, T-06b, S2-T12 | `events/service.test.ts` T-05b; `events.integration.test.ts` T-06b; `deadline-capacity.test.ts` S2-AC07; `e2e/registration.spec.ts` AC-13 | PASS | — |
| BR-07 Check-in only ACTIVE, at/after `startsAt`, idempotent, no undo; CANCELLED never checked in | F-07 / 3 | S3-AC01, S3-AC02, S3-AC03 | S3-T01, S3-T03, S3-T05, S3-T07, S3-T08, S3-T12 | `check-in-f07.integration.test.ts` S3-T01 (startsAt − 1 ms → 409, startsAt → 200), S3-T03, S3-T05, S3-T07, S3-T08 ×2 (both lock orders + no checked-in CANCELLED); `f07-migration.integration.test.ts` S3-T12 (CHECK rejects CANCELLED + checkedInAt) | PASS | — |
| NFR-01 Persistence across restart; migration keeps data | F-02–F-07 | AC-07, S2-AC06, S3-AC01, S3-AC05 | T-12, S2-T10, S3-T02, S3-T12 | `registrations.integration.test.ts` T-12, S2-T01/T02/T04 (restart read-back); `f05-migration.integration.test.ts`; `f07-migration.integration.test.ts`; `check-in-f07.integration.test.ts` S3-T02; `e2e/check-in.spec.ts` (reload) | PASS | automated restart/migration checks PASS on `384dc08`. **GCP redeploy check (GET-only):** before snapshot by Khawpun124 at 2026-11-30T15:13:00Z on revision `sbdec8d5b-00009-2h2` (`/api/health` = `384dc08`); #87 merged 15:14:34Z and deployed by run 46448030466 as revision `sbdec8d5b-00010-69s` (`99e892d`); after reads and row-by-row comparison by Davidice23 — Participant A 12 registrations (11 ACTIVE, 1 CANCELLED), Organizer A 12 events, and the rosters and attendance summaries of `LAB7-CHK-25h` and `D2 Demo Workshop TH-040` match, including IDs and timestamps (e.g. `checkedInAt` 2026-11-30T10:51:54.337Z). No seeding. Limits: the after side has no separate screenshot or JSON export (Davidice23's record `Final_postdeploy_verification_2026-11-30.md`); this is a developer check, not independent UAT |
| NFR-02 No data leak on unauthorized requests | F-01–F-08 | AC-12, S2-AC05, S3-AC03, S3-AC04 | T-02, T-11, S2-T03, S2-T08, S3-T04, S3-T05, S3-T10 | `auth.integration.test.ts` (anonymous GET without leaking state); `events.integration.test.ts` T-11 AC-12; cancellation no-leak (`toEqual` on body); `events-f06.integration.test.ts` S2-T08; `check-in-f07.integration.test.ts` S3-T04/T05 (other owner = missing, `no-store`); `attendance-summary-f08.integration.test.ts` S3-T10 (`no-store` on every response) | PASS | live GCP check so far: forbidden role → 403 `FORBIDDEN` (D2 Demo 8); live unauthenticated and cross-user checks on the Sprint 2–3 endpoints are planned for the Final PDF |

## 2. Sprint 2 acceptance criteria

| AC | Requirement | STS | Implemented (PR → staging) | Executed / Result | Gap |
|---|---|---|---|---|---|
| S2-AC01 cancel own, frees seat once, keeps history | FR-05 | S2-T01–T04, S2-T11 | #59 `0cbfe97`, #61 `0567c10`, #80 `84bf412` (QA-1) | PASS (integration + E2E in RC3 CI + RC2 manual C1–C3; F-05 code unchanged in RC3) | no real-phone check |
| S2-AC02 re-register, never two ACTIVE, never over capacity | FR-03, BR-02, BR-03 | S2-T04, S2-T07, S2-T09, S2-T10, S2-T12 | #59, #60 `5f3f92e`, #63 `6c0ace9`, #64 `14206fb`, #73 `fcaf35c` | PASS — สมัครใหม่ได้ ID ใหม่ (S2-T04), partial unique (S2-T10), concurrency ครบสามคู่ (#63, #64, #73) | — |
| S2-AC03 cutoff by server time; reopen/clear | FR-06, BR-05 | S2-T05–T07 | #59, #60, #62 `e49d97e` | PASS | — |
| S2-AC04 PATCH only allowed fields, atomic, capacity ≥ ACTIVE | FR-06 | S2-T06, S2-T07, S2-T09 | #60, #62, #63, #64 | PASS | — |
| S2-AC05 backend ownership, 404 no-leak | BR-04, NFR-02 | S2-T03, S2-T08 | #59, #60 | PASS | — |
| S2-AC06 reads show status/time/counts; history own; roster ACTIVE | FR-03, FR-05, NFR-01 | S2-T01, S2-T04, S2-T10–T12 | #59, #60, #61, #62, #80, #83 | PASS — F-05 reads on RC2 manual (R1, C1); F-06 settings read by Narrator on RC2 (F1–F4) and RC3 (N4–N5) with focus on the outcome (K8–K9) | no real-phone check |
| S2-AC07 BR-06 and Sprint 1 still work | BR-06 + Sprint 1 | S2-T12 | regression on every PR | PASS (full suite on `384dc08`: runs 46399980844 and 46398280406; GCP: BR-06 rejection D2 Demo 2, Sprint 1 journeys Demos 3, 4, 8) | — |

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
| S2-T11 | UI/E2E + manual | `e2e/cancellation.spec.ts` (6), `e2e/event-settings.spec.ts` (2); F-05 RC2 manual keyboard + Narrator (R1, R2, C1–C3) PASS; F-06 RC2 keyboard (S1–S2) + Narrator (F1–F4), QA-8 found; `e2e/roster-context-settings-focus.spec.ts` QA-8 ×3; RC3 keyboard K8–K10 + Narrator N4–N5 | PASS |
| S2-T12 | regression | `registrations.integration.test.ts` S2-T12 + full Sprint 1 suite | PASS |

## 4. Sprint 3 acceptance criteria

| AC | Requirement | STS | Implemented (PR → staging) | Executed / Result | Gap |
|---|---|---|---|---|---|
| S3-AC01 owner checks in ACTIVE at/after startsAt; read back after reload/restart | FR-07, BR-07, NFR-01 | S3-T01, S3-T02, S3-T06 | #69 `0417d2e`, #70 `e0886f5`, #80 `84bf412` (QA-1), #83 `5725869` (QA-6) | PASS — S3-T01, S3-T02, S3-T06 automated + RC2 manual K1 + RC3 manual K3, N3 (check-in lands on the named event; DB checked) | — |
| S3-AC02 repeat/concurrent check-in keeps one time | FR-07, BR-07 | S3-T03, S3-T07 | #69, #70 | PASS | — |
| S3-AC03 auth/role/owner/registration mismatch, CANCELLED, bad body rejected without leak or write | FR-07, BR-04, NFR-02 | S3-T04, S3-T05, S3-T08 | #69, #70 | PASS | — |
| S3-AC04 summary counts ACTIVE only, matches data, zero for empty, no leak | FR-08, NFR-02 | S3-T09, S3-T10, S3-T11 | #71 `50797b9` | PASS — S3-T11 invariant `active = checkedIn + notCheckedIn` holds by construction (single-statement snapshot); the test checks bounds and final DB match; RC2 manual K2: Narrator reads the updated totals | QA-7 (not announced by itself) — not a blocker |
| S3-AC05 migration keeps data/constraints; Sprint 1–2 no regression | FR-07, FR-08, BR-02–BR-06 | S3-T12, S3-T13 | #69 (migration) | PASS — S3-T12 and S3-T13 PASS on `384dc08` (runs 46399980844, 46398280406); GCP migration job `sbdec8d5b-migrate-fzfjt` applied the F-07 migration to the existing production data, and earlier registrations and events remain readable (D2 Demos 6, 9) | explicit redeploy before/after check: see NFR-01 |

## 5. Sprint 3 STS → actual test

| STS | Level | Actual test | Result |
|---|---|---|---|
| S3-T01 | API/DB | `check-in-f07.integration.test.ts` "S3-T01 / S3-AC01: … refused 1 ms before startsAt and accepted exactly at startsAt" | PASS |
| S3-T02 | API/DB | "S3-T02 / S3-AC01: the roster shows checkedInAt …" | PASS |
| S3-T03 | API/DB | "S3-T03 / S3-AC02: a repeated check-in returns 200 with the original time …" | PASS |
| S3-T04 | API/DB | "S3-T04 / S3-AC03: auth, role and ownership …" (incl. `no-store`) | PASS |
| S3-T05 | API/DB | "S3-T05 / S3-AC03: missing, other-event and CANCELLED registrations get the same 404 …" | PASS |
| S3-T06 | UI/E2E + manual | `e2e/check-in.spec.ts` ×3 (keyboard check-in + reload at 375px, EVENT_NOT_STARTED, 503 not retried); RC2 manual keyboard + Narrator: K1 check-in, K2 summary, EVENT_NOT_STARTED error read; `e2e/roster-context-settings-focus.spec.ts` QA-6 ×5; RC3 manual K1–K7 + N1–N3 | PASS |
| S3-T07 | PostgreSQL concurrency | "S3-T07 / S3-AC02: two concurrent check-ins … single checkedInAt" | PASS |
| S3-T08 | PostgreSQL concurrency | "S3-T08 / S3-AC03: check-in vs cancellation …" ×2 (released at / 1 ms before startsAt; every lock order allowed by the contract) | PASS |
| S3-T09 | API/DB | `attendance-summary-f08.integration.test.ts` S3-T09 (0/0/0 then 3/2/1, CANCELLED excluded) | PASS |
| S3-T10 | API/DB | S3-T10 (401/403/400/400/404, other owner = missing, `no-store` everywhere) | PASS |
| S3-T11 | PostgreSQL concurrency | S3-T11 (24 reads during 8 check-ins; bounds + final DB match) | PASS |
| S3-T12 | migration | `f07-migration.integration.test.ts` S3-T12 | PASS |
| S3-T13 | regression on RC3 | RC3 CI [#46384523858](https://github.com/Davidice23/event-registration-attendance/actions/runs/46384523858) on PR head `5725869`, merge ref `ab0b4f0`: unit 7 + 72 + 79, integration 69, E2E 31 (full Sprint 1–3 suite). RC2 CI #46320464118 is history | PASS (CI); no deployed result |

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

## 7. Final gaps, limitations and closed items

1. **Independent UAT on the final version** — not run yet. The partner team (TH-048) tests after the final release is deployed and confirmed by Davidice23; results go to the Final PDF Part D.
2. **NFR-01 redeploy check** — closed in v2.1: PASS (before/after across the #87 redeploy match row by row); the after side has no separate screenshot/JSON export.
3. **Accessibility and devices** — no real-phone test (emulated 375 px viewport only) and no NVDA test. QA-2, QA-3, QA-5 (Low a11y) are not fixed because code is frozen at `384dc08`; QA-7 (summary totals not announced by themselves) accepted as not a blocker. See [QA handoff ใน #80](https://github.com/Davidice23/event-registration-attendance/pull/80#issuecomment-7264004179).
4. **Workflow smoke login** — SKIPPED in deploy runs because smoke credentials are not configured; login is covered by live D2 demos and integration tests.
5. **Review evidence** — #60, #64, #69 and #73 were approved without a written review body.
6. **Closed in v2.0:** manual QA findings QA-1, QA-6, QA-8 fixed and retested (RC2/RC3); RC3 released to `main` and deployed with post-deploy checks (former gaps 2, 3 and 5 of v1.6).

## 8. Version history

| Version | Date | Baseline | Change |
|---|---|---|---|
| v1.0 | 30 พ.ย. 2026 | `14206fb` (PR #65) | First matrix for Sprint 1–2 |
| v1.1 | 30 พ.ย. 2026 | `b698c80` | Adds FR-07, FR-08, BR-07 and Sprint 3 AC/STS tables; FR-03, BR-03, S2-AC02 and S2-T09 move to PASS after #73; S3-T13 and manual QA kept PLANNED/not run; review chain extended with AI-assisted disclosure |
| v1.2 | 30 พ.ย. 2026 | `8b0acdf` + docs-only head `3f1ee23` | Records candidate PR #79 CI run 46314967448, marks automated S3-T13 candidate regression PASS, updates evidence baseline and release gaps; manual QA and GCP/deployed verification remain explicitly pending |

| v1.3 | 30 พ.ย. 2026 | application `8b0acdf`, CI-tested docs head `850812d` | Aligns primary S3-T13 evidence with plan to run 46315982956; clarifies synthetic merge ref and pending deployed/manual QA. Fresh CI on this docs revision is required. |
| v1.4 | 30 พ.ย. 2026 | RC2 `84bf41238d34d71e99621371ec8a662077bf8a0f` | Carries forward RC1 evidence as history; records QA-1 fix #80 and separates pending RC2 CI, manual retest and deployed verification. |
| v1.5 | 30 พ.ย. 2026 | RC2 `84bf412`, CI-tested head `a95d4e7` | Records RC2 CI #46320464118 (S3-T13 PASS) and the RC2 manual retest (keyboard + Narrator); FR-05, FR-07, FR-08, S2-AC01, S3-AC01, S3-T06 move to PASS; F-06 tested (keyboard + Narrator) and QA-8 found; QA-6 impact assessed; QA-6/QA-8 decision, real-phone and deployed verification stay open. |
| v1.6 | 30 พ.ย. 2026 | RC3 `5725869` | Records RC3 (#84) after QA-6/QA-8 fix #83: CI #46384523858 (S3-T13 PASS) and the RC3 manual retest (keyboard + Narrator). FR-06, S2-AC06 and S2-T11 move to PASS; FR-07/S3-T06 add the QA-6 evidence. RC2 results stay as history. Real-phone and deployed verification stay open. |
| v2.0 | 30 พ.ย. 2026 | `main` `384dc08` (final application source) | Final matrix: results on the released version (deploy run 46399980844, PR #84 CI 46398280406, GCP post-deploy and D2 Demos 1–9); result labels follow the Final spec (PARTIAL → INCOMPLETE); S2-AC07 and S3-AC05 → PASS with deployed evidence; NFR-01 stays INCOMPLETE pending an explicit redeploy check; §7 rewritten as final gaps |
| v2.1 | 30 พ.ย. 2026 | final release `99e892d` (application `384dc08`) | Records the final docs-only release (#87, run 46448030466, revision `sbdec8d5b-00010-69s`, digest `sha256:8e85fc1f…60614b0dbdc4`); NFR-01 → PASS from the GET-only before/after comparison across that redeploy (before: Khawpun124; after and comparison: Davidice23); §7 gap 2 closed |
