# แผนงานที่เหลือถึง Final (13 ธ.ค. 2026)

**เวอร์ชันปัจจุบัน:** v2.4 (30 พ.ย. 2026). เพิ่ม snapshot แผนปัจจุบันและ change log โดยเก็บ v2.3 ไว้เป็นประวัติ ห้ามลบหรือเขียนทับ<br>
**กำหนดของรายวิชาที่เลื่อนไม่ได้:** Final project 13 ธ.ค. 2026 ช่วงสอบคือ 1–11 ธ.ค. 2026<br>
**บทบาท:** ผู้เขียนกับผู้รีวิวของแต่ละ PR ต้องเป็นคนละคน (ห้าม self-approve) ตามคอลัมน์ "เจ้าของ" และ "ผู้รีวิว" ด้านล่าง. ตั้งแต่ v2 งานส่วนใหญ่เป็นของ Khawpun124 โดยมี Davidice23 รีวิว; ใน v2.2 F-08 เป็นของ Davidice23 โดยมี Khawpun124 รีวิว. ใน v2.4 แถว 6–8 เป็นของ Davidice23 โดย Khawpun124 รีวิว. **Davidice23 ต้องยืนยันก่อน merge เข้า `main`** เพราะ push `main` deploy อัตโนมัติ<br>
**วันที่:** วันที่ merge ใช้เวลาไทย (ICT); SHA คือ merge commit บน `staging`

## แผนเดิม (v2.3; เก็บไว้เป็นประวัติ)

| # | งาน | เจ้าของ | ผู้รีวิว | ขึ้นกับ | เป้าหมาย | สถานะ / หลักฐาน |
|---|---|---|---|---|---|---|
| 1 | ล็อก [contract F-07/F-08 v1.0](f07-f08-contract.md) และเปิด Issue F-07/F-08 | Khawpun124 | Davidice23 | — | 1 ธ.ค. | **DONE** 30 พ.ย. — PR #68 → `723707e`; Issue #66, #67 |
| 2 | F-07 server (#66): migration `checkedInAt` + check-in API + roster field (RED → GREEN); STS S3-T01–T05, S3-T12 | Khawpun124 | Davidice23 | 1 | 4 ธ.ค. | **DONE** 30 พ.ย. — PR #69 → `0417d2e` (RED `5535fa7` → GREEN `4316d5f`) |
| 3 | F-07 UI + concurrency (#66): ปุ่ม/สถานะเช็กชื่อใน roster + E2E (S3-T06); เช็กชื่อซ้ำพร้อมกัน (S3-T07) และเช็กชื่อชนยกเลิก (S3-T08) | Khawpun124 | Davidice23 | 2 | 5 ธ.ค. | **DONE** 30 พ.ย. — PR #70 → `e0886f5`; Issue #66 ปิดแล้ว |
| 4 | Concurrency สมัครชนยกเลิก (ค้างจาก Sprint 2, #55) | Khawpun124 | Davidice23 | — | 6 ธ.ค. | **DONE** 30 พ.ย. — PR #73 → `fcaf35c` (test `e6425ac`; CI 46303134187, integration 69/69). Manual QA ของ F-05 ยังค้างในแถว 7 |
| 5 | F-08 server + UI summary (#67): S3-T09 (ว่าง/ACTIVE/CANCELLED/เช็กชื่อ), S3-T10 (สิทธิ์, no-leak, `no-store`), S3-T11 (อ่านระหว่างเช็กชื่อ) | **Davidice23** | **Khawpun124** | 2 | 7 ธ.ค. | **DONE** 30 พ.ย. — PR #71 → `50797b9` (RED `17106dc` → GREEN `8429295`, `f06bf30` → fixes `d41487c`); Issue #67 ปิดแล้ว |
| 6 | Regression ทั้งชุด (S3-T13) บน candidate | Khawpun124 | Davidice23 | 2–5 | 9 ธ.ค. | PLANNED |
| 7 | Manual QA: F-05 keyboard/mobile, F-06 + F-07 + F-08 screen reader | Khawpun124 | Davidice23 | 3, 5 | 9 ธ.ค. | PLANNED (ยังไม่ได้ทำ ไม่อ้างว่าผ่าน) |
| 8 | อัปเดต SRS/SDS/traceability สำหรับ Sprint 3 | Khawpun124 | Davidice23 | 2–6 | 10 ธ.ค. | PLANNED |
| 9 | Release candidate → `main` → deploy → tag → post-deploy check | Khawpun124 เตรียม | **Davidice23 ยืนยัน** | 1–8 | 11 ธ.ค. | PLANNED |
| 10 | PDF Final | Khawpun124 | Davidice23 | 9 | 12 ธ.ค. | PLANNED |

## แผนปัจจุบัน (v2.4)

| # | งาน | เจ้าของ | ผู้รีวิว | ขึ้นกับ | เป้าหมาย | สถานะ / หลักฐาน |
|---|---|---|---|---|---|---|
| 1 | ล็อก [contract F-07/F-08 v1.0](f07-f08-contract.md) และเปิด Issue F-07/F-08 | Khawpun124 | Davidice23 | — | 1 ธ.ค. | **DONE** 30 พ.ย. — PR #68 → `723707e`; Issue #66, #67 |
| 2 | F-07 server (#66): migration `checkedInAt` + check-in API + roster field (RED → GREEN); STS S3-T01–T05, S3-T12 | Khawpun124 | Davidice23 | 1 | 4 ธ.ค. | **DONE** 30 พ.ย. — PR #69 → `0417d2e` (RED `5535fa7` → GREEN `4316d5f`) |
| 3 | F-07 UI + concurrency (#66): ปุ่ม/สถานะเช็กชื่อใน roster + E2E (S3-T06); เช็กชื่อซ้ำพร้อมกัน (S3-T07) และเช็กชื่อชนยกเลิก (S3-T08) | Khawpun124 | Davidice23 | 2 | 5 ธ.ค. | **DONE** 30 พ.ย. — PR #70 → `e0886f5`; Issue #66 ปิดแล้ว |
| 4 | Concurrency สมัครชนยกเลิก (ค้างจาก Sprint 2, #55) | Khawpun124 | Davidice23 | — | 6 ธ.ค. | **DONE** 30 พ.ย. — PR #73 → `fcaf35c` (test `e6425ac`; CI 46303134187, integration 69/69). Manual QA ของ F-05 ยังค้างในแถว 7 |
| 5 | F-08 server + UI summary (#67): S3-T09 (ว่าง/ACTIVE/CANCELLED/เช็กชื่อ), S3-T10 (สิทธิ์, no-leak, `no-store`), S3-T11 (อ่านระหว่างเช็กชื่อ) | **Davidice23** | **Khawpun124** | 2 | 7 ธ.ค. | **DONE** 30 พ.ย. — PR #71 → `50797b9` (RED `17106dc` → GREEN `8429295`, `f06bf30` → fixes `d41487c`); Issue #67 ปิดแล้ว |
| 6 | Regression ทั้งชุด (S3-T13) บน candidate | **Davidice23** | **Khawpun124** | 2–5 | 9 ธ.ค. | PLANNED — run 46303942738 ยืนยันชุดทดสอบบน staging เท่านั้น; ต้องระบุ candidate/revision ก่อนรัน S3-T13 |
| 7 | Manual QA: F-05 keyboard/mobile, F-06 + F-07 + F-08 screen reader | **Davidice23** | **Khawpun124** | 3, 5 | 9 ธ.ค. | PLANNED — ยังไม่มีผล manual; ระบุ environment/revision และเก็บหลักฐานตามจริง |
| 8 | อัปเดต SRS/SDS/traceability สำหรับ Sprint 3 | **Davidice23** | **Khawpun124** | 2–6 | 10 ธ.ค. | IN PROGRESS — PR #75 merge `3c6f923`; เป็น interim snapshot โดยยังระบุ S3-T13/manual QA ว่าไม่ run; เติมผลจริงหลังแถว 6–7 |
| 9 | Release candidate → `main` → deploy → tag → post-deploy check | Khawpun124 เตรียม | **Davidice23 ยืนยัน** | 1–8 | 11 ธ.ค. | PLANNED |
| 10 | PDF Final | Khawpun124 | Davidice23 | 9 | 12 ธ.ค. | PLANNED |

## Change log

| วันที่ | เวอร์ชัน | การเปลี่ยน | เหตุผล | ผู้ตกลง |
|---|---|---|---|---|
| 30 พ.ย. 2026 | v2.4 | โอนแถว 6–8 จาก Khawpun124 เป็น Davidice23; Khawpun124 เป็นผู้รีวิว. แถว 8 มี interim docs จาก PR #75 (`3c6f923`) แล้ว แต่ยังต้องเติมผล S3-T13 และ manual QA หลังรันจริง; แถว 6–7 ยัง PLANNED และห้ามอ้าง PASS ก่อนมีหลักฐาน | Davidice23 ขอรับงานต่อเองหลัง merge PR #75 | Davidice23 (ยืนยันในแชต) |
| 29 พ.ย. 2026 | v1 | แผนใน PDF Deliverable 2 Part C: F-06 Organizer UI และ S2-T09 (Khawpun124, 2 ธ.ค.), concurrency สมัครชนยกเลิก/ยกเลิกชนลด capacity (6 ธ.ค.), F-05 manual QA (Davidice23, 3 ธ.ค.), contract F-07/F-08 (ทั้งคู่, 1 ธ.ค.), F-07 (Davidice23, 7 ธ.ค.), F-08 (Khawpun124, 9 ธ.ค.), SRS/SDS/traceability (ทั้งคู่, 10 ธ.ค.), release (ทั้งคู่, 12 ธ.ค.) | แผนตอนส่ง D2 | Khawpun124 (เขียน PDF) |
| 29–30 พ.ย. 2026 | — | เสร็จก่อนแผน: F-06 UI (#62), S2-T09 (#63), ยกเลิกชนลด capacity (#64), SRS/SDS/traceability Sprint 2 (#65) | ทำต่อหลังส่ง D2 | Davidice23 review + merge |
| 30 พ.ย. 2026 | v2 | Davidice23 ตกลงข้อตัดสินใจ F-07/F-08 ทั้ง 6 ข้อ และ**โอนงานที่เหลือทั้งหมดให้ Khawpun124**: F-07 (เดิม Davidice23), concurrency สมัครชนยกเลิก (เดิม Davidice23), manual QA (เดิมแบ่งกัน); ดึง F-07 เป็น 4–5 ธ.ค. และ F-08 เป็น 7 ธ.ค. | Davidice23 ขอให้ Khawpun124 รับผิดชอบงานต่อจากนี้; Sprint 2 เสร็จก่อนแผน | Davidice23 (ข้อความ 30 พ.ย.), Khawpun124 |
| 30 พ.ย. 2026 | v2.1 | แบ่ง STS ตาม Issue ไม่ให้ซ้ำหรือตกหล่น: #66 (F-07) = S3-T01–T08 และ S3-T12; #67 (F-08) = S3-T09–T11; S3-T13 เป็นแถว regression แยก. เดิมแถว 6 รวม S3-T07/T08/T11 ซ้ำกับ Issue | ความเห็นของ Davidice23 ใน #66, #67 | Davidice23 (comment), Khawpun124 |
| 30 พ.ย. 2026 | v2.2 | (ก) **เปลี่ยนผู้รับผิดชอบ F-08 (แถว 5):** เจ้าของจาก Khawpun124 เป็น Davidice23 และผู้รีวิวจาก Davidice23 เป็น Khawpun124 — Davidice23 เขียน PR #71, Khawpun124 รีวิว (Request changes → Approve) และ merge. (ข) **อัปเดตสถานะ:** แถว 1, 2, 3, 5 เป็น DONE พร้อม PR และ merge SHA — เสร็จก่อนเป้าหมาย (1–7 ธ.ค.) ทั้งหมด. (ค) แถว 7 เพิ่ม F-08 ใน manual QA เพราะมี UI ใหม่. (ง) ปรับย่อหน้า "บทบาท" ให้ตรงกับการแบ่งงานจริง. แถวอื่นไม่เปลี่ยน | ทีมตกลงให้ Davidice23 ทำ F-08 และ Khawpun124 รีวิว; F-07/F-08 merge เข้า `staging` แล้วแต่แผนบน `staging` ยังแสดงว่ายังไม่เริ่ม | Davidice23 (ขอให้อัปเดต 30 พ.ย.), Khawpun124 |
| 30 พ.ย. 2026 | v2.3 | แถว 4 (concurrency สมัครชนยกเลิก, #55) เป็น **DONE** — PR #73 (เขียนโดย Khawpun124, รีวิวและ merge โดย Davidice23) → `fcaf35c`, CI 46303134187; เสร็จก่อนเป้าหมาย 6 ธ.ค. ครบทั้งสามคู่ concurrency ของ Sprint 2 (#63, #64, #73). **ไม่เปลี่ยนแถว 7:** manual QA (F-05 keyboard/mobile, F-06/F-07/F-08 screen reader) ยังไม่ได้ทำและไม่อ้างว่าผ่าน. ยังไม่ merge เข้า `main` หรือ deploy. แถวอื่นไม่เปลี่ยน | PR #73 merge เข้า `staging` แล้ว | Davidice23 (ขอให้อัปเดต 30 พ.ย.), Khawpun124 |
