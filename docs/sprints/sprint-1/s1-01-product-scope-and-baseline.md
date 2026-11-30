# S1-01: Define Theme 3 product scope and Sprint 1 baseline

**สถานะ Final (v1.0, 30 พ.ย. 2026):** baseline ฉบับ final ของ FR-01–FR-08, BR-01–BR-07 และ NFR-01–NFR-02; F-01–F-08 ทั้งหมด released ใน release `main` `384dc083b874fc7861ce792cb03f5fcde61017ff` (PR #84, merge 30 พ.ย. 2026; tag `d2-sec131-punice-final`; GCP revision `sbdec8d5b-00009-2h2`). Final release คือ docs-only release `main` `99e892d94fdf7fefad332dc269cca9773b704d38` (PR #87, merge 30 พ.ย. 2026) deploy ด้วย run 46448030466 เป็น revision `sbdec8d5b-00010-69s`; โค้ดแอปเหมือน `384dc08` ทุกไฟล์ (`384dc08` คงเป็น frozen application source และ D2 baseline; tag `d2-sec131-punice-final` ไม่เปลี่ยน; tag ของ Final รอยืนยันชื่อ). ผลตรวจรายข้อดู [Traceability matrix v2.0](../sprint-2/traceability-matrix.md). บรรทัดสถานะด้านล่างเป็นประวัติของแต่ละรุ่น<br>
สถานะ ณ 14 พ.ย. 2026: **ทีมยืนยัน Sprint 1 v0.2 ตามคำแจ้งของ Davidice23; เอกสารผ่าน PR #1; implementation F-01–F-04 ผ่าน PR #8–#12 เข้า `staging`; integrated local verification ผ่านบน tree ปัจจุบัน; ขอบเขต D-01–D-06 ไม่เปลี่ยน; ยังไม่มี reviewed release บน `main`**<br>**Amendment ณ 28 พ.ย. 2026:** v0.3 amendment สำหรับ Lab 7 CR #49; ดู change record ใน §7.<br>**Amendment ณ 30 พ.ย. 2026:** v0.4 — Sprint 2 (F-05/F-06) implemented และ merge เข้า `staging` `14206fb`; ยังไม่ release บน `main`. สถานะรายข้อดู [Traceability matrix](../sprint-2/traceability-matrix.md) และ change record ใน §7.<br>**Amendment ณ 30 พ.ย. 2026 (v0.5):** Sprint 3 (F-07/F-08) implemented และ concurrency ของ Sprint 2 ครบ; merge เข้า `staging` `b698c80`; ยังไม่ release บน `main`. ดู change record v0.5 ใน §7.<br>**Amendment ณ 30 พ.ย. 2026 (v0.6):** บันทึกผล RC2 (`84bf412`, PR #81) — CI ผ่าน; manual retest ด้วยคีย์บอร์ดและ screen reader ผ่านสำหรับ F-05/F-07/F-08 แต่ F-06 พบ QA-8 และ QA-6/QA-8 รอทีมตัดสิน; ยังไม่ release บน `main`. ดู change record v0.6 ใน §7.<br>**Amendment ณ 30 พ.ย. 2026 (v0.7):** บันทึกผล RC3 (`5725869`, PR #84) หลังแก้ QA-6/QA-8 (#83) — CI ผ่าน; manual retest ด้วยคีย์บอร์ดและ Narrator ผ่าน; ยังไม่ release บน `main`. ดู change record v0.7 ใน §7.<br>
โครงการ: Event Registration and Attendance System (Theme 3)<br>
GitHub: [Davidice23/event-registration-attendance](https://github.com/Davidice23/event-registration-attendance)<br>
กำหนดส่งรอบนี้: 15 พฤศจิกายน 2026 ตามที่ผู้ใช้ยืนยัน (Lab 5 ระบุ 23:59; เวลาของ Deliverable 1 ให้ยึดประกาศเลื่อนจริง)<br>
ขอบเขตเอกสาร: Product Scope, SRS เบื้องต้น, Feature Inventory, Traceability และแผนสาม Sprint; ไม่ใช่ System-Level SDS หรือ feature contracts ฉบับสมบูรณ์. การ review ของเอกสารมีหลักฐานใน PR #1; เอกสารนี้ไม่ใช่หลักฐานการตรวจรับจากอาจารย์หรือ release บน `main`.

## 1. ปัญหาและบริบทที่เสนอ

ใช้บริบท **เวิร์กช็อปภายในมหาวิทยาลัยที่มีที่นั่งจำกัด** เช่น เวิร์กช็อป Git สำหรับนักศึกษา ผู้จัดต้องการเผยแพร่กิจกรรมและเห็นรายชื่อผู้ลงทะเบียนที่เชื่อถือได้ ผู้เข้าร่วมต้องการหากิจกรรม ลงทะเบียน และกลับมาดูผลของตนโดยไม่ต้องถามผู้จัดทางแชต การลงทะเบียนผ่านระบบต้องไม่เกินจำนวนที่นั่ง แม้มีคำขอพร้อมกัน

| ผู้ใช้งาน | หน้าที่ |
|---|---|
| Organizer | เผยแพร่กิจกรรมของตนและดูรายชื่อผู้ลงทะเบียนของกิจกรรมนั้น ต่อไปจึงจัดการความจุ การปิดรับ และการเช็กชื่อ |
| Participant | ค้นดูหรือเลือกกิจกรรมที่เผยแพร่ ลงทะเบียน และดูผลของตนเอง ต่อไปจึงยกเลิกได้ตามกติกา |

Sprint 1 ใช้บัญชีและข้อมูลจำลอง ไม่ต้องทำ self-registration, password reset, ระบบชำระเงิน หรือระบบส่งอีเมลจริง ไม่มีบัญชีที่ถือสองบทบาทในร่างนี้ ไม่ทำ admin UI แยกหรือให้ผู้จัดเข้าถึงข้อมูลของผู้จัดคนอื่นโดยปริยาย

## 2. เส้นทาง Sprint 1 ที่เสนอ

1. Organizer เข้าสู่ระบบ กรอกชื่อ รายละเอียด วันเวลา สถานที่ และจำนวนที่นั่ง แล้วกดเผยแพร่ กิจกรรมปรากฏให้ Participant เห็นทันที ไม่ต้องมีสถานะ Draft หรือหน้าแก้ไขกิจกรรมใน Sprint 1
2. Participant เข้าสู่ระบบ เลือกกิจกรรมที่เผยแพร่ กดลงทะเบียน และเห็นผลในรายการของฉัน เมื่อโหลดหน้าซ้ำหรือเข้าสู่ระบบใหม่ต้องอ่านรายการเดิมจากฐานข้อมูลได้
3. Organizer เจ้าของกิจกรรมเปิดรายชื่อและเห็นข้อมูลเท่าที่จำเป็น เช่น ชื่อแสดงผลจำลอง ไม่แสดงรหัสผ่านหรือข้อมูลติดต่อโดยไม่มีเหตุผล
4. ผู้ใช้ทั้งสองบทบาทออกจากระบบได้ ผู้ไม่มี session ที่ใช้ได้เข้าถึงข้อมูลที่ต้องล็อกอินไม่ได้

วันเวลาเริ่มงานใน Sprint 1 ใช้เพื่อแสดงข้อมูล (เสนอ `Asia/Bangkok` ใน UI) ยังไม่ใช้เป็นเส้นตายปิดรับอัตโนมัติ ให้ใช้กิจกรรมในอนาคตในการสาธิต ทีมต้องยืนยันว่าจะยอมรับพฤติกรรมชั่วคราวนี้ก่อนเริ่ม หากจะเปลี่ยนเส้นทาง Sprint 1 จากตัวอย่างหัวข้อ 3 อย่างมีนัยสำคัญ ให้ขอความเห็นชอบจากอาจารย์/TA ตามข้อกำหนดรายวิชา

## 3. Requirements และการตรวจสอบย้อนกลับ (baseline ฉบับ final)

รหัสเป็น ID คงที่ที่ใช้ในทุกเอกสารทีม `FR` = สิ่งที่ระบบทำ, `BR` = กติกาธุรกิจ, `NFR` = คุณลักษณะที่ตรวจได้ ตารางนี้ยังไม่ใช่ acceptance criteria หรือ Software Test Specification (STS) ฉบับเต็ม

| ID | ข้อกำหนดที่สังเกตได้ | Feature / Sprint | วิธีตรวจที่วางไว้ |
|---|---|---|---|
| FR-01 | Login, logout และตรวจตัวตนปัจจุบันของบัญชี Participant/Organizer ได้ | F-01 / 1 | API: login ถูก/ผิด, current user, logout แล้ว session เดิมใช้งานไม่ได้ |
| FR-02 | Organizer เผยแพร่กิจกรรมของตน; Participant ที่ล็อกอินเห็นกิจกรรมที่เผยแพร่ | F-02 / 1 | UI และ API: สร้างแล้วอ่านกลับ; ตรวจ BR-06/AC-13 ทั้ง boundary และ no-write; ผู้ผิดบทบาทเผยแพร่ไม่ได้ |
| FR-03 | Participant ลงทะเบียนและดูเฉพาะรายการลงทะเบียนของตน; ตั้งแต่ Sprint 2 รายการมี `status`/`cancelledAt` และ "สมัครแล้ว" ตัดสินจาก ACTIVE เท่านั้น | F-03 / 1, ปรับใน F-05 / 2 | UI และ API/DB: สมัครสำเร็จแล้วอ่านกลับ และลองอ่านรายการของผู้อื่น; S2-T04, S2-T12 |
| FR-04 | Organizer เปิดรายชื่อผู้ลงทะเบียนของกิจกรรมที่ตนเป็นเจ้าของได้; ตั้งแต่ Sprint 2 แสดงเฉพาะ ACTIVE | F-04 / 1, ปรับใน F-05 / 2 | API/DB: เจ้าของเห็นรายการ; Organizer คนอื่นและ Participant ถูกปฏิเสธ; S2-T01 ตรวจว่า roster ไม่รวม CANCELLED |
| BR-01 | Capacity เป็นจำนวนเต็มมากกว่า 0; ค่าผิดไม่สร้างกิจกรรม | F-02 / 1 | Unit/API: ศูนย์, ติดลบ, ค่าที่ไม่ใช่จำนวนเต็ม และขอบเขตขั้นต่ำที่ผ่าน |
| BR-02 | Participant มีรายการที่ active ได้ไม่เกินหนึ่งรายการต่อกิจกรรม; ส่งซ้ำต้องไม่เพิ่มแถวหรือกินที่นั่งซ้ำ | F-03 / 1 | API/DB: สมัครซ้ำแบบต่อเนื่องและพร้อมกัน แล้วตรวจแถวจริง |
| BR-03 | จำนวนรายการ active ไม่เกิน capacity แม้มีคำขอพร้อมกัน; เมื่อเต็มไม่สร้างรายการ | F-03 / 1 | API/DB: กิจกรรมเต็ม และ Participant คนละบัญชีแข่งที่นั่งสุดท้าย ต้องได้หนึ่งคนและมีหนึ่งแถวใหม่เท่านั้น |
| BR-04 | ตัวตนและบทบาทมาจาก session ฝั่ง server ไม่รับค่าที่ client อ้างเป็นหลักฐานสิทธิ์; เจ้าของกิจกรรมถูกผูกกับ Organizer ที่เผยแพร่ | F-01/F-02/F-03/F-04 / 1 | API/DB: request ไม่ล็อกอิน, ผิดบทบาท, แอบอ้าง ID หรืออ่านข้อมูลข้ามเจ้าของ ต้องไม่ให้ข้อมูลหรือเขียนแถวที่ไม่ควรได้ |
| NFR-01 | ข้อมูลของกิจกรรมและการลงทะเบียนไม่หายหลังเริ่มแอปใหม่โดยใช้ฐานข้อมูลเดิม และไม่อาศัย seed สร้างรายการทดแทน | F-02/F-03/F-04 / 1; ตรวจซ้ำหลัง deploy ใน Lab 5 | บันทึก ID ของรายการก่อน restart และอ่าน ID เดิมกลับจาก API/DB; Lab 5 เพิ่มหลักฐานหลัง redeploy |
| NFR-02 | การตอบ request ที่ไม่ได้รับสิทธิ์ต้องไม่ส่งข้อมูลส่วนตัวหรือรายการลงทะเบียนที่ถูกป้องกันออกมา | F-01/F-02/F-03/F-04 / 1 | ตรวจทั้งผลปฏิเสธและ response body ใน API tests ไม่ใช้การซ่อนปุ่มเป็นหลักฐาน |
| FR-05 | Participant ยกเลิกการลงทะเบียน ACTIVE ของตนก่อน cutoff ได้ (`POST /api/my/registrations/:id/cancel`); เปลี่ยนเป็น CANCELLED พร้อม `cancelledAt`, คืนที่นั่ง, เก็บประวัติ และสมัครใหม่ได้เป็น ID ใหม่ | F-05 / 2 | S2-T01–T05, S2-T11; ผลจริงใน [Traceability matrix](../sprint-2/traceability-matrix.md) |
| FR-06 | Organizer เจ้าของกิจกรรมกำหนด `registrationClosesAt` (ตอนสร้างหรือ `PATCH /api/events/:id`) และปรับ capacity ได้ก่อนกิจกรรมเริ่ม; ห้ามต่ำกว่าจำนวน ACTIVE; PATCH เป็น atomic; การอ่านคืน `registrationClosesAt`/`activeCount`/`isOpen` | F-06 / 2 | S2-T05–T09, S2-T11; ผลจริงใน [Traceability matrix](../sprint-2/traceability-matrix.md) |
| BR-05 | Sprint 2: สมัครและยกเลิกได้เมื่อ server now < (`registrationClosesAt` ?? `startsAt`); ยกเลิกคืนที่นั่งและเก็บประวัติ ลงใหม่ได้เมื่อยังเปิดและมีที่นั่ง; ห้ามปรับ capacity ต่ำกว่า ACTIVE | F-05/F-06 / 2 | ข้อกำหนดและ STS ใน [สัญญา F-05/F-06](../sprint-2/f05-f06-contract-proposal.md); implemented ใน PR #59–#64 และผ่าน CI บน `staging` (ดู [matrix](../sprint-2/traceability-matrix.md)); ยังไม่ release บน `main` |
| BR-06 | Organizer เผยแพร่กิจกรรมได้เมื่อ `startsAt - serverNow >= 24h`; เท่ากับ 24 ชั่วโมงผ่าน, ต่ำกว่า 24 ชั่วโมงรวมถึง 1 ms และเวลาในอดีตไม่ผ่าน. ตรวจหลัง parse รูปแบบวันเวลาที่ถูกต้อง; เวลา server เป็นผู้ตัดสิน, UI แสดง ICT | F-02 / 1 | `T-05b` ตรวจขอบเขต unit; `T-06b` ตรวจ API/DB และ no-write เมื่อปฏิเสธ; trace ไป FR-02, AC-13. ไม่ใช่ deadline ปิดรับสมัครของ F-06 |
| FR-07 | Organizer เจ้าของกิจกรรมบันทึกการเช็กชื่อของผู้ลงทะเบียน ACTIVE (`POST /api/organizer/events/:eventId/registrations/:registrationId/check-in`) และเห็น `checkedInAt` ใน roster; ป้องกันการนับซ้ำและการทำข้ามเจ้าของ | F-07 / 3 | S3-T01–T08, S3-T12 (PR #69, #70); ผลจริงใน [Traceability matrix](../sprint-2/traceability-matrix.md) |
| FR-08 | Organizer เจ้าของกิจกรรมดูสรุปผู้ลงทะเบียน ACTIVE, เช็กชื่อแล้ว, ยังไม่เช็กชื่อ และที่นั่ง (`GET /api/organizer/events/:eventId/attendance-summary`) ที่ตรงกับข้อมูลจริง | F-08 / 3 | S3-T09–T11 (PR #71); ผลจริงใน [Traceability matrix](../sprint-2/traceability-matrix.md) |
| BR-07 | Sprint 3: เช็กชื่อได้เฉพาะ registration ACTIVE ของกิจกรรมนั้นเมื่อ server `now ≥ startsAt`; เช็กชื่อซ้ำได้ค่าเดิม (idempotent); ไม่มี undo; CANCELLED/คนละกิจกรรมตอบ 404 เหมือนไม่พบ; DB `CHECK` ห้าม CANCELLED มี `checkedInAt` | F-07 / 3 | S3-T01, S3-T03, S3-T05, S3-T07, S3-T08, S3-T12 ใน [สัญญา F-07/F-08 v1.0](../sprint-3/f07-f08-contract.md); implemented (PR #69, #70) |

**ข้อเสนอด้านการออกแบบกฎความจุ:** ทำการตัดสินที่ฝั่ง API/ฐานข้อมูลด้วย transaction ที่คุมคำขอแข่งกันได้ เช่น ล็อกแถว Event ก่อนนับและสร้างรายการ หรือใช้กลไกจองแบบ atomic และบังคับ uniqueness ระดับฐานข้อมูลด้วย เมื่อเพิ่ม cancellation ให้รักษาประวัติและเงื่อนไขหนึ่งรายการที่ active ต่อคู่ Participant–Event วิธีเก็บสถานะ/constraint และการตอบเมื่อแข่งกันให้ตัดสินใน System-Level SDS และสัญญา F-03 ไม่ถือว่าการอ่าน `count` แล้ว `insert` โดยไม่มีการควบคุมการแข่งขันเพียงพอ

## 4. Feature inventory และแผนสาม Sprint

| Sprint | Feature / ผลลัพธ์และเกณฑ์ออกจาก Sprint | พึ่งพา |
|---|---|---|
| 1 — ลงทะเบียนครบวงจร | F-01 Auth & Identity; F-02 Publish & Discover; F-03 Register & My Registrations; F-04 Organizer Roster. ส่งมอบ flow ที่ทำงานตั้งแต่ Organizer login/publish → Participant login/register/อ่านรายการตน → Organizer เจ้าของอ่าน roster; ผ่าน AC/STS และ regression ที่ระบุ, review โดย teammate, รวม release เข้า `main` และบันทึก SHA/tag ที่ตรงกับผลทดสอบจริง | F-02 ต้องมี F-01; F-03 ต้องมี F-01/F-02; F-04 ต้องมี F-02/F-03 |
| 2 — จัดการการลงทะเบียน (**released ใน `main` `384dc08`**) | F-05 Cancellation (PR #59, #61); F-06 Deadlines & Capacity Management (PR #60, #62); concurrency ครบสามคู่: สมัครชนลด capacity S2-T09 (#63), ยกเลิกชนลด capacity (#64), สมัครชนยกเลิก (#73). ส่งมอบสถานะ/ประวัติยกเลิก การคืนที่นั่ง และการปิดรับ/ปรับความจุ โดยไม่ทำให้ duplicate, ownership หรือการกัน oversell เดิมเสีย; ตรวจ migration และ regression ก่อน review/release | ฐาน Sprint 1 และสัญญาที่กำหนดเส้นตาย/สถานะ; cancellation, capacity change และ registration ต้องใช้กติกา concurrency ที่สอดคล้องกัน |
| 3 — บันทึกผลการเข้าร่วม (**released ใน `main` `384dc08` ตาม [สัญญา F-07/F-08 v1.0](../sprint-3/f07-f08-contract.md)**) | F-07 Check-in (PR #69, #70); F-08 Attendance Summary (PR #71). ส่งมอบการเช็กชื่อโดย Organizer เจ้าของและสรุปที่เทียบกับข้อมูลจริง; ผ่าน authorization, integration และ full regression ก่อน reviewed final release | F-07 ใช้รายชื่อและสถานะการลงทะเบียน; F-08 ใช้ข้อมูล F-07 |

**จุดตรวจตามปฏิทินรายวิชา (ไม่ใช่การยืนยันวันเริ่ม/จบ Sprint):** Project Deliverable 2 ระบุ 29 พฤศจิกายน 2026 ให้รายงาน Sprint 2 ที่เสร็จและความคืบหน้า Sprint 3; final project ระบุ 13 ธันวาคม 2026. กำหนดส่ง Lab 5 วันที่ 15 พฤศจิกายน 2026 เป็นคนละ deliverable และห้ามอนุมานว่าเป็นวันส่ง Sprint 1/Deliverable 1 ของ Group Project. ทีมต้องยืนยันตาราง Sprint จริงกับอาจารย์/ประกาศรายวิชา ไม่สร้างวันส่งขึ้นเอง

Docker, CI/CD และ deployment เป็นสายงาน **Lab 5** ที่ต่อยอด Sprint 1 release ไม่ใช่ฟีเจอร์ Sprint 2 และไม่ต้องเปิด GCP เพื่อทำ S1-01

## 5. แนวทาง stack สำหรับให้ทีมยืนยัน

**ข้อเสนอ:** React + Vite สำหรับ UI, Express + TypeScript สำหรับ API, PostgreSQL สำหรับข้อมูลถาวร, Prisma สำหรับ schema/migration/การเข้าถึงข้อมูล เลือกเพราะทีมมีตัวอย่างใกล้เคียงและมี Node บนเครื่อง แต่ repo ทีมยังไม่ได้ใช้ stack นี้จริง ต้องให้ทั้งคู่ยืนยันก่อนกำหนดเวอร์ชันและคำสั่งติดตั้ง/run/build/test/migrate/seed

แยกสามชั้นทางตรรกะ ไม่จำเป็นต้องแยกหลายบริการ เสนอให้ UI และ API ใช้ origin เดียวกันเมื่อ deploy; เก็บ session ฝั่ง server ในที่เก็บถาวรพร้อม cookie ที่ตั้งค่าความปลอดภัยเหมาะสม กำหนด session expiry, logout, password hashing, การป้องกัน CSRF, ตัวแปร environment และข้อมูล seed ใน SDS/สัญญา F-01 ไม่ใส่รหัสผ่านจริงใน repo หรือเอกสาร เปิด Docker Engine หรือเลือกสภาพแวดล้อม PostgreSQL สำหรับพัฒนาและทดสอบในขั้นที่ได้รับอนุญาต ไม่ใช้ฐานข้อมูลจริงสำหรับการทดสอบอัตโนมัติ

## 6. Decision log สำหรับสองคน

- **Davidice23:** อนุมัติร่าง v0.1 (D-01 ถึง D-06) ผ่านข้อความ `ok approve` ในแชตนี้
- **Khawpun124:** Davidice23 แจ้งในแชตนี้ว่า `Khawpun124 already approve` หลังจากขอให้เพื่อนตรวจ D-01 ถึง D-06; ไม่ได้แจ้งข้อแก้ไขเพิ่มเติม บันทึกนี้อ้างอิงคำแจ้งของ Davidice23 ไม่ใช่การยืนยันที่ Codex ได้รับโดยตรงหรือหลักฐาน PR review บน GitHub

| ID | สิ่งที่ต้องยืนยัน | ข้อเสนอ |
|---|---|---|
| D-01 | บริบทกิจกรรมและข้อมูล | เวิร์กช็อปมหาวิทยาลัย ใช้บัญชี/ข้อมูลจำลองและแสดงเท่าที่จำเป็น |
| D-02 | เส้นทางและสถานะ Sprint 1 | สร้างแล้วเผยแพร่ทันที, Participant ต้องล็อกอิน, แสดงวันเวลาแต่ยังไม่ปิดรับอัตโนมัติ |
| D-03 | Capacity และ duplicate | จำนวนเต็มบวก, หนึ่งรายการ active ต่อคนต่อกิจกรรม, เต็ม/ซ้ำไม่เพิ่มแถว, ที่นั่งสุดท้ายมีผู้ชนะได้หนึ่งคน |
| D-04 | Ownership | ผู้จัดเห็น roster เฉพาะกิจกรรมตน; ผู้เข้าร่วมเห็นเฉพาะรายการตน; backend ตรวจสิทธิ์ |
| D-05 | Sprint 2–3 | Sprint 2: ยกเลิก/ปิดรับ/เปลี่ยนความจุ; Sprint 3: เช็กชื่อ/สรุปผล |
| D-06 | Stack และวิธีทดสอบ | React/Vite + Express/TypeScript + PostgreSQL/Prisma หรือระบุทางเลือกและเหตุผล |

## 7. เกณฑ์จบ S1-01 และเกณฑ์ส่งต่อ Lab 5

**S1-01 พร้อมส่งต่อเมื่อ:** ทั้งคู่ตกลง D-01 ถึง D-06, มีขอบเขต/ข้อยกเว้นที่ชัด, ทุกข้อกำหนดในร่างชี้ไปที่ feature และ Sprint และบันทึกความเห็นที่ยังไม่ลงตัวอย่างตรงไปตรงมา จากนั้นจึงทำ System-Level SDS และ feature contracts โดยแต่ละสัญญามี Feature-Level SDS, UI/API/data spec เท่าที่เกี่ยวข้อง, Acceptance Criteria, STS และ Definition of Done ก่อนเขียนโค้ดฟีเจอร์นั้น เก็บประวัติการเปลี่ยนแปลงและหลักฐาน red→green ของกฎสำคัญ

**Sprint 1 ส่งต่อ Lab 5 ได้เมื่อ:** ทำงานผ่าน Issue → feature/fix branch จาก staging → PR เข้า staging ที่เพื่อนร่วมทีมตรวจอย่างมีสาระ → integration tests → reviewed release PR เข้า `main` แล้วมี tag หรือ commit SHA ของ release ที่รันได้จริง บันทึก setup, คำสั่ง, ผลทดสอบ และเวอร์ชันที่ทดสอบให้ตรงกับ release; ถ้ามีผล fail/skip ให้รายงาน ไม่อ้างผลจาก commit อื่นหรืออ้างว่าอาจารย์ตรวจรับแล้วโดยไม่มีหลักฐาน การส่งต่อเป็น baseline สำหรับทำข้อกำหนด Lab 5 (Docker/CI/CD/deployment) ไม่ได้แปลว่า R-01–R-12 หรือ C-01–C-06 เสร็จแล้ว และไม่ใช่หลักฐาน deploy/ตรวจรับ

**บันทึกการปรับแผน v0.2:** เพิ่มผลลัพธ์/เกณฑ์ออกจากแต่ละ Sprint และแยกวัน checkpoint ของ Group Project ออกจากกำหนดส่ง Lab 5 โดยไม่เปลี่ยนการตัดสินใจ D-01 ถึง D-06 ดู [บันทึกการยืนยัน Sprint 1 v0.2](s1-02-system-level-sds.md)

**บันทึกการปรับแผน Lab 7 CR #49 (v0.3 amendment, 28 พ.ย. 2026):** เพิ่ม BR-06 สำหรับ FR-02/F-02 โดยไม่เปลี่ยนขอบเขตของ F-06; version references และ review history อยู่ใน [Feature Contracts & STS §8](s1-02-feature-contracts-and-sts.md).

**Change record — Sprint 2 (29 พ.ย. 2026; PR #54):** BR-05 และ cutoff เปลี่ยนจาก Sprint 1 ที่ไม่ได้ตรวจเวลาสมัคร; event เดิมที่ deadline เป็น null ใช้ `startsAt` เป็น cutoff. เพิ่มการเก็บประวัติยกเลิกและนับเฉพาะ ACTIVE ตาม [สัญญา F-05/F-06](../sprint-2/f05-f06-contract-proposal.md); ติดตาม #55 และ #56. ข้อกำหนดนี้ยังไม่ใช่หลักฐาน implementation, test หรือ release.

**Change record — v0.4 (30 พ.ย. 2026):** ปรับ FR-03/FR-04/FR-05/FR-06/BR-05 และ feature inventory ให้ตรงกับโค้ดที่ merge เข้า `staging` (`0cbfe97` #59, `0567c10` #61, `5f3f92e` #60, `6c0ace9` #63, `e49d97e` #62, `14206fb` #64). ไม่มีการเปลี่ยนกฎธุรกิจจากสัญญา v1.0. ผลทดสอบและช่องว่าง (manual QA, concurrency สมัครชนยกเลิก, release บน `main`) อยู่ใน [Traceability matrix](../sprint-2/traceability-matrix.md).

**Change record — v0.5 (30 พ.ย. 2026):** FR-07, FR-08 และ BR-07 เปลี่ยนจาก PLANNED เป็น implemented ตามสัญญา F-07/F-08 v1.0 (PR #68) ผ่าน PR #69 (`0417d2e`), #70 (`e0886f5`) และ #71 (`50797b9`); concurrency สมัครชนยกเลิกของ Sprint 2 ครบผ่าน PR #73 (`fcaf35c`). Feature inventory ของ Sprint 2–3 อัปเดตตามนี้. ไม่มีการเปลี่ยนกฎธุรกิจจากสัญญา; ยังไม่ release บน `main` และ manual QA ยังไม่ได้ทำ (ดู [Traceability matrix](../sprint-2/traceability-matrix.md) และ [แผน Sprint 3](../sprint-3/plan.md)).

**Change record — v0.6 (30 พ.ย. 2026):** ไม่เปลี่ยนข้อกำหนด FR/BR/NFR. Manual QA ของ RC1 พบ QA-1 (focus หลุดหลังสมัคร/ยกเลิก/เช็กชื่อ) และแก้ใน PR #80; release candidate RC2 (application `84bf412`, PR #81) ผ่าน CI #46320464118 และ manual retest ของ FR-03, FR-05, FR-07, FR-08 ด้วยคีย์บอร์ดและ Windows Narrator + Edge บนฐานข้อมูล QA แยก ([RC2 manual QA](../sprint-3/rc2-manual-qa.md)). ฟอร์มตั้งค่า F-06 ทดสอบด้วยคีย์บอร์ดและ Narrator แล้วพบ QA-8 (focus หลุดหลังกดปุ่มบันทึก). ข้อที่ยังเปิด: การตัดสิน QA-6/QA-8, ไม่ได้ทดสอบบนมือถือจริง, ยังไม่มีผลบน GCP; QA-2/3/5 เลื่อนไปทำภายหลัง. ยังไม่ release บน `main`.

**Change record — v0.7 (30 พ.ย. 2026):** ไม่เปลี่ยนข้อกำหนด FR/BR/NFR. Davidice23 ตัดสินแก้ QA-6 (roster ไม่ระบุกิจกรรม; เสี่ยงเช็กชื่อผิดกิจกรรมแบบย้อนกลับไม่ได้) และ QA-8 ก่อน release; แก้ฝั่ง client ใน PR #83. Release candidate RC3 (application `5725869`, PR #84) ผ่าน CI [#46384523858](https://github.com/Davidice23/event-registration-attendance/actions/runs/46384523858) และ manual retest roster/เช็กชื่อ/ตั้งค่า ด้วยคีย์บอร์ดและ Windows Narrator + Edge ([RC3 manual QA](../sprint-3/rc3-manual-qa.md)); RC2 (#81) ปิดโดยไม่ merge และผลเป็นประวัติ. ข้อที่ยังเปิด: ไม่ได้ทดสอบบนมือถือจริง, ยังไม่มีผลบน GCP; QA-2/3/5 เลื่อนไปทำภายหลัง. ยังไม่ release บน `main`.

**Change record — v1.0 Final (30 พ.ย. 2026):** ไม่เปลี่ยนข้อกำหนด FR/BR/NFR. RC3 merge เข้า `main` เป็น release `main` `384dc083b874fc7861ce792cb03f5fcde61017ff` (PR #84, merge 30 พ.ย. 2026; tag `d2-sec131-punice-final`; GCP revision `sbdec8d5b-00009-2h2`) และผ่าน deploy run [46399980844](https://github.com/Davidice23/event-registration-attendance/actions/runs/46399980844) กับการตรวจหลัง deploy บน GCP. ทีมตัดสิน freeze โค้ดที่ `384dc08` สำหรับ Final: QA-2, QA-3, QA-5 (a11y ระดับ Low) ไม่แก้และบันทึกเป็นข้อจำกัด. Final release คือ docs-only release `main` `99e892d94fdf7fefad332dc269cca9773b704d38` (PR #87, merge 30 พ.ย. 2026) deploy ด้วย run 46448030466 เป็น revision `sbdec8d5b-00010-69s`; โค้ดแอปเหมือน `384dc08` ทุกไฟล์ (`384dc08` คงเป็น frozen application source และ D2 baseline; tag `d2-sec131-punice-final` ไม่เปลี่ยน; tag ของ Final รอยืนยันชื่อ).

## เอกสารอ้างอิง

- Group Work Specification v1, §§5–8: สถาปัตยกรรม, auth, ขอบเขตขั้นต่ำ Theme 3, แผน Sprint และ workflow
- Project Deliverable 1 v1, §§2–4: baseline, ข้อกำหนดเอกสาร, สัญญาและหลักฐาน Sprint 1
- Lab 5 updated handout, §§1–4: ใช้ Sprint 1 release ของทีมเป็นฐานสำหรับ Docker, CI/CD และ deploy
