# Sprint 3 — สัญญา F-07 Check-in และ F-08 Attendance Summary

**v1.0 — ตกลงโดย Davidice23 และ Khawpun124 (30 พ.ย. 2026)**. Davidice23 ตอบว่า "เห็นด้วยทั้ง 6 ข้อ" ต่อข้อตัดสินใจใน §7 และยืนยันการอนุมัติฉบับนี้ผ่าน review ของ PR ที่ merge เอกสารนี้<br>
ฐาน: ร่าง contract F-07/F-08 ของ Davidice23 (29 พ.ย. 2026) + ข้อเสนอ 6 ข้อของ Khawpun124 · [S1-01 v0.4](../sprint-1/s1-01-product-scope-and-baseline.md) FR-07/FR-08 · [สัญญา F-05/F-06 v1.0](../sprint-2/f05-f06-contract-proposal.md) · [System-Level SDS v0.4](../sprint-1/s1-02-system-level-sds.md)<br>
**สถานะ implementation (Final, 30 พ.ย. 2026):** implemented ผ่าน PR #69, #70 (F-07), #71 (F-08) และแก้ QA-1/QA-6 ใน #80, #83; released ใน release `main` `384dc083b874fc7861ce792cb03f5fcde61017ff` (PR #84, merge 30 พ.ย. 2026; tag `d2-sec131-punice-final`; GCP revision `sbdec8d5b-00009-2h2`). ผลของ S3-AC01–AC05 และ S3-T01–T13 ดู [Traceability matrix v2.1](../sprint-2/traceability-matrix.md) (ตาราง STS ด้านล่างคือแผนตอนจัดทำ contract)<br>
ขอบเขตไม่รวม: QR, self-check-in, import/export, การแจ้งเตือน, undo/แก้ผลเช็กชื่อ, bulk check-in และอัตราการเข้าร่วมเป็น % การเพิ่มต้องผ่าน change request

## 1. Requirements

| ID | ข้อกำหนด | Feature |
|---|---|---|
| FR-07 | Organizer เจ้าของกิจกรรมบันทึกการเช็กชื่อของผู้ลงทะเบียน ACTIVE และเห็นสถานะเช็กชื่อใน roster; ป้องกันการนับซ้ำและการทำข้ามเจ้าของ | F-07 |
| FR-08 | Organizer เจ้าของกิจกรรมดูสรุปจำนวนผู้ลงทะเบียน ACTIVE, ผู้เช็กชื่อแล้ว และผู้ยังไม่เช็กชื่อ ที่ตรงกับข้อมูลจริง | F-08 |
| BR-07 (ใหม่) | เช็กชื่อได้เฉพาะ registration ที่ ACTIVE ของกิจกรรมนั้น และเฉพาะเมื่อ server `now ≥ startsAt` (ตรงเวลาเริ่มถือว่าเปิด); ไม่มีเวลาปิดเช็กชื่อ; เช็กชื่อแล้วแก้กลับไม่ได้ใน Sprint 3 | F-07 |
| BR-04, NFR-01, NFR-02 | ตัวตน/บทบาท/เจ้าของมาจาก session ฝั่ง server; ข้อมูลอยู่หลัง restart; ไม่รั่วข้อมูลข้ามเจ้าของ | F-07, F-08 |

## 2. กติกา

1. Organizer เปิด roster ของกิจกรรมตน → กดเช็กชื่อผู้ลงทะเบียน → เห็นเวลาเช็กชื่อ; reload หรือ login ใหม่แล้วสถานะยังอยู่
2. **เช็กชื่อได้เมื่อ `now ≥ startsAt` เท่านั้น** ก่อนเริ่ม 1 ms ได้ `409 EVENT_NOT_STARTED` และไม่เขียนข้อมูล เหตุผลคือ cutoff ของ Sprint 2 (`registrationClosesAt ?? startsAt`) ไม่เกิน `startsAt` และ PATCH หลังเริ่มได้ `EVENT_STARTED` ดังนั้นเมื่อเช็กชื่อเปิด ACTIVE set จะไม่เปลี่ยนอีก
3. **เช็กชื่อซ้ำเป็น idempotent:** ตอบ `200` พร้อม `checkedInAt` เดิม ไม่เขียนซ้ำและไม่เปลี่ยนเวลา; คำขอพร้อมกันได้ค่าเดียว
4. **ไม่มี undo** ใน Sprint 3 (known limitation: กดผิดแก้ไม่ได้)
5. เช็กชื่อไม่เปลี่ยน status หรือ capacity; CANCELLED ไม่ถูกนับเป็นผู้ลงทะเบียนหรือผู้เข้าร่วม; ผู้ที่ยกเลิกแล้วสมัครใหม่ได้ registration ID ใหม่ที่ยังไม่เช็กชื่อ
6. ตัวตน owner, participant, `checkedInAt` และสถานะทั้งหมดมาจาก server; client ส่งได้แค่ `{}`
7. UI ไม่ retry POST อัตโนมัติเมื่อผลไม่แน่นอน ให้โหลด roster ใหม่แทน

## 3. API

| Route | Role | Request | Success |
|---|---|---|---|
| `POST /api/organizer/events/:eventId/registrations/:registrationId/check-in` | Organizer เจ้าของ | `Content-Type: application/json`, body `{}` | `200 { data: { registrationId, checkedInAt } }` (ISO-8601 UTC); เรียกซ้ำได้ค่าเดิม |
| `GET /api/organizer/events/:eventId/registrations` (F-04 เดิม) | Organizer เจ้าของ | — | roster เดิม (ACTIVE only, ลำดับเดิม) **เพิ่ม `checkedInAt: string \| null`** |
| `GET /api/organizer/events/:eventId/attendance-summary` | Organizer เจ้าของ | ไม่มี query | `200 { data: { eventId, capacity, activeRegistrations, checkedIn, notCheckedIn } }` |

ทุก route ข้างต้นตอบพร้อม `Cache-Control: no-store` ทั้งกรณีสำเร็จและ error แบบเดียวกับ endpoint ที่ต้องล็อกอินอื่น ๆ (ผ่าน middleware `noStore` ที่วางไว้ก่อน `requireAuth`). S3-T04 ตรวจ header นี้สำหรับ check-in และ S3-T10 ตรวจสำหรับ summary

**Baseline change ของ F-04:** roster DTO เพิ่ม field `checkedInAt` ดังนั้น expectation ของ T-11 ที่ตรวจ key ของ roster entry ต้องปรับเป็น `["checkedInAt", "participantDisplayName", "registeredAt", "registrationId"]` ใน commit เดียวกับ implementation และบันทึกเป็น revision ที่มีเหตุผล ไม่ใช่การลดความเข้มของเทส

### ลำดับการตรวจและ error

**Check-in (POST):** guard `403 CSRF_REJECTED` → `415` → `400 Malformed JSON payload.` → `401` → `403` role → `400 VALIDATION_ERROR` UUID ผิด (eventId หรือ registrationId) → transaction: หา Event ด้วย owner scope → lock Event (shared helper) → อ่าน registration หลัง lock → **`404 NOT_FOUND`** เมื่อ Event ไม่มี/ไม่ใช่ของตน, registration ไม่มี, อยู่คนละ Event หรือเป็น CANCELLED (ทุกกรณีใช้ body เดียวกัน) → body ต้องเป็น `{}` มิฉะนั้น `400` → `409 EVENT_NOT_STARTED` เมื่อ `now < startsAt` (clock อ่านครั้งเดียวหลัง lock) → ถ้ามี `checkedInAt` แล้วตอบ `200` ค่าเดิม → มิฉะนั้นเขียน `checkedInAt = now` แล้วตอบ `200` หลัง commit

**Summary (GET):** `401` → `403` → `400` UUID → `400` เมื่อมี query → `404` เมื่อ Event ไม่มี/ไม่ใช่ของตน (body เดียวกัน) → `200`

| Code / field | Message |
|---|---|
| NOT_FOUND (check-in, registration) | Registration not found. |
| NOT_FOUND (event ใน summary) | Event not found. |
| EVENT_NOT_STARTED | This event has not started yet. |
| VALIDATION_ERROR body | Request body must be an empty JSON object. |
| VALIDATION_ERROR UUID | Event ID must be a UUID. / Registration ID must be a UUID. |
| TEMPORARILY_UNAVAILABLE (lock timeout / DB) | Check-in is temporarily unavailable. Reload the roster before retrying. |

**เหตุผลของ 404 สำหรับ CANCELLED:** Sprint 2 ตกลงว่า roster ไม่เปิดเผยประวัติ CANCELLED ให้ Organizer ถ้าตอบ 409 ก็เท่ากับบอกว่าผู้นั้นเคยสมัครแล้วยกเลิก ในทางปฏิบัติ CANCELLED เกิดได้ก่อน `startsAt` เท่านั้น (ข้อ 2)

## 4. ข้อมูล, migration และ concurrency

- เพิ่ม `Registration.checkedInAt TIMESTAMPTZ(6) NULL` (`null` = ยังไม่เช็กชื่อ); แถวเดิมได้ `null` และ ID/เวลาเดิมไม่เปลี่ยน; ไม่เก็บ PII เพิ่ม
- เพิ่ม CHECK `("checkedInAt" IS NULL OR "status" = 'ACTIVE')` ให้ DB กันสถานะ CANCELLED ที่เช็กชื่อแล้ว
- Migration เป็น versioned SQL migration แบบ transaction เดียว, recovery แบบ roll-forward เท่านั้นเหมือน Sprint 2; ทดสอบ upgrade จากฐานสังเคราะห์ที่มีทั้ง ACTIVE และ CANCELLED; ต้องไม่ลบ partial unique `registrations_active_eventId_participantId_key`
- Check-in ใช้ `lockEventForUpdate` ร่วมกับสมัคร/ยกเลิก/PATCH; เขียนด้วย `UPDATE … WHERE "id" = $1 AND "checkedInAt" IS NULL` แล้วอ่านค่าที่ commit
- Summary ใช้ query เดียว: `COUNT(*)` ของ ACTIVE และ `COUNT(*) FILTER (WHERE "checkedInAt" IS NOT NULL)` → `notCheckedIn = activeRegistrations − checkedIn`; กิจกรรมว่างได้ 0/0/0; ไม่หารด้วยศูนย์และไม่มี %

## 5. UI

- Roster ของ Organizer แสดงสถานะ "เช็กชื่อแล้ว เวลา (ICT)" หรือปุ่ม "เช็กชื่อ"; ปุ่มใช้ได้เมื่อกิจกรรมเริ่มแล้ว (server เป็นผู้ตัดสินจริง); ปิดปุ่มระหว่างส่ง; ผลไม่แน่นอนให้โหลด roster ใหม่ ไม่ retry
- หน้า roster แสดงสรุป: สมัคร ACTIVE / เช็กชื่อแล้ว / ยังไม่เช็กชื่อ / ที่นั่ง พร้อม loading/empty/error
- ข้อความ error เป็นภาษาไทยตาม code; ใช้งานด้วย keyboard ได้; ปุ่มมี accessible name ที่มีชื่อผู้ลงทะเบียน

## 6. Acceptance criteria และ STS

| AC | เกณฑ์ | Requirements | STS |
|---|---|---|---|
| S3-AC01 | เจ้าของเช็กชื่อ ACTIVE ของกิจกรรมตนเมื่อ `now ≥ startsAt` และอ่านค่าเดิมหลัง reload/restart | FR-07, BR-07, NFR-01 | S3-T01, S3-T02, S3-T06 |
| S3-AC02 | เช็กชื่อซ้ำหรือพร้อมกันไม่เพิ่มจำนวนและไม่เปลี่ยนเวลา | FR-07, BR-07 | S3-T03, S3-T07 |
| S3-AC03 | session/role/owner/registration ผิด, CANCELLED, คนละ event และ body ผิดถูกปฏิเสธโดยไม่รั่วและไม่เขียน | FR-07, BR-04, NFR-02 | S3-T04, S3-T05, S3-T08 |
| S3-AC04 | Summary นับเฉพาะ ACTIVE ตรงกับข้อมูลจริง, ว่างได้ 0, ไม่รั่วข้ามเจ้าของ | FR-08, NFR-02 | S3-T09, S3-T10, S3-T11 |
| S3-AC05 | Migration รักษาข้อมูล/constraint เดิม และ Sprint 1–2 ไม่ regress | FR-07, FR-08, BR-02–BR-06 | S3-T12, S3-T13 |

| STS | ระดับ | การทดสอบ | ผลที่คาด |
|---|---|---|---|
| S3-T01 | unit + API/DB | ACTIVE; clock ที่ `startsAt − 1 ms` แล้ว `startsAt` | ก่อนเริ่ม `409 EVENT_NOT_STARTED` ไม่เขียน; ตรงเวลา `200` และ `checkedInAt` = server time |
| S3-T02 | API/DB + restart | เช็กชื่อแล้วอ่าน roster ใหม่ และหลัง restart app | `checkedInAt` เดิม; ผู้อื่นไม่เห็น |
| S3-T03 | API/DB | POST เดิมสองครั้งต่อเนื่อง | `200` ทั้งคู่, เวลาเดิม, summary ไม่เพิ่มซ้ำ |
| S3-T04 | API/DB | anonymous, Participant, Organizer อื่น, UUID ผิด, Event ไม่มี | `401`/`403`/`404`/`400`; body ของ Event คนอื่นเท่ากับไม่พบทุกตัวอักษร; ไม่เขียน; response มี `Cache-Control: no-store` |
| S3-T05 | API/DB | registration ไม่มี, คนละ Event, CANCELLED, body มี field เกิน; Organizer อื่นส่ง body ผิด | `404` เหมือนกันทุกตัวอักษร (ก่อนตรวจ body), body ผิดบนของตนได้ `400`; ไม่เปลี่ยน DB |
| S3-T06 | UI/E2E + manual | Organizer เช็กชื่อด้วย keyboard แล้ว reload; มือถือ 375px | สถานะตรง server; ไม่ retry เมื่อ 5xx; manual screen reader บันทึกแยก |
| S3-T07 | PostgreSQL concurrency | เช็กชื่อคนเดิมพร้อมกันสองคำขอ พิสูจน์ว่ารอ lock เดียวกัน | `200` ทั้งคู่, `checkedInAt` เดียวกัน, เขียนครั้งเดียว |
| S3-T08 | PostgreSQL concurrency | เช็กชื่อชนยกเลิกโดยรอ lock ข้าม `startsAt` | ไม่มี CANCELLED ที่เช็กชื่อแล้ว; ผลสอดคล้องลำดับที่ได้ lock และ clock หลัง lock |
| S3-T09 | API/DB | Event ว่าง; แล้ว ACTIVE 3, CANCELLED 1, เช็กชื่อ 2 | 0/0/0 แล้วเป็น 3/2/1 (capacity ตามจริง) ไม่รวม CANCELLED |
| S3-T10 | API/DB | summary: anonymous, Participant, Organizer อื่น, UUID ผิด, มี query | `401`/`403`/`404`/`400`/`400`; ไม่รั่วยอดของผู้อื่น; ทุก response (รวม `200` ของเจ้าของ) มี `Cache-Control: no-store` |
| S3-T11 | PostgreSQL concurrency | อ่าน summary ระหว่างเช็กชื่อ | ทุก response คง `activeRegistrations = checkedIn + notCheckedIn` |
| S3-T12 | migration | upgrade ฐานสังเคราะห์ Sprint 2 ที่มี ACTIVE/CANCELLED | ข้อมูลเดิมคงค่า; `checkedInAt` = null; partial unique และ CHECK เดิมยังทำงาน; CHECK ใหม่ปฏิเสธ CANCELLED + checkedInAt |
| S3-T13 | regression | ชุดเทส F-01–F-06 ทั้งหมด (unit/integration/E2E) | ไม่มี regression; รายงาน fail/skip ตามจริงพร้อม SHA |

## 7. บันทึกการตัดสินใจ (30 พ.ย. 2026)

| # | คำถามในร่าง | ข้อตัดสิน |
|---|---|---|
| 1 | เช็กชื่อก่อน `startsAt` ได้หรือไม่ | ไม่ได้; ได้เมื่อ `now ≥ startsAt` ไม่มีเวลาปิด |
| 2 | เช็กชื่อซ้ำ 200 หรือ 409 | `200` idempotent พร้อมค่าเดิม |
| 3 | undo/audit | ไม่ทำใน Sprint 3; known limitation |
| 4 | CANCELLED / คนละ event | `404` เหมือนไม่พบ (เปลี่ยนจากร่างที่เสนอ `409 REGISTRATION_NOT_ACTIVE`); owner-before-body |
| 5 | summary นับอะไร | ACTIVE ปัจจุบันด้วย query เดียว + `capacity`; ไม่มี % |
| 6 | route/DTO/ข้อความ/เจ้าของ | ตาม §3–§4; เจ้าของงานทั้งหมดคือ Khawpun124 และผู้รีวิวคือ Davidice23 ดู [แผน Sprint 3](plan.md) |

## 8. Definition of Done

Contract นี้ merge ผ่าน PR ที่ teammate review ก่อนโค้ด → Issue ของ F-07/F-08 → branch → RED commit (ล้มที่ assertion) → GREEN → migration test + full regression ใน CI → teammate review ที่มีสาระ → staging. ก่อนเข้า `main` ต้องตรวจ release candidate ร่วมกันและให้ Davidice23 ยืนยัน เพราะ push `main` deploy อัตโนมัติ และ migration เป็น roll-forward เท่านั้น. บันทึก SHA, CI run, ผล manual QA และข้อจำกัดที่เหลือใน [traceability matrix](../sprint-2/traceability-matrix.md) โดยไม่เขียน PASS ล่วงหน้า
