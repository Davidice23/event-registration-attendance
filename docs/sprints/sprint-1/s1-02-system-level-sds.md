# S1-02 — System-Level Software Design Specification

**สถานะ Final (v1.0, 30 พ.ย. 2026):** ออกแบบตามที่ released สำหรับ F-01–F-08 ใน release `main` `384dc083b874fc7861ce792cb03f5fcde61017ff` (PR #84, merge 30 พ.ย. 2026; tag `d2-sec131-punice-final`; GCP revision `sbdec8d5b-00009-2h2`); §5 ระบุ deployment ที่ใช้จริง. Final release คือ docs-only release `main` `99e892d94fdf7fefad332dc269cca9773b704d38` (PR #87, merge 30 พ.ย. 2026) deploy ด้วย run 46448030466 เป็น revision `sbdec8d5b-00010-69s`; โค้ดแอปเหมือน `384dc08` ทุกไฟล์ (`384dc08` คงเป็น frozen application source และ D2 baseline; tag `d2-sec131-punice-final` ไม่เปลี่ยน; tag ของ Final รอยืนยันชื่อ). บรรทัดสถานะด้านล่างเป็นประวัติ<br>
**สถานะ ณ 14 พ.ย. 2026:** v0.2 — ทีมยืนยันตามคำแจ้งของ Davidice23; เอกสารผ่าน PR #1; implementation F-01–F-04 ผ่าน PR #8–#12 เข้า `staging`; integrated local test/build ผ่านบน tree ปัจจุบัน. ยังไม่มี reviewed release บน `main`, tag/SHA ของ release หรือการตรวจรับจากอาจารย์; ดูผลจริงและ gate ที่เหลือใน [Sprint 1 index](README.md)<br>**Amendment ณ 28 พ.ย. 2026:** v0.3 amendment สำหรับ Lab 7 CR #49; ดู change record ใน §6.<br>**Amendment ณ 30 พ.ย. 2026:** v0.4 — ปรับ §2–§4 ให้ตรงกับ Sprint 2 ที่ merge เข้า `staging` `14206fb` (ยังไม่ release บน `main`); ดู change record ใน §6.<br>**Amendment ณ 30 พ.ย. 2026 (v0.5):** เพิ่ม Sprint 3 (F-07 check-in, F-08 summary) และ race สมัครชนยกเลิก ตาม `staging` `b698c80` (ยังไม่ release บน `main`); ดู change record v0.5 ใน §6.<br>**Amendment ณ 30 พ.ย. 2026 (v0.6):** เพิ่มการออกแบบ focus หลังทำรายการ (QA-1, #80) ใน §3 ตาม RC2 `84bf412` (ยังไม่ release บน `main`); ดู change record v0.6 ใน §6.<br>**Amendment ณ 30 พ.ย. 2026 (v0.7):** เพิ่มบริบทกิจกรรมในหน้า roster (QA-6) และ focus หลังบันทึกการตั้งค่า (QA-8) ใน §3 ตาม RC3 `5725869` (#83; ยังไม่ release บน `main`); ดู change record v0.7 ใน §6.<br>
**โครงการ:** Event Registration and Attendance System (Theme 3), เวิร์กช็อปมหาวิทยาลัยที่มีที่นั่งจำกัด<br>
**ฐานข้อกำหนด:** [S1-01 v0.1 (D-01 ถึง D-06)](s1-01-product-scope-and-baseline.md)<br>
**สัญญาและชุดทดสอบที่วางแผน:** [Sprint 1 Feature Contracts & STS](s1-02-feature-contracts-and-sts.md)

## 1. ขอบเขตและสถาปัตยกรรม

Sprint 1 ใช้บัญชีจำลองสองบทบาทและส่งมอบเส้นทาง Organizer เผยแพร่กิจกรรม → Participant เห็น/ลงทะเบียน/ดูรายการตน → Organizer เจ้าของดู roster. ไม่รวม draft/edit, ยกเลิก, ปิดรับตามเวลา, ปรับความจุ, เช็กชื่อ หรือรายงานการเข้าร่วม การเริ่มกิจกรรมไม่ปิดรับอัตโนมัติใน Sprint 1; ใช้กิจกรรมอนาคตเพื่อสาธิต

```text
Browser: React/Vite (แบบฟอร์มและหน้าตามบทบาท)
    │ HTTP JSON /api + session cookie; same origin
    ▼
Express/TypeScript: route → ตรวจ session/role/ownership → domain service
    │ Prisma + parameterized SQL ในจุดที่ต้องใช้ row lock
    ▼
PostgreSQL: Users, Sessions, Events, Registrations
```

- UI รับผิดชอบการนำทาง/ป้อนข้อมูล/แสดงผล แต่ไม่ตัดสินสิทธิ์หรือความจุ; backend ตรวจซ้ำเสมอ
- แยกโมดูล auth, events และ registration/roster ใน backend เดียว บังคับกฎธุรกิจใน service กลางและข้อจำกัดที่เหมาะสมใน DB ไม่จำเป็นต้องแยก microservices
- พัฒนาผ่าน proxy `/api` ของ Vite เพื่อให้ browser เรียก origin เดียว; production เสนอให้ Express เสิร์ฟ static build ของ UI และ API ผ่าน origin เดียว ไม่เปิด CORS ข้าม origin เป็นค่าเริ่มต้น
- React/Vite + Express/TypeScript + PostgreSQL/Prisma ตาม D-06 ช่วยให้ reuse แนวทาง deployment ได้ แต่ไม่ใช้โค้ดโดเมน TokTickIT กำหนดและล็อกเวอร์ชัน Node/npm/DB/Prisma จากสิ่งที่ติดตั้งและ build ได้จริงเมื่อเริ่ม scaffold พร้อม lockfile เดียวที่ root

### Application clock สำหรับ BR-06 (Lab 7 CR #49)

การตรวจเวลาเผยแพร่ล่วงหน้า 24 ชั่วโมงใช้ instant ฝั่ง application ที่กำหนดเป็น `T` ต่อ request; production default คือ `Date.now()` ของ application instance ที่รับ request ไม่ใช้เวลาจาก browser หรือ PostgreSQL `now()`. สำหรับ API/integration ส่ง clock ผ่าน `createApp(options)` → events router → validator/service และเรียก validator ด้วย instant `T`; unit tests เรียก `validateCreateEvent(body, T)` โดยตรง. เปรียบเทียบ `startsAt` หลังตรวจรูปแบบ/offset และ parse เป็น UTC instant ที่ความละเอียดมิลลิวินาทีของ JavaScript `Date`; ต้องผ่านเมื่อ `startsAt - T >= 24h`. วิธีนี้ทำให้ unit, integration และ API tests กำหนด boundary ซ้ำได้. กฎนี้ไม่เพิ่ม field/table, ไม่ต้อง migration และไม่เปลี่ยน timezone ที่ UI ใช้แสดง (`Asia/Bangkok`); เป็น design contract; implementation evidence อยู่ใน test/implementation PR ของ CR #49.

## 2. โมเดลข้อมูลและกฎที่เก็บในฐานข้อมูล

| Entity | ฟิลด์หลัก | ความสัมพันธ์/ข้อจำกัด |
|---|---|---|
| `User` | `id` UUID, `email` canonical, `displayName`, `role`, `passwordHash` | Email trim/lowercase และ unique; บทบาท `ORGANIZER` หรือ `PARTICIPANT` อย่างเดียว; ไม่เก็บรหัสผ่าน plaintext |
| `Session` | `tokenHash`, `userId`, `createdAt`, `expiresAt` | `tokenHash` เป็นคีย์ unique; FK ไป User; index สำหรับหมดอายุ; เก็บเฉพาะ hash ของ opaque token |
| `Event` | `id` UUID, `organizerId`, `title`, `description`, `startsAt`, `location`, `capacity`, `registrationClosesAt` (nullable, Sprint 2), `createdAt` | FK ไป User, index `organizerId`; `capacity` เป็น DB integer พร้อม `CHECK (capacity > 0)`; ทุกแถวที่สร้างสำเร็จคือเผยแพร่แล้ว ไม่ต้องมี draft/status; effective cutoff = `registrationClosesAt ?? startsAt` (คำนวณ ไม่เก็บสถานะเปิด/ปิด) |
| `Registration` | `id` UUID, `eventId`, `participantId`, `registeredAt`, `status` (`ACTIVE`/`CANCELLED`, Sprint 2), `cancelledAt` (nullable), `checkedInAt` (nullable, Sprint 3) | FK ไป Event และ User; **Sprint 3:** `CHECK ("checkedInAt" IS NULL OR "status" = 'ACTIVE')` (`registrations_checkedInAt_active_check`) ห้าม CANCELLED มีเวลาเช็กชื่อ; **Sprint 2:** partial unique `registrations_active_eventId_participantId_key` บน `(eventId, participantId) WHERE status = 'ACTIVE'` แทน unique เดิม; `CHECK` ให้ ACTIVE ไม่มี `cancelledAt` และ CANCELLED ต้องมี; index สำหรับรายการของ Participant; แถวจาก Sprint 1 migrate เป็น ACTIVE โดย ID/เวลาเดิมไม่เปลี่ยน |

หนึ่ง Organizer มีหลาย Event; หนึ่ง Event มีหลาย Registration; หนึ่ง Participant มีหลาย Registration ข้าม Event. FK ชี้ User แต่ไม่พิสูจน์ role เอง: ผู้จัดและผู้ลงทะเบียนต้องมาจาก session ที่ผ่านการตรวจใน service ไม่มี route ลบหรือโอนเจ้าของใน Sprint 1. วันเวลาเก็บเป็น timestamp พร้อม timezone และ API ส่ง UTC ISO 8601; UI แสดง `Asia/Bangkok` ให้เห็นชัด

**ที่นั่งสุดท้าย:** ใช้ transaction เดียวที่ `READ COMMITTED` ล็อกแถว Event ด้วย `SELECT … FOR UPDATE` ก่อน แล้วใช้ **คำสั่งแยกหลังได้ lock** เพื่อตรวจซ้ำและนับ Registration; ทุกการสมัครใช้เส้นทางล็อกเดียวกัน นับแล้วจึง insert และตอบ `201` หลัง commit เท่านั้น ใช้ parameterized SQL ใน connection ของ transaction เดียวกัน ดูลำดับและ error precedence ใน F-03. ไม่ใช้ mutex ในหน่วยความจำหรือค่าที่ UI แสดงเป็นตัวรับประกัน. อ้างอิง [PostgreSQL: transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html) และ [row-level locking](https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS)

**Sprint 2 (implemented ตาม [สัญญา F-05/F-06 v1.0](../sprint-2/f05-f06-contract-proposal.md), PR #59–#64):**
- **Migration** `prisma/migrations/20261129000000_sprint2_f05_foundation` (transaction เดียว): เพิ่ม enum/คอลัมน์และ CHECK, สร้าง partial unique ใหม่ก่อน drop unique เดิม. Prisma schema ไม่ได้ model predicate นี้ (ไม่เปิด preview `partialIndexes`) จึงตรวจด้วย catalog `pg_index` ใน `f05-migration.integration.test.ts` และ S2-T10; reviewer ต้องตรวจว่า migration ถัดไปไม่ลบ index นี้. **Recovery หลังมี CANCELLED เป็น roll-forward เท่านั้น** — ห้ามย้อน image/schema ไป Sprint 1.
- **Shared Event lock** `server/src/events/lock.ts` (`lockEventForUpdate`, `EVENT_LOCK_TIMEOUT_MS` 5 s, `effectiveRegistrationCutoff`) ใช้ร่วมกันโดยสมัคร (F-03), ยกเลิก (F-05) และ PATCH (F-06). ทุกกฎธุรกิจตรวจ**หลังได้ lock** และอ่าน clock ครั้งเดียวหลัง lock; นับเฉพาะ ACTIVE. ยกเลิกหา Event จาก registration ที่ scope ด้วยเจ้าของก่อน lock แล้วอ่านซ้ำหลัง lock; PATCH ตรวจเจ้าของก่อน lock และตอบ 404 ก่อนดู body.
- **การแข่งขันที่พิสูจน์แล้วกับ PostgreSQL จริง:** ที่นั่งสุดท้าย (T-09), สมัครชนลด capacity (S2-T09, #63), ยกเลิกชนลด capacity (#64) และสมัครชนยกเลิก (#73) — ทุกเทสพิสูจน์ว่าทั้งสองคำขอรอ lock เดียวกันก่อนปล่อย และ ACTIVE ≤ capacity หลัง commit. เทสที่ลำดับ lock ไม่ถูกควบคุมจะยอมรับผลตามสัญญาทุกลำดับและตรวจ invariant แทนการสมมติลำดับเดียว.
- **EventSummary** มาจาก helper เดียว `server/src/events/summary.ts` ที่ใช้ทั้ง events และ registrations: เพิ่ม `registrationClosesAt`, `activeCount` (ACTIVE) และ `isOpen` (ตามเวลาเท่านั้น ไม่รวมเต็ม).

**Sprint 3 (implemented ตาม [สัญญา F-07/F-08 v1.0](../sprint-3/f07-f08-contract.md), PR #69–#71):**
- **Migration** `prisma/migrations/20261201000000_sprint3_f07_check_in` (transaction เดียว, roll-forward เท่านั้น): เพิ่ม `checkedInAt` และ CHECK ข้างต้น; แถวเดิมได้ `null`; ไม่ลบ partial unique ของ Sprint 2 (ตรวจใน `f07-migration.integration.test.ts`, S3-T12).
- **Check-in** `server/src/events/check-in.ts`: หา Event แบบ scope ด้วยเจ้าของ → shared Event lock → อ่าน registration หลัง lock → `404 Registration not found.` แบบเดียวกันสำหรับ event ไม่มี/ไม่ใช่ของตน, registration ไม่มี/คนละ event/CANCELLED (ก่อนตรวจ body) → body ต้อง `{}` → `409 EVENT_NOT_STARTED` เมื่อ `now < startsAt` (clock อ่านหลัง lock) → เขียนแบบ idempotent `WHERE "checkedInAt" IS NULL`. Cutoff ของ Sprint 2 ไม่เกิน `startsAt` จึงไม่มีการยกเลิกที่สำเร็จหลังเช็กชื่อเปิด; race เช็กชื่อชนยกเลิก (S3-T08) และเช็กชื่อซ้ำพร้อมกัน (S3-T07) พิสูจน์แล้ว.
- **Roster** (F-04) เพิ่ม `checkedInAt` ใน DTO — baseline change ที่สัญญากำหนด (T-11 ปรับ expectation ใน #69).
- **Summary** `server/src/events/attendance-summary.ts`: statement เดียว (owner + capacity + `COUNT` ACTIVE + `COUNT FILTER (checkedInAt IS NOT NULL)`) จึงได้ snapshot เดียว; `notCheckedIn` คำนวณจากสองยอดนี้; ไม่นับ CANCELLED; ไม่มี %.

## 3. UI, การยืนยันตัวตน และสิทธิ์

| หน้าจอ | ผู้ใช้และพฤติกรรม |
|---|---|
| `/login` | ฟอร์ม email/password; เมื่อสำเร็จนำไปหน้าตามบทบาท; ไม่บอกว่า email มีอยู่หรือไม่จากข้อความรหัสผิด |
| `/events`, `/my/registrations` | Participant ดูรายการกิจกรรมและกดสมัคร; อ่านรายการของตนผ่าน API ทุกครั้งที่เปิดหน้า |
| `/organizer/events`, `/organizer/events/new`, `/organizer/events/:eventId/registrations` | Organizer เห็นกิจกรรมตน, เผยแพร่จากฟอร์ม, ดู roster ของกิจกรรมที่เลือก; **Sprint 2:** การ์ดแสดงสมัครแล้ว/ที่นั่ง, เวลาปิดรับ (ICT) และสถานะ เปิดรับ/เต็ม/ปิดรับ พร้อมฟอร์มปรับ capacity/deadline จนถึง `startsAt` (`EventSettingsForm`) |
| `/my/registrations` (ปรับใน Sprint 2) | แยก "รายการที่สมัครอยู่" กับ "ประวัติที่ยกเลิก"; ปุ่มยกเลิกเฉพาะ ACTIVE พร้อมยืนยันก่อนส่ง; ผลไม่แน่นอนให้โหลดรายการใหม่ ไม่ส่งซ้ำ |
| `/organizer/events/:eventId/registrations` (ปรับใน Sprint 3) | แต่ละรายชื่อแสดง "เช็กชื่อแล้วเมื่อ …" หรือปุ่ม "เช็กชื่อ <ชื่อ>"; ส่ง POST ครั้งเดียว ผลไม่แน่นอน/`NOT_FOUND` ให้โหลดรายชื่อใหม่ ไม่ส่งซ้ำ. ส่วน "สรุปการเข้าร่วม" แสดง ACTIVE/เช็กชื่อแล้ว/ยังไม่เช็กชื่อ/ที่นั่ง คงยอดเดิมระหว่างอัปเดต (`aria-busy`) และซ่อนเมื่อ event ไม่พบ (alert เดียว ไม่มีปุ่ม retry) |

**Focus หลังทำรายการ (QA-1, #80):** หลังสมัคร ยกเลิก หรือเช็กชื่อเสร็จ ปุ่มที่กดมักถูกลบหรือปิด ทำให้ focus หลุดไปที่ `<body>`. `client/src/ui/focus.ts` (`useFocusAfterAction`) ย้าย focus ไปที่ข้อความผลลัพธ์ก่อน แล้วกล่อง error แล้วหัวข้อ `h1` ของหน้า (ทั้งหมดใช้ `tabIndex={-1}` จึงไม่เพิ่มจุดหยุดของปุ่ม Tab) โดยย้ายเฉพาะเมื่อ focus หายจริง (อยู่ที่ `<body>` หรือบน element ที่ disabled/หลุดจาก DOM) ไม่แย่ง focus ถ้าผู้ใช้ย้ายไปที่อื่นแล้ว. ยอดสรุปการเข้าร่วมไม่ใช่ live region แต่อยู่ถัดจากข้อความผลลัพธ์ที่ได้ focus (QA-7). ฟอร์มตั้งค่า F-06 (`EventSettingsForm`) ใช้กลไกเดียวกันตั้งแต่ #83 (QA-8): หลังบันทึกด้วยปุ่ม (ซึ่งถูก disabled ระหว่างส่ง) focus ไปที่ข้อความผล `role=status`/`alert` แล้วปุ่มบันทึก; ถ้าบันทึกไม่แน่นอนและรายการถูกโหลดใหม่ (ฟอร์มถูก unmount) focus ไปที่ข้อความแจ้งของหน้า.

**บริบทกิจกรรมในหน้า roster (QA-6, #83):** `OrganizerRoster` อ่านกิจกรรมจาก `GET /api/organizer/events` (กรองตาม owner ที่ server) แล้วหา `eventId` ด้วย `findOwnedEvent` (`client/src/ui/rosterContext.ts`) — ไม่อ่านชื่อจาก URL หรือ state การนำทาง จึงไม่แสดงกิจกรรมของ owner อื่น. เมื่อพบ: `h1` เป็น "รายชื่อผู้ลงทะเบียน: {title}", บรรทัดเวลาเริ่ม/สถานที่ และชื่อแท็บ "รายชื่อผู้ลงทะเบียน: {title} – Event Registration and Attendance"; ชื่อแท็บเดิมถูกคืนเมื่อ roster unmount (ปุ่มกลับหรือ Back). ปุ่มเช็กชื่อถูก disabled (และ `handleCheckIn` ปฏิเสธ) จนกว่าจะพบกิจกรรม — ระหว่างโหลด, โหลดไม่สำเร็จ (มีปุ่มโหลดใหม่) หรือไม่พบ — โดย `aria-describedby` ชี้ข้อความเหตุผล. ปุ่ม "ดูรายชื่อผู้ลงทะเบียน" บนการ์ดมี `aria-label` = ข้อความที่เห็น + ชื่อกิจกรรม (WCAG 2.5.3). ไม่เปลี่ยน API: server ยังบังคับ owner ของ roster/check-in เหมือนเดิม.

แยก loading, empty, success และ error; แสดง validation ที่ช่องข้อมูล, ปิดปุ่มระหว่างส่ง, และไม่แสดงว่าสำเร็จจน API ยืนยัน. ถ้า `401` ให้ล้าง UI state และนำไป login; `403` แสดงไม่อนุญาต; `404` แสดงไม่พบโดยไม่เผยเหตุผลเรื่องเจ้าของ. ไม่เก็บรหัสผ่านหรือ session token ใน localStorage

| การกระทำ | ไม่ล็อกอิน | Participant | Organizer |
|---|---|---|---|
| Login | ได้ | ได้ | ได้ |
| Current user / logout | `401` | เฉพาะ session ปัจจุบัน | เฉพาะ session ปัจจุบัน |
| ดูกิจกรรมที่เผยแพร่ / สมัคร / ดูรายการฉัน | `401` | สมัครด้วยตัวตนตน; อ่านเฉพาะรายการตน | `403` |
| เผยแพร่ / ดูกิจกรรมผู้จัด / ดู roster | `401` | `403` | สร้างในนามตนและอ่านเฉพาะกิจกรรมตน; roster ข้ามเจ้าของคืน `404` |
| ยกเลิกรายการ (Sprint 2) | `401` | เฉพาะรายการตน; ของคนอื่น/ไม่พบคืน `404` แบบเดียวกัน (ก่อนตรวจ body) | `403` |
| ปรับ capacity/deadline (Sprint 2) | `401` | `403` | เฉพาะกิจกรรมตน; ข้ามเจ้าของ/ไม่พบคืน `404` แบบเดียวกัน (ก่อนตรวจ body) |
| เช็กชื่อ (Sprint 3) | `401` | `403` | เฉพาะ registration ACTIVE ของกิจกรรมตน; ไม่พบ/ข้ามเจ้าของ/คนละ event/CANCELLED คืน `404` แบบเดียวกัน (ก่อนตรวจ body) |
| ดูสรุปการเข้าร่วม (Sprint 3) | `401` | `403` | เฉพาะกิจกรรมตน; ข้ามเจ้าของ/ไม่พบคืน `404` แบบเดียวกัน; ไม่รับ query |

- Password ใช้ password-hashing library แบบ Argon2id พร้อม salt/พารามิเตอร์ที่บันทึกใน hash; เลือกเวอร์ชันและค่าที่เหมาะกับ runtime ก่อน implementation ห้ามใช้ SHA-256 ตรง ๆ กับ password
- เมื่อ login สำเร็จ สร้าง token สุ่ม 32 bytes, เก็บ SHA-256 ของ token ใน Session และส่ง token เฉพาะ cookie `sid` (`HttpOnly`, `SameSite=Lax`, `Path=/`, ไม่มี `Domain`, `Secure` บน HTTPS production); ถ้ามี session cookie เดิมที่ยังใช้ได้ให้เพิกถอนเมื่อ login สำเร็จ แล้วออก token ใหม่
- Session มีอายุแบบ absolute 8 ชั่วโมง; backend อ่าน user/role จาก DB ทุกคำขอที่ต้อง auth และไม่รับ role/ID ที่ client อ้าง. Logout ลบ session record และล้าง cookie; token เดิมใช้ต่อไม่ได้. Cookie ไม่ใช่หลักฐานสิทธิ์หาก DB ไม่พบหรือหมดอายุ
- ป้องกัน CSRF: ทุก `POST /api/*` รวม login/logout/register ต้องมี `Origin` ตรงกับ `APP_ORIGIN` และ `Content-Type: application/json`; ไม่รับ origin อื่น/ไม่มี origin หรือชนิดฟอร์ม. Frontend เรียก same-origin; test client ส่ง origin ทดสอบที่ตั้งไว้. `GET` ไม่มีผลแก้ข้อมูล และ API response ที่มีตัวตน/ข้อมูลบัญชีให้ `Cache-Control: no-store`

## 4. ข้อตกลง API และการเก็บข้อมูลอย่างปลอดภัย

- prefix `/api`; success เป็น `{"data": ...}` ยกเว้น `204` ไม่มี body; error เป็น `{"error":{"code":"...","message":"..."}}` อาจมี `fields` เฉพาะ validation. ใช้ `401` เมื่อไม่มี session, `403` เมื่อผิดบทบาท, `404` เมื่อไม่พบ/ไม่ใช่เจ้าของใน roster, `409` เมื่อผิดกฎการสมัคร; รายละเอียดราย route ใน Feature Contracts. สำหรับ BR-06, `POST /api/events` ที่วันที่ parse ถูกต้องแต่ lead time ต่ำกว่า 24 ชั่วโมงตอบ `400 VALIDATION_ERROR` และ `fields.startsAt` เท่ากับ `Must be at least 24 hours after the current server time.` (แยกจาก format/offset error `Must be a valid ISO 8601 date-time with an explicit offset or Z.`); API เป็นผู้บังคับกฎและต้องไม่มี Event ใหม่
- **Sprint 2 error codes:** `409 REGISTRATION_CLOSED`, `ALREADY_CANCELLED`, `EVENT_STARTED`, `CAPACITY_BELOW_ACTIVE` ใช้ข้อความตามตารางในสัญญา F-05/F-06 v1.0. lock timeout หรือ DB ล้มชั่วคราวคืน `503 TEMPORARILY_UNAVAILABLE` และ UI ถือว่าผลไม่แน่นอน (โหลดใหม่ ไม่ retry)
- **Sprint 3 error codes:** `409 EVENT_NOT_STARTED` ("This event has not started yet.") สำหรับเช็กชื่อก่อน `startsAt`; `404 Registration not found.` สำหรับเช็กชื่อ และ `404 Event not found.` สำหรับ summary; lock timeout ของเช็กชื่อคืน `503 TEMPORARILY_UNAVAILABLE`. ทุก route ของ F-07/F-08 ตอบ `Cache-Control: no-store` ทั้ง success และ error
- ตรวจ body/query/UUID ตามสัญญาและไม่ใช้ค่าจาก client เพื่อเลือกเจ้าของ. ใช้ลำดับรายการที่แน่นอนด้วยวันเวลาแล้วตาม ID; UI รับข้อมูลจาก DTO ที่ระบุฟิลด์ ไม่ส่ง DB model ดิบ
- ไม่ log body ของ auth, cookie, password, connection string หรือ stack trace ใน response. DB/transaction ล้มเหลวให้ข้อความทั่วไปและไม่เดาว่ากิจกรรมเต็ม; หากไม่รู้ผลการสมัคร ให้ผู้ใช้โหลดรายการของตนก่อนตัดสินใจลองใหม่

## 5. Configuration, migration, test environment และ deployment

| ตัวแปรที่วางแผน | แหล่งค่าและการใช้งาน |
|---|---|
| `DATABASE_URL` | Secret; runtime/migration รับจาก local env ที่ไม่ commit หรือ secret store ของ GCP ภายหลัง |
| `APP_ORIGIN` | URL ที่ทีมควบคุม ไม่ใช่ secret; ใช้เทียบ Origin แบบ exact; dev เช่น origin ของ Vite ตาม README |
| `PORT`, `NODE_ENV` | ค่ารันไทม์; dev/test ตาม README, production ใช้ port จาก hosting และ HTTPS สำหรับ cookie |
| `TEST_DATABASE_URL` | Secret ของฐานทดสอบที่แยกจาก dev/cloud; runner ต้องปฏิเสธ DB production หรือ URL เดียวกับ runtime dev และใช้ฐานที่กำหนดไว้สำหรับทดสอบเท่านั้น |
| `DEMO_SEED_PASSWORD` | Secret สำหรับ local/demo seed ที่ผู้รันอนุญาต; ไม่มีค่าจริงใน Git; ไม่ seed production อัตโนมัติ |

สร้าง migration ที่ version ใน Git สำหรับตาราง FK/index/constraints; มี seed แบบทำซ้ำได้สำหรับ Organizer A/B และ Participant A/B ด้วยข้อมูลสังเคราะห์ ไม่ reset แถวที่ผู้ใช้สร้างและไม่ฝังรหัสผ่านจริง. Integration test ใช้ PostgreSQL จริงที่แยกไว้; จัดข้อมูลเฉพาะ test เพื่อให้รันซ้ำได้ ไม่ reset schema นอกฐานทดสอบที่ระบุ. Project ใช้ Vitest และ Playwright. คำสั่งที่มีจริงใน root `package.json` ได้แก่ `npm ci`, `npm run build`, `npm test` (safety + client/server workspace tests), `npm run test:integration`, `npm run test:e2e`, `npm run db:validate`, `npm run db:migrate`, `npm run db:migrate:test`, `npm run db:seed`, และ `npm run dev`. `npm run test:unit` **ไม่มีเป็น script**. ผล integrated run ล่าสุดบันทึกใน [Sprint 1 index](README.md); อย่าสับสนคำสั่งที่มีใน repo กับคำสั่งที่รันแล้ว หรือกับ GitHub Actions/CI evidence

**Lab 5 เป็นงานต่อยอด ไม่ใช่เกณฑ์ที่อ้างว่า Sprint 1 ทำเสร็จแล้ว:** ใช้ release/tag/SHA ของ Sprint 1 ที่ผ่านการทดสอบและ teammate review เป็น baseline ก่อนเริ่ม. ตาม handout updated ให้ติดตาม requirement IDs R-01–R-12 และ criteria C-01–C-06 ใน Issue/หลักฐาน Lab 5; อย่างน้อยต้องพิสูจน์ Docker build จาก clean checkout, การตั้งค่า/secret โดยไม่ commit secret, persistence หลัง restart และ redeploy, CI checks และการบล็อก PR ชั่วคราวที่จงใจทำให้ fail, การ release/deploy จาก `main` พร้อมระบุ revision/SHA, workflow/หลักฐานทีม และ public access ตามข้อกำหนดที่เกี่ยวข้อง. ให้ทำตาราง R/C → implementation/CI evidence ใน `docs/labs/lab-05/deployment.md` ตอนถึง phase นั้น; อย่าทำเครื่องหมาย R/C ว่าผ่านจากเอกสารนี้หรือจาก local tests อย่างเดียว

Cloud Run + Artifact Registry + Cloud SQL for PostgreSQL + Secret Manager เป็น reference stack ไม่ใช่ข้อบังคับ; ยืนยันทางเลือกก่อนเริ่ม deployment. ไม่เก็บ session/ข้อมูลใน container; migration เป็นขั้นแยกก่อนอัปเดต service ตามแผนที่ทีมตรวจ. การเขียนสัญญา Sprint 1 นี้ไม่อนุญาตให้สร้าง/เปลี่ยน GCP resources, billing, IAM, secrets, repository visibility หรือฐานข้อมูลจริง

**Deployment ที่ใช้จริง (Final):** GitHub Actions `deploy.yml` ทำงานเมื่อ push เข้า `main` → รัน test-and-docker gate (unit + integration) → login GCP ด้วย Workload Identity Federation (service account `sbdec8d5b-deployer`) → push image ไป Artifact Registry (`asia-southeast1-docker.pkg.dev/cpe-se-course-2026/sbdec8d5b/sbdec8d5b:<commit SHA>`) → รัน Cloud Run job `sbdec8d5b-migrate` (Prisma migrate deploy) → อัปเดต Cloud Run service `sbdec8d5b` (region `asia-southeast1`) → smoke test `/api/health`, `/api/ready`, `/`, `/events`. ฐานข้อมูลคือ Cloud SQL for PostgreSQL `sbdec8d5b-pg` ที่ Cloud Portal ของรายวิชาจัดให้ (ทีมไม่ได้สร้างเอง); `DATABASE_URL` มาจาก Secret Manager `sbdec8d5b-database-url`; service ตั้ง `NODE_ENV=production`, `ALLOW_NON_LOCAL_DATABASE=1` และ `APP_ORIGIN` เป็น URL ของ service. Container ไม่เก็บ session หรือข้อมูล ข้อมูลทั้งหมดอยู่ใน PostgreSQL จึงคงอยู่ข้าม restart และ redeploy. Rollback ใช้ `workflow_dispatch` ระบุ SHA ของ image เดิม และไม่รัน migration ซ้ำ. รายละเอียดและชื่อ resource ดู [deployment.md](../../labs/lab-05/deployment.md)

## 6. จุดตรวจเอกสารก่อนส่งต่อ

- **บันทึกการยืนยัน S1-02 v0.1:** Davidice23 แจ้งในแชตว่า `ทั้งคู่ยืนยัน S1-02 v0.1` สำหรับ Davidice23 และ Khawpun124 ครอบคลุม System-Level SDS และสัญญา F-01–F-04 โดยไม่ได้แจ้งข้อแก้ไข
- **บันทึกการยืนยัน Sprint 1 v0.2:** หลังแก้ T-03/T-09 รอบล่าสุด Davidice23 แจ้งในแชตว่าทั้งคู่ยืนยัน Sprint 1 v0.2 แล้ว และอนุญาตเฉพาะ local commit นี่เป็นบันทึกตามคำแจ้งของ Davidice23 ไม่ใช่ GitHub PR review, ผลทดสอบ หรือการตรวจรับของอาจารย์
- ตรวจความสอดคล้องของ permission matrix, DTO, วันเวลา และ capacity/duplicate precedence กับสัญญา F-01–F-04; ทีมบันทึกคำยืนยัน/ข้อแก้ไขจริงสำหรับ **S1-02** แยกจากการอนุมัติ S1-01
- **เอกสารเข้า repository แล้ว:** v0.2 ถูกรีวิวและ merge เข้า `staging` ผ่าน PR #1 เพื่อเก็บ contract history ก่อน implementation; implementation ยังต้องทำผ่าน Issue/feature branch/PR ตามลำดับ. สำหรับ Lab 5 ใช้ Sprint 1 release ที่ทดสอบและรีวิวแล้วบน `main` พร้อม tag/SHA เท่านั้น
- **แก้ไขหลัง audit v0.2:** ทำ T-09 ให้พิสูจน์การแย่ง lock แบบกำหนดจังหวะได้, ทำ T-10 ให้มีข้อมูลของผู้ใช้ทั้งสองฝั่งและตรวจ owner scope, ขยาย negative coverage ของ auth/CSRF, ทำ DoD ให้มีคู่มือและหลักฐานที่ทำซ้ำได้, และแยก Lab 5 R/C เป็นเกณฑ์ภายหลังที่ต้องพิสูจน์จริง. การแก้เอกสารนี้ยังไม่ใช่ implementation/test evidence
- **Change record — Lab 7 CR #49 (28 พ.ย. 2026):** S1-01 BR-06 และ F-02/AC-13/T-05b/T-06b เพิ่มบน accepted baseline `lab5-sec131-punice-final` → `b56826459da848342028a5b93e885f9cceaa3dcd`; pre-change implementation คือ `staging` → `c2d5aea2ad2249064e3f950ea05a4b129687050f`. Review history and docs-first commit sequence are recorded in Feature Contract §8 and PR #50; no migration.
- **Change record — v0.4 (30 พ.ย. 2026):** ปรับ §2 (ตาราง Event/Registration และส่วน Sprint 2), §3 (หน้าจอและ permission matrix) และ §4 (error codes) ให้ตรงกับ `staging` `14206fb` ที่ implement สัญญา F-05/F-06 v1.0 ผ่าน PR #59–#64. ไม่มีการเปลี่ยนกฎหรือ API จากสัญญา และยังไม่ใช่ release บน `main`. ผลทดสอบดู [Traceability matrix](../sprint-2/traceability-matrix.md)
- **Change record — v0.5 (30 พ.ย. 2026):** §2 เพิ่ม `checkedInAt` + CHECK, migration Sprint 3, การออกแบบ check-in/summary และ race สมัครชนยกเลิก (#73); §3 เพิ่มหน้าจอ roster ที่มีเช็กชื่อ/สรุป และแถวสิทธิ์ของเช็กชื่อ/สรุป; §4 เพิ่ม error codes ของ Sprint 3 — ตรงกับ `staging` `b698c80` (PR #69, #70, #71, #73). ไม่มีการเปลี่ยนกฎหรือ API จากสัญญา F-07/F-08 v1.0 และยังไม่ใช่ release บน `main`
- **Change record — v0.6 (30 พ.ย. 2026):** §3 เพิ่มการย้าย focus หลังสมัคร/ยกเลิก/เช็กชื่อ จากผล manual QA ของ RC1 (QA-1) ที่แก้ใน PR #80 (`db49993`, merge `84bf412`) — เปลี่ยนเฉพาะ client UI ไม่เปลี่ยนกฎ, API, schema หรือ migration. ผล retest บน RC2 ด้วยคีย์บอร์ดและ Windows Narrator ดู [RC2 manual QA](../sprint-3/rc2-manual-qa.md) และ [Traceability matrix v1.5](../sprint-2/traceability-matrix.md). ยังไม่ใช่ release บน `main`
- **Change record — v0.7 (30 พ.ย. 2026):** §3 เพิ่มบริบทกิจกรรมในหน้า roster และการบล็อกเช็กชื่อจนยืนยันกิจกรรมของ owner (QA-6) และ focus หลังบันทึกการตั้งค่า (QA-8) ตาม PR #83 (`101f120`, `13c75a4`, merge `5725869`) — เปลี่ยนเฉพาะ client UI ไม่เปลี่ยนกฎ, API, schema หรือ migration. ผล retest บน RC3 ดู [RC3 manual QA](../sprint-3/rc3-manual-qa.md) และ [Traceability matrix v1.6](../sprint-2/traceability-matrix.md). ยังไม่ใช่ release บน `main`
- **Change record — v1.0 Final (30 พ.ย. 2026):** ไม่เปลี่ยนกฎ, API, schema หรือ migration. RC3 released เป็น release `main` `384dc083b874fc7861ce792cb03f5fcde61017ff` (PR #84, merge 30 พ.ย. 2026; tag `d2-sec131-punice-final`; GCP revision `sbdec8d5b-00009-2h2`); §5 เพิ่ม deployment ที่ใช้จริง. Final release คือ docs-only release `main` `99e892d94fdf7fefad332dc269cca9773b704d38` (PR #87, merge 30 พ.ย. 2026) deploy ด้วย run 46448030466 เป็น revision `sbdec8d5b-00010-69s`; โค้ดแอปเหมือน `384dc08` ทุกไฟล์ (`384dc08` คงเป็น frozen application source และ D2 baseline; tag `d2-sec131-punice-final` ไม่เปลี่ยน; tag ของ Final รอยืนยันชื่อ)
- แหล่งข้อกำหนด: Group Work Specification §6, §8; Project Deliverable 1 §§3.3, 3.5–3.6; Lab 5 updated handout §4
