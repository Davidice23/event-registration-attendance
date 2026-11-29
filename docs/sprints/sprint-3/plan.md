# แผนงานที่เหลือถึง Final (13 ธ.ค. 2026)

**เวอร์ชันปัจจุบัน:** v2 (30 พ.ย. 2026). แก้แผนโดย**เพิ่มแถวใน change log** เท่านั้น ห้ามลบหรือเขียนทับแผนเดิม<br>
**กำหนดของรายวิชาที่เลื่อนไม่ได้:** Final project 13 ธ.ค. 2026 ช่วงสอบคือ 1–11 ธ.ค. 2026<br>
**บทบาท:** Khawpun124 เป็นผู้เขียนทุก PR ต่อจากนี้ ส่วน Davidice23 เป็นผู้รีวิวทุก PR (ห้าม self-approve) และ**ต้องยืนยันก่อน merge เข้า `main`** เพราะ push `main` deploy อัตโนมัติ

## แผนปัจจุบัน (v2)

| # | งาน | เจ้าของ | ผู้รีวิว | ขึ้นกับ | เป้าหมาย | สถานะ |
|---|---|---|---|---|---|---|
| 1 | ล็อก [contract F-07/F-08 v1.0](f07-f08-contract.md) และเปิด Issue F-07/F-08 | Khawpun124 | Davidice23 | — | 1 ธ.ค. | IN PROGRESS |
| 2 | F-07 server (#66): migration `checkedInAt` + check-in API + roster field (RED → GREEN); STS S3-T01–T05, S3-T12 | Khawpun124 | Davidice23 | 1 | 4 ธ.ค. | PLANNED |
| 3 | F-07 UI + concurrency (#66): ปุ่ม/สถานะเช็กชื่อใน roster + E2E (S3-T06); เช็กชื่อซ้ำพร้อมกัน (S3-T07) และเช็กชื่อชนยกเลิก (S3-T08) | Khawpun124 | Davidice23 | 2 | 5 ธ.ค. | PLANNED |
| 4 | Concurrency สมัครชนยกเลิก (ค้างจาก Sprint 2) | Khawpun124 | Davidice23 | — | 6 ธ.ค. | PLANNED |
| 5 | F-08 server + UI summary (#67): S3-T09 (ว่าง/ACTIVE/CANCELLED/เช็กชื่อ), S3-T10 (สิทธิ์, no-leak, `no-store`), S3-T11 (อ่านระหว่างเช็กชื่อ) | Khawpun124 | Davidice23 | 2 | 7 ธ.ค. | PLANNED |
| 6 | Regression ทั้งชุด (S3-T13) บน candidate | Khawpun124 | Davidice23 | 2–5 | 9 ธ.ค. | PLANNED |
| 7 | Manual QA: F-05 keyboard/mobile, F-06 + F-07 screen reader | Khawpun124 | Davidice23 | 3 | 9 ธ.ค. | PLANNED |
| 8 | อัปเดต SRS/SDS/traceability สำหรับ Sprint 3 | Khawpun124 | Davidice23 | 2–6 | 10 ธ.ค. | PLANNED |
| 9 | Release candidate → `main` → deploy → tag → post-deploy check | Khawpun124 เตรียม | **Davidice23 ยืนยัน** | 1–8 | 11 ธ.ค. | PLANNED |
| 10 | PDF Final | Khawpun124 | Davidice23 | 9 | 12 ธ.ค. | PLANNED |

## Change log

| วันที่ | เวอร์ชัน | การเปลี่ยน | เหตุผล | ผู้ตกลง |
|---|---|---|---|---|
| 29 พ.ย. 2026 | v1 | แผนใน PDF Deliverable 2 Part C: F-06 Organizer UI และ S2-T09 (Khawpun124, 2 ธ.ค.), concurrency สมัครชนยกเลิก/ยกเลิกชนลด capacity (6 ธ.ค.), F-05 manual QA (Davidice23, 3 ธ.ค.), contract F-07/F-08 (ทั้งคู่, 1 ธ.ค.), F-07 (Davidice23, 7 ธ.ค.), F-08 (Khawpun124, 9 ธ.ค.), SRS/SDS/traceability (ทั้งคู่, 10 ธ.ค.), release (ทั้งคู่, 12 ธ.ค.) | แผนตอนส่ง D2 | Khawpun124 (เขียน PDF) |
| 29–30 พ.ย. 2026 | — | เสร็จก่อนแผน: F-06 UI (#62), S2-T09 (#63), ยกเลิกชนลด capacity (#64), SRS/SDS/traceability Sprint 2 (#65) | ทำต่อหลังส่ง D2 | Davidice23 review + merge |
| 30 พ.ย. 2026 | v2 | Davidice23 ตกลงข้อตัดสินใจ F-07/F-08 ทั้ง 6 ข้อ และ**โอนงานที่เหลือทั้งหมดให้ Khawpun124**: F-07 (เดิม Davidice23), concurrency สมัครชนยกเลิก (เดิม Davidice23), manual QA (เดิมแบ่งกัน); ดึง F-07 เป็น 4–5 ธ.ค. และ F-08 เป็น 7 ธ.ค. | Davidice23 ขอให้ Khawpun124 รับผิดชอบงานต่อจากนี้; Sprint 2 เสร็จก่อนแผน | Davidice23 (ข้อความ 30 พ.ย.), Khawpun124 |
| 30 พ.ย. 2026 | v2.1 | แบ่ง STS ตาม Issue ไม่ให้ซ้ำหรือตกหล่น: #66 (F-07) = S3-T01–T08 และ S3-T12; #67 (F-08) = S3-T09–T11; S3-T13 เป็นแถว regression แยก. เดิมแถว 6 รวม S3-T07/T08/T11 ซ้ำกับ Issue | ความเห็นของ Davidice23 ใน #66, #67 | Davidice23 (comment), Khawpun124 |
