# Sprint 2 — F-05/F-06 สัญญาและแผนทดสอบ v1.0

**สถานะ Final (30 พ.ย. 2026):** v1.0 อนุมัติแล้ว — Khawpun124 approve PR #54 และ merge เข้า `staging` 29 พ.ย. 2026; implemented ผ่าน PR #59–#64, #73 และ released ใน release `main` `384dc083b874fc7861ce792cb03f5fcde61017ff` (PR #84, merge 30 พ.ย. 2026; tag `d2-sec131-punice-final`; GCP revision `sbdec8d5b-00009-2h2`). ผลของ S2-AC01–AC07 และ S2-T01–T12 ทั้งหมด PASS ดู [Traceability matrix v2.1](traceability-matrix.md). ข้อความสถานะด้านล่างบันทึกตอนจัดทำ contract (ก่อน implementation) และเก็บเป็นประวัติ<br>
สถานะ ณ จัดทำ: **v1.0 — ข้อตกลงเนื้อหาหลัก; รอ Khawpun124 อนุมัติ PR #54 หลังแก้ไข**. ข้าวปุ้นยืนยันกฎและขอบเขตใน [review](https://github.com/Davidice23/event-registration-attendance/pull/54#pullrequestreview-6102739445) แต่ขอแก้ก่อน approve; การอนุมัติ PR และการ merge จะตรวจจาก GitHub ตามจริง ไม่ใช่อ้างว่าเสร็จล่วงหน้า  
ทีม TH-040 Pun&Ice · Event Registration and Attendance · 29 พ.ย. 2026

## 1. ฐานและขอบเขต

- ฐานที่ตรวจ: `staging` `52600f4d1f0dce5b7a24eea4ef52d113853161da`; `main` `fb8fea2628b3cba6b59f49d07954f7b3127bd498` มี tree เดียวกัน ณ การตรวจ ไม่รับประกันว่าจะยังไม่เปลี่ยนเมื่อเริ่มงานจริง
- Sprint 1 ที่ TH-048 ตรวจรับ: `b56826459da848342028a5b93e885f9cceaa3dcd` / `sbdec8d5b-00007-ld2`; อย่าอ้างผลนั้นเป็นการตรวจรับ Sprint 2
- F-05: Participant ยกเลิกการลงทะเบียนของตน; F-06: Organizer เจ้าของกำหนด deadline และปรับ capacity ภายใต้ข้อจำกัด
- อ้างอิง FR-03, FR-05, FR-06, BR-02–BR-05, NFR-01/NFR-02 และสัญญา F-03/F-04 เดิม; BR-06 เผยแพร่ก่อนเริ่ม 24 ชั่วโมงเป็นคนละกฎกับ deadline สมัคร
- ก่อนเริ่ม implementation ตรวจ remote refs, งานของสมาชิกทั้งสอง และ checkout แยกที่สะอาด ห้ามทับไฟล์ที่แก้ค้าง

## 2. ข้อกำหนดทางธุรกิจ

1. Registration มี `ACTIVE` และ `CANCELLED`; ยกเลิกเปลี่ยนสถานะพร้อม `cancelledAt` ไม่ลบประวัติ และหลัง commit คืนที่นั่งหนึ่งที่
2. ยกเลิกได้เฉพาะเจ้าของที่เป็น Participant ก่อน deadline; ถ้า ID ที่ขอยกเลิกเป็น `CANCELLED` แล้ว คืน `409 ALREADY_CANCELLED` โดยไม่เปลี่ยนข้อมูล แม้เจ้าของจะมีรายการ ACTIVE ใหม่ในกิจกรรมเดียวกัน การยกเลิกเจาะจง ID เดิมเท่านั้น
3. สมัครใหม่ได้เมื่อยังเปิดรับและมีที่นั่ง: สร้าง registration ID ใหม่ โดยมี ACTIVE ไม่เกินหนึ่งรายการต่อ `(eventId, participantId)` แต่เก็บ CANCELLED เดิม
4. `registrationClosesAt` เป็น optional/null; effective cutoff = `registrationClosesAt ?? startsAt`. ค่า non-null ต้อง parse เป็น instant พร้อม offset/Z และตอนสร้างหรือแก้ต้อง `now < registrationClosesAt ≤ startsAt`. แสดง Asia/Bangkok และใช้ server clock; สมัคร/ยกเลิกได้เมื่อ `now < cutoff` เท่านั้น ตรง cutoff ถือว่าปิด
5. **Baseline change:** Event เก่าที่ deadline เป็น null จะปิดรับเมื่อถึง `startsAt` ไม่ใช่พฤติกรรมเดิมที่ไม่ได้ตรวจเวลา; event ที่เริ่มแล้วจึงสมัคร/ยกเลิกไม่ได้ ต้อง version การเปลี่ยนใน SRS/F-03 และทดสอบ fixture เดิม. Registration เดิม migrate เป็น ACTIVE โดย ID และ timestamp เดิมไม่เปลี่ยน
6. Organizer เจ้าของปรับ capacity เป็นจำนวนเต็มบวกไม่เกิน 2,147,483,647 ได้ เมื่อค่าใหม่ ≥ จำนวน ACTIVE; ต่ำกว่านั้น `409 CAPACITY_BELOW_ACTIVE`. PATCH เปลี่ยนทั้งสองค่าแบบ atomic: ถ้าข้อใดไม่ผ่าน จะไม่บันทึกทั้งคู่. เมื่อ `now ≥ startsAt` คำขอ PATCH ที่รูปแบบถูกต้องได้ `409 EVENT_STARTED`
7. เปิดรับใหม่ได้ก่อน event เริ่มโดยแก้ deadline เป็นค่าใหม่ `now < x ≤ startsAt` หรือล้างเป็น `null` เพื่อกลับไปใช้ startsAt; ไม่เก็บสถานะเปิด/ปิดแยก. Roster แสดงเฉพาะ ACTIVE; Participant เห็นประวัติ CANCELLED เฉพาะของตน
8. duplicate มาก่อน closed และ full ตามลำดับในข้อ 3; ตรวจธุรกิจภายใต้ Event lock

### บันทึกการทบทวน

- Khawpun124 ยืนยัน baseline change, owner-before-body, API, ข้อความ error, migration/P2002, recovery และเจ้าของ concurrency ใน [review PR #54](https://github.com/Davidice23/event-registration-attendance/pull/54#pullrequestreview-6102739445); สถานะ review ยังเป็น changes requested จนกว่าเขาจะ approve ฉบับแก้ไข. ติดตาม F-05 ใน #55 และ F-06 ใน #56

## 3. ข้อกำหนด UI / API / ข้อมูล

- Participant: หน้ากิจกรรมแสดงเปิดรับ/ปิดรับ/เต็ม/สมัครแล้ว และเวลา ICT; รายการของฉันแยก active/history พร้อมยืนยันก่อนยกเลิก, loading/error, อ่านผลกลับหลัง request ไม่ retry อัตโนมัติเมื่อผลไม่แน่ใจ
- Organizer: ระบุ deadline และ capacity, เห็น active count และข้อความปฏิเสธเมื่อค่าขัดกติกา; ห้ามพึ่ง UI เพื่อบังคับสิทธิ์

### API และข้อมูลที่ UI ใช้

| เส้นทาง | ข้อกำหนด |
|---|---|
| `POST /api/events` | เพิ่ม `registrationClosesAt?: string \| null` ใน payload เดิมและ `validateCreateEvent`. ไม่ส่งหรือส่ง `null` เท่ากับไม่มี override. คง BR-06 ของ Lab 7: `startsAt = T+24h` ผ่าน, น้อยกว่า 1 ms ไม่ผ่าน และคงข้อความ format/lead-time เดิม |
| `PATCH /api/events/:id` | เฉพาะ Organizer เจ้าของ รับ `{ capacity?, registrationClosesAt? }`; ไม่ส่ง key = ไม่แก้ค่านั้น, `registrationClosesAt: null` = ล้าง override, `capacity: null` ไม่รับ. สำเร็จ `200 { data: EventSummary }` หลัง commit |
| `POST /api/events/:eventId/registrations` | คง payload/สถานะ `201 { data: MyRegistration }` เพิ่มสถานะใน record. นับเฉพาะ ACTIVE ก่อนสร้าง |
| `POST /api/my/registrations/:id/cancel` | อ้าง registration ID จาก path; ต้องส่ง `Content-Type: application/json` และ body `{}` เท่านั้นตาม convention สมัคร; ไม่รองรับ absent body และไม่รับ field เพิ่ม. สำเร็จ `200 { data: MyRegistration }` ที่มี `status: "CANCELLED"` และ timestamp `cancelledAt` |
| การอ่าน Event | เพิ่มทั้ง `registrationClosesAt` (ISO-8601 UTC หรือ null), `activeCount` (ไม่ติดลบ) และ `isOpen` (เปิดตามเวลาเท่านั้น **ไม่รวมเงื่อนไขเต็ม**) ใน `EventSummary` ของ `GET /api/events`, `GET /api/organizer/events` และผลตอบกลับที่คืน EventSummary รวมถึงในรายการสมัคร; ไม่เพิ่ม detail endpoint ใหม่เพียงเพื่อส่งฟิลด์เหล่านี้ |
| `GET /api/my/registrations` | คง `{ data: MyRegistration[] }`; record เดิมบวก `status` และ `cancelledAt` (ISO-8601 UTC หรือ null). ACTIVE ก่อน CANCELLED; ในกลุ่มเดียวกันเรียง `registeredAt DESC, id DESC` ให้แน่นอน. Roster เดิมคงรูป response และลำดับ แต่กรองเฉพาะ ACTIVE |

UI ใช้รายการ **ACTIVE เท่านั้น** ตัดสิน “สมัครแล้ว” ไม่ให้ประวัติยกเลิกบังสิทธิ์สมัครใหม่; ใช้สถานะของกิจกรรมตามลำดับ สมัครแล้ว → ปิดรับ → เต็ม → เปิดรับ. ค่าอ่านเป็น snapshot ไม่รับประกันที่นั่งหรือสิทธิ์ขณะส่ง request. เมื่อผลยกเลิกไม่แน่ใจให้โหลดรายการใหม่ก่อน ไม่ retry POST อัตโนมัติ; เมื่อได้ `ALREADY_CANCELLED` ให้ refresh โดยไม่เพิ่ม idempotency key

### Validation และลำดับ error

- คง middleware เดิมและตัวตนจาก session; ไม่รับ owner/participant ID จาก body. สำหรับ POST/PATCH: guard `403 CSRF_REJECTED` (Origin) → `415 UNSUPPORTED_MEDIA_TYPE` → JSON parse ผิด `400 VALIDATION_ERROR: Malformed JSON payload.` → `401` → `403` role → `400 VALIDATION_ERROR` UUID ผิดก่อน query Event/Registration → ลำดับ handler ด้านล่าง. ขึ้นกับเงื่อนไข guard เดิมและ parser ไม่ใช่การเปลี่ยน middleware; ทดสอบลำดับจริงด้วย request ที่มีข้อผิดพลาดหลายอย่าง. Missing Content-Type ได้ 415 ก่อน handler
- **สมัคร:** คงการตรวจ body แบบ Sprint 1 → lock Event → `404 NOT_FOUND` → `409 ALREADY_REGISTERED` → `409 REGISTRATION_CLOSED` → `409 EVENT_FULL`. Duplicate ยังมาก่อนปิดและเต็ม
- **ยกเลิก:** หา Event จาก registration ที่ scope ด้วยเจ้าของ → lock Event และอ่านรายการของเจ้าของซ้ำ → `404 NOT_FOUND` สำหรับไม่พบ/ของคนอื่น → ตรวจ body ต้องเป็น object ว่าง `{}`; field ใดๆ รวม participantId, body แบบอื่น หรือไม่มี body ให้ 400 → `409 ALREADY_CANCELLED` → `409 REGISTRATION_CLOSED`. 404 ของไม่พบและไม่ใช่เจ้าของใช้รูปแบบเดียวกัน. Body convention เหมือนสมัคร; ต้องมี integration test ส่ง JSON ที่ parse ได้แต่ body ผิดบน registration ของผู้อื่น และเปรียบเทียบ status และ response body ทุกตัวอักษรกับกรณีไม่พบ ID เพื่อพิสูจน์ no-leak; malformed JSON ยังถูก parser ปฏิเสธก่อน handler
- **PATCH:** lock Event ที่ scope ด้วย Organizer จาก session → `404 NOT_FOUND` ก่อนตรวจ body เสมอ (แม้ body ผิด) → `400 VALIDATION_ERROR` สำหรับ shape/type/format และ boundary ของฟิลด์ตามกฎด้านล่าง → `409 EVENT_STARTED` → `409 CAPACITY_BELOW_ACTIVE`. ใช้ Event ที่ล็อกและตรวจเจ้าของแล้วในการตรวจและเขียน; ไม่ใช้ count ก่อน lock
- **PATCH body:** ต้องเป็น JSON object ที่มีอย่างน้อยหนึ่ง key ที่รู้จัก; `{}`, arrays, null ทั้ง body, ฟิลด์ไม่รู้จัก, capacity ผิดชนิด/ขอบเขต และ deadline ผิดรูปแบบตอบ 400. รวบรวมทุกข้อที่ตรวจได้ใน response เดียว `{ error: { code: "VALIDATION_ERROR", message: "Event details are invalid.", fields: { ... } } }`; ใช้ `body` สำหรับ shape/empty และ key เดิมสำหรับ error รายฟิลด์. ก่อนเริ่มกิจกรรมให้รวม deadline นอกช่วง `T < x ≤ startsAt` ใน fields ด้วย; เมื่อกิจกรรมเริ่มแล้ว ตรวจรูปแบบและชนิดตามเดิมแต่ไม่ตรวจช่วง deadline ที่เป็นไปไม่ได้แล้ว เพื่อให้ payload ที่รูปแบบถูกต้องได้ `EVENT_STARTED`. POST ใช้รูปแบบ field errors เดิมรวม deadline โดยไม่เปลี่ยนข้อความ BR-06
- ทุก business conflict ตรวจหลังได้ lock; ใช้ server clock ที่ inject ได้หนึ่งครั้งต่อ operation **หลังได้ lock**. POST สร้าง Event ใช้เวลาเดียวกับ validation ของ Lab 7. ใช้ helper ล็อก Event ร่วมกันใน transaction สำหรับสมัคร ยกเลิก และแก้ Event; คงการจัดการ lock timeout/rollback เดิมและไม่ทำ network call ภายใน transaction

### ข้อความ API ที่ version ในสัญญา

| Code / field | Message |
|---|---|
| REGISTRATION_CLOSED | Registration for this event is closed. |
| ALREADY_CANCELLED | This registration is already cancelled. |
| EVENT_STARTED | This event has already started. |
| CAPACITY_BELOW_ACTIVE | Capacity cannot be lower than the number of active registrations. |
| NOT_FOUND ยกเลิก / PATCH | Registration not found. / Event not found. |
| fields.registrationClosesAt format | Must be a valid ISO 8601 date-time with an explicit offset or Z. |
| fields.registrationClosesAt ช่วง | Must be after the current server time and no later than startsAt. |
| fields.body เมื่อ PATCH {} | At least one of capacity or registrationClosesAt is required. |
| fields.body ไม่ใช่ object | Request body must be a JSON object. |
| field ไม่รู้จัก / capacity | Unexpected field. / Must be an integer from 1 to 2147483647. |

UI แปลจาก code/field เป็นไทย; ข้อความตามตารางได้รับการยืนยันในรีวิว และคง format error และ BR-06 เดิม

### การตัดสินใจเรื่อง migration และ CI

- **เลือก versioned PostgreSQL SQL migration สำหรับ partial unique และใช้ Prisma enum `RegistrationStatus`** (`ACTIVE`, `CANCELLED`) แทน TEXT. Prisma รองรับ `partialIndexes` ตั้งแต่ 7.4.0 ในฐานะ Preview แต่แผนนี้ไม่เพิ่ม flag ใหม่ใน generator และตรวจข้อจำกัดจริงที่ PostgreSQL. [Prisma v7.4 changelog](https://www.prisma.io/changelog/2026-02-11)
- เพิ่ม `registrationClosesAt` แบบ nullable, `status NOT NULL DEFAULT ACTIVE` และ `cancelledAt` แบบ nullable. รักษา ID/FK/เวลาเดิม; ใช้ `CHECK` ให้ ACTIVE ไม่มี `cancelledAt` และ CANCELLED ต้องมี `cancelledAt`. เพิ่ม unique index `registrations_active_eventId_participantId_key` บน `"registrations"("eventId", "participantId") WHERE "status" = 'ACTIVE'` ก่อนถอด index เดิม `registrations_eventId_participantId_key` ใน migration เดียวกันที่ตรวจ atomicity. ถอด `@@unique` เดิมจาก schema พร้อมปรับ code ที่พึ่งมันก่อนรวมให้ staging เขียว
- ใช้ `findFirst` แบบกรอง ACTIVE แทน composite `findUnique` และปรับ unit test ที่ mock ลำดับเรียก. ให้ตัวแปล `P2002` ระบุ index ใหม่หรือ metadata ที่จำแนกได้จริง; ไม่เหมารวมทุก P2002. ต้องพิสูจน์ด้วย adapter ที่ repo ใช้จริง ไม่ใช้ mock แทนหลักฐาน
- ใส่คอมเมนต์ใน schema ว่า index คุมจาก SQL และให้ reviewer ตรวจ migration ถัดไปว่าไม่ลบโดยไม่ตั้งใจ. **CI หลัก:** ตรวจ PostgreSQL catalog (เช่น `pg_indexes` / `pg_index`) ใน schema ทดสอบที่ถูกต้อง: มี index ใหม่แบบ unique/ใช้ได้ มีคอลัมน์ทั้งสองและ predicate ACTIVE; ไม่มี index เดิม; ไม่ผูกกับ formatting/cast ที่ catalog render. ไม่ตั้ง blanket drift gate ให้ตัดสิน custom index จาก Prisma schema ที่ไม่ได้เปิด Preview; อย่าการันตีว่า diff จะเจอหรือจะไม่เจอ. หากตรวจ diff เพิ่ม ให้ใช้ flag `--to-schema` ของ [Prisma CLI v7](https://docs.prisma.io/docs/cli/v7/migrate/diff) และตรวจผลต่างที่คาดแยกจากความผิดปกติจริง
- ทดสอบ migration ทั้งฐานใหม่และฐานจำลองที่ใช้ migrations/seed ของ Sprint 1 ก่อนนำ migration ใหม่เข้า; ใช้ข้อมูลสังเคราะห์เท่านั้น. ก่อน release ต้องทบทวน compatibility ของ revision เก่ากับ schema ใหม่และแผน recovery; การย้อน image ไม่ได้ย้อน schema
- **Recovery หลังมีแถว `CANCELLED`: รองรับเฉพาะ roll-forward.** แก้ด้วย revision หรือ migration ใหม่ที่ยังเข้าใจสถานะและรักษาประวัติเดิม ห้ามย้อนแอปไปใช้ logic ของ Sprint 1 ที่นับทุกแถวเป็นที่นั่ง หรือคืน unique index เดิมที่ไม่อนุญาตประวัติหลายแถวต่อคน/กิจกรรม แม้ยังไม่มีแถว `CANCELLED` ก็ห้ามสันนิษฐานว่า image เก่าเข้ากับ schema ใหม่ได้โดยไม่ตรวจ

## 4. Acceptance criteria และ STS — ก่อน implementation

| AC | เกณฑ์สังเกตได้ | STS |
|---|---|---|
| S2-AC01 · FR-05 | ยกเลิกเฉพาะรายการของตน; คืนที่นั่งครั้งเดียว; ประวัติและ ID เดิมยังอยู่; request ซ้ำไม่แตะรายการใหม่ | T01–T04, T11 |
| S2-AC02 · FR-03/BR-02/BR-03 | สมัครใหม่ได้เมื่อเงื่อนไขผ่าน; ไม่มี ACTIVE ซ้ำหรือเกินจำนวนที่นั่งแม้มีคำขอพร้อมกัน | T04, T07, T09, T10, T12 |
| S2-AC03 · FR-06/BR-05 | cutoff เป็น server time; ใช้ startsAt เมื่อ null; เปิดรับใหม่/ล้างค่าได้ก่อนเริ่ม; ตรง cutoff ปิด และตรงเวลาเริ่มแก้ไม่ได้ | T05–T07 |
| S2-AC04 · FR-06 | PATCH รับเฉพาะค่าที่กำหนด รวม field errors และไม่เขียนบางส่วนเมื่อข้อหนึ่งไม่ผ่าน; capacity ใหม่ไม่น้อยกว่า ACTIVE | T06–T08, T09 |
| S2-AC05 · BR-04/NFR-02 | สิทธิ์/ownership บังคับที่ backend; 404 ไม่ยืนยันว่าข้อมูลคนอื่นมีอยู่; UUID ผิดไม่ query Event/Registration หลัง auth/role ผ่าน | T03, T08, T12 |
| S2-AC06 · FR-03/FR-05/NFR-01 | ผลอ่านแสดงสถานะ/เวลา/จำนวนตามข้อ 3; ประวัติรายตนและ roster ACTIVE ถูกต้อง รวมข้อมูลก่อน migration และหลังอ่านกลับ | T01, T04, T10–T12 |
| S2-AC07 · BR-06 และข้อเดิม | กฎเผยแพร่ล่วงหน้า 24 ชั่วโมงและ Sprint 1 ยังทำงาน ยกเว้น baseline change เรื่อง cutoff ที่บันทึกไว้ | T06, T12 |

ทุกแถวด้านล่างเป็นแผนตอนจัดทำ contract (**PLANNED** ณ เวลานั้น); ผลจริงทุกแถวคือ PASS ดู [Traceability matrix v2.1](traceability-matrix.md) §3. ทดสอบ API/DB บน PostgreSQL แยกและใช้ fixed clock/fixture เวลาอิง `T` ตั้งแต่ RED

| ID | ระดับ | อินพุต/สถานการณ์ | ผลที่คาดและสิ่งที่ต้องตรวจ |
|---|---|---|---|
| S2-T01 | API/DB | เจ้าของยกเลิก ACTIVE ก่อน cutoff | 200 หลัง commit; ID เดิม; status/time ตรง; active count ลดหนึ่งและ roster ไม่รวมแถวนี้; รายการหน้าเจ้าของอ่านประวัติได้ |
| S2-T02 | API/DB | ID เก่าที่ยกเลิกแล้ว ทั้งก่อน/หลัง cutoff และหลังสมัครใหม่; ID ไม่พบ | 409 ALREADY_CANCELLED สำหรับ ID เก่า / 404 สำหรับไม่พบ; แถว ACTIVE ใหม่และที่นั่งไม่เปลี่ยน |
| S2-T03 | API/DB | คนอื่นยกเลิก, organizer, anonymous; UUID ผิดในสามเส้นทาง | 404/403/401 ตาม role/owner; UUID ผิดได้ 400 เมื่อ auth/role ผ่านเท่านั้นและไม่ query Event/Registration; ไม่เปิดเผยข้อมูลหรือแก้แถว |
| S2-T04 | API/DB | ยกเลิกแล้วสมัครใหม่เมื่อยังเปิดและมีที่นั่ง | ได้ ID ใหม่; ประวัติเก่ายัง CANCELLED; มี ACTIVE เดียว |
| S2-T05 | unit + API/DB | สมัคร/ยกเลิกก่อน cutoff 1 ms, ตรง cutoff, หลัง cutoff 1 ms; explicit และ fallback; Event ทั้งปิดและเต็ม | ก่อน cutoff ผ่านเมื่อเงื่อนไขอื่นผ่าน; ตรง/หลังได้ REGISTRATION_CLOSED และ no-write; duplicate/cancelled ซ้ำยังมาก่อน closed |
| S2-T06 | unit + API/DB | POST/PATCH deadline ไม่มี offset, format ผิด, ≤ now, > startsAt, เท่ากับ startsAt, null และ omit; PATCH รูป body ผิดหรือหลายฟิลด์ผิด | 400 พร้อมทุก field error ที่เกี่ยวข้องและ no-write; null ใช้ startsAt, PATCH omit คงค่า; เปิดรับใหม่ได้ก่อนเริ่ม; Event เก่าที่เริ่มแล้วปิด; กฎ/ข้อความ BR-06 คงเดิม |
| S2-T07 | API/DB | มี ACTIVE 3 ลด capacity เป็น 3 และ 2; PATCH สองฟิลด์โดยผิดข้อเดียว; fixed clock ตรง startsAt เมื่อ body ถูกต้อง | 3 ผ่าน; 2 ได้ CAPACITY_BELOW_ACTIVE; เมื่อข้อหนึ่งผิดห้ามบันทึกทั้งสองค่า; ตรง startsAt ได้ EVENT_STARTED |
| S2-T08 | API/DB | Organizer อื่น/Participant/anonymous แก้ Event; Organizer อื่นส่ง body ผิด | 404/403/401 ตามสัญญา; body ผิดบน Event ผู้อื่นยัง 404 ไม่ใช่ 400; ไม่มีข้อมูลรั่วหรือค่าเปลี่ยน |
| S2-T09 | PostgreSQL integration | สมัครชนลด capacity; อีกสองคู่ตามตารางข้อ 5 | ใช้ transaction แยกกันจริง; หลังจบ ACTIVE ≤ capacity และไม่มี ACTIVE ซ้ำ; ตรวจผลที่สอดคล้องกับลำดับที่เกิดขึ้น ไม่กำหนดผู้ชนะล่วงหน้า |
| S2-T10 | migration/DB | upgrade ฐานทดสอบที่ seed ตาม Sprint 1 schema แล้วตรวจ catalog และพฤติกรรม index | ID/time เดิมคงอยู่และ ACTIVE; ตรวจ index ใหม่/ไม่มี index เดิม; ตรวจ P2002 จริงและผลแปลตามชุดด้านล่าง |
| S2-T11 | UI/E2E + manual | ยกเลิกแล้วสมัครใหม่; เปิด/ปิด/เต็ม, error, keyboard/mobile | E2E หนึ่ง flow; ตรวจที่เหลือด้วยมือและแนบหลักฐาน แยกจาก automated coverage; หลังสมัครใหม่ต้องเห็นทั้ง ACTIVE ใหม่และประวัติเดิมโดยไม่แสดงว่าสำเร็จก่อน API ยืนยัน |
| S2-T12 | regression | Sprint 1 F-01–F-04, duplicate/full, roster, AC-13; รายการมี registeredAt เท่ากัน | ตรวจผลจริงบน commit เดียวกัน; fixture ให้อยู่ก่อน cutoff เว้นแต่ตั้งใจทดสอบปิด; ยืนยัน ACTIVE ก่อน CANCELLED และ tie-break ด้วย id; เก็บผล concurrency/no-write เดิม |

**แยกหลักฐาน S2-T10 ให้ชัด:** (1) flow สมัครซ้ำปกติได้ 409 ALREADY_REGISTERED ซึ่งอาจมาจากการตรวจ `findFirst` ก่อน insert; (2) บนฐานสังเคราะห์ ใช้ Prisma สร้าง ACTIVE สองแถวด้วยคน/กิจกรรมเดิมแต่คนละ ID ให้การสร้างครั้งที่สองชน index จริง ได้ P2002 และตัวแปลคืน true; (3) ยืนยัน CANCELLED + ACTIVE และ CANCELLED สองแถวอยู่ร่วมกันได้; (4) ชน primary key ด้วย ID เดิมแต่คน/กิจกรรมที่ไม่ชน partial index ต้องได้ตัวแปล false. แยกเคสที่คาดว่าจะ fail ออกจาก transaction ที่ใช้ทำ assertion ต่อ และบันทึกเฉพาะชื่อ index/ฟิลด์และ code จาก adapter ที่ผ่านการกรอง ไม่ dump error หรือ meta ทั้งก้อน

ทดสอบ RED ที่ล้มเพราะพฤติกรรมที่ยังไม่มี ไม่ใช่ syntax/fixture พัง แล้ว GREEN หลังแก้ เก็บ command, test name/assertions, SHA และผล pass/fail/skip; ห้ามบันทึกว่า PASS จนรันจริง

**แผนจัดลำดับ D2:** S2-T01–T08, T10, T12, T09 คู่สมัครชนลด capacity และ T11 เป็น E2E หนึ่ง flow + manual checks. อีกสองคู่เป็นงานค้างมีเจ้าของและวันเป้าหมายด้านล่าง; ไม่อ้างว่าครอบคลุมทุก race หรือว่าเทสที่ไม่ได้รันผ่านแล้ว

## 5. ลำดับงานและเกณฑ์หยุด

1. David ร่างและให้ Khawpun ทบทวน business decisions และ STS; บันทึกการตัดสินและ contract ก่อน code เป็น versioned docs/PR เข้า staging ตามสิทธิ์ที่ได้รับ
2. เมื่อทีมเห็นชอบ: feature branch จาก staging ที่ตรวจล่าสุด; test RED → migration/backend → GREEN และ integration; แยก UI ทำคู่ขนานหลัง API contract นิ่ง; teammate review และ CI
   - **PR รากฐาน — Davidice23 ตามแผน:** migration ของ `RegistrationStatus`, `cancelledAt`, partial unique และ **`registrationClosesAt`**, พร้อม shared Event-lock helper, F-05 และการ enforce **effective cutoff ในเส้นทางสมัครและยกเลิกทั้งคู่** หลังได้ lock. ใช้ fallback `registrationClosesAt ?? startsAt` และปรับ query/count ที่พึ่ง unique เดิมให้ใช้ความหมาย ACTIVE
   - **F-06 — Khawpun124 ตอบรับแล้ว:** POST/PATCH ของ Event, ฟิลด์ใน EventSummary **ทั้งใน events/service.ts และ registrations/service.ts**, UI ฝั่ง Organizer, S2-T09 คู่สมัครชนลด capacity และคู่ยกเลิกชนลด capacity (เป้าหมาย 6 ธ.ค.). PR รากฐานไม่เพิ่ม EventSummary fields; F-06 เพิ่มหลังรากฐานเข้า staging. `GET /api/events` เป็น Participant; Organizer ใช้ `/api/organizer/events`; activeCount เป็นยอดรวม ไม่ส่งข้อมูลผู้สมัครคนอื่น. ใช้ schema/helper จาก PR รากฐาน
   - รีวิวไขว้และรวม PR รากฐานที่ CI ผ่านก่อนรวม PR F-06; ไม่รวม migration ลำพังถ้าทำให้ branch คอมไพล์หรือทดสอบไม่ผ่าน. Khawpun รายงาน unit RED 24 assertion failures โดย unit เดิม 55 ผ่านในเครื่อง แต่ยังไม่ commit/ยังไม่ใช่หลักฐาน CI. หลัง contract merge เขาตั้งใจ commit RED และให้ CI ตรวจ; unit และ integration ที่ใช้เฉพาะฟิลด์ Sprint 1 อาจทดสอบได้ก่อนฐานราก ทั้งนี้ยืนยันจาก log จริงว่าเป็น assertion failure ไม่ใช่ setup failure. activeCount ที่ต้องมี CANCELLED และ S2-T09 รอ PR รากฐานเข้า staging ก่อน; ไม่สรุปว่ารันหรือผ่านจนมี log
3. รวม staging แล้วรัน `npm test`, `npm run test:integration`, `npm run test:e2e`, `npm run build` ในสภาพแวดล้อมทดสอบที่แยก; เก็บผลและข้อจำกัด ไม่อ้างว่ารันแล้วในเอกสารฉบับนี้
4. ก่อน merge main ขอ David ยืนยัน PR, head SHA, CI และผลประสานทีมคู่; push main เรียก deploy pipeline อัตโนมัติ ตรวจ migration compatibility/วิธี recovery ก่อน release และอย่าอ้างว่า rollback image ย้อน schema ได้
5. เก็บ accepted Sprint 2 release SHA/tag, CI run, deploy run, revision/digest และ smoke/persistence โดยไม่แตะหลักฐาน Lab 5 ก่อนรวมงาน Sprint 3 F-07/F-08

### แผน concurrency (ผลปัจจุบัน: ครบและผ่านทั้งสามคู่)

**ผลปัจจุบัน (Final):** ทั้งสามคู่ทำและผ่านแล้ว — สมัครชนลด capacity S2-T09 (#63), ยกเลิกชนลด capacity (#64), สมัครชนยกเลิก ×2 (#73; โอนให้ Khawpun124 ตามแผน Sprint 3 v2); ผลรันบน final version ดู [Traceability matrix v2.1](traceability-matrix.md) (BR-03, S2-T09). ข้อความต่อไปนี้ในส่วนนี้คือแผนเดิมตอนจัดทำ contract: Khawpun รับสองคู่ในส่วน F-06 ตามข้อความรีวิว; David เป็นเจ้าของที่เสนอตามแผนสำหรับ F-05. ณ เวลานั้นยังไม่มีผลรันของทั้งสามคู่

| คู่ | เจ้าของ | เป้าหมาย | สถานะ |
|---|---|---|---|
| สมัครชนลด capacity | Khawpun124 (F-06) | checkpoint D2 | Done — PR #63 |
| สมัครชนยกเลิก | Davidice23 (F-05) | 6 ธ.ค. 2026 | Done — PR #73 (ทำโดย Khawpun124) |
| ยกเลิกชนลด capacity | Khawpun124 (F-06) | 6 ธ.ค. 2026 | Done — PR #64 |

(แผนเดิม) ตั้งเป้า 6 ธ.ค. เพื่อเหลือเวลาตรวจและแก้ก่อน Final Delivery 13 ธ.ค. 2026 — เสร็จจริง 29–30 พ.ย. 2026

## 6. นิยามเสร็จและหลักฐาน Deliverable 2

- ทีมอนุมัติ contract/AC/STS ก่อน code; F-05/F-06 ครบทุก AC พร้อม UI/API/DB และสิทธิ์
- migration ทดสอบข้อมูลเก่า, unit + DB integration + selected E2E/regression ผ่านจริง; ไม่มี blocker ที่ซ่อนอยู่
- Issue → branch → meaningful human review → staging integration → main release → deploy และหลักฐานที่ชี้ SHA เดียวกัน; AI review ไม่แทน peer review
- ตาราง requirement → feature → AC → test file/name → ผล → version; แยก planned/implemented/tested/accepted; เก็บสองสาย Issue/PR และ RED/GREEN สำหรับ PDF
- ระบุ config เฉพาะชื่อ env และ setup/migration; ไม่มี password/token/secret ในเอกสาร ภาพ หรือ log

