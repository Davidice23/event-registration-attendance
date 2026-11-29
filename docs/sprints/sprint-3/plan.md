# แผนงานที่เหลือถึง Final (13 ธ.ค. 2026)

**เวอร์ชันปัจจุบัน:** v2.6 (30 พ.ย. 2026). ตั้งแต่ v2.4 จะเก็บ snapshot ของตารางแผนก่อนหน้าเฉพาะรอบที่เปลี่ยนเจ้าของ และบันทึกทุกการเปลี่ยนใน change log; ห้ามลบประวัติเดิม<br>
**กำหนดของรายวิชาที่เลื่อนไม่ได้:** Final project 13 ธ.ค. 2026 ช่วงสอบคือ 1–11 ธ.ค. 2026<br>
**บทบาท:** ผู้เขียนกับผู้รีวิวของแต่ละ PR ต้องเป็นคนละคน (ห้าม self-approve) ตามคอลัมน์ "เจ้าของ" และ "ผู้รีวิว" ด้านล่าง. ตั้งแต่ v2 งานส่วนใหญ่เป็นของ Khawpun124 โดยมี Davidice23 รีวิว; ใน v2.2 F-08 เป็นของ Davidice23 โดยมี Khawpun124 รีวิว. ใน v2.4 แถว 6–8 เป็นของ Davidice23 โดย Khawpun124 รีวิว; ใน v2.5 แถว 9a เป็นของ Davidice23 โดย Khawpun124 รีวิว (แถว 9b: Khawpun เตรียม tag/post-deploy; Davidice23 merge หลัง Khawpun approve release PR และได้รับการยืนยันจาก David แยกต่างหาก). **Davidice23 ต้องยืนยันก่อน merge เข้า `main`** เพราะ push `main` deploy อัตโนมัติ<br>**Candidate (นิยามปัจจุบัน):** release PR #79 ใช้ snapshot branch `release/sprint3-rc1` ที่ application source SHA `8b0acdf971d5058ae4d19631a0d9950e9fd33e74`; ไม่ตาม `staging`. ใช้ source SHA นี้สำหรับ S3-T13, manual QA และ final traceability. การเปลี่ยนโค้ด/เทสบน release branch ทำให้เป็น candidate ใหม่และต้องรัน regression/QA ที่เกี่ยวข้องซ้ำ. อนุญาต docs-only commit เพื่อเติม traceability ได้ โดยระบุ docs SHA และรัน CI ใหม่บน merge ref; ไม่ต้องทำ manual QA ซ้ำเฉพาะเมื่อ diff ไม่แตะ `client/`, `server/`, `prisma/`, `e2e/`. การเปิด release PR หรือ CI ผ่านไม่ใช่การอนุญาตให้ merge; ต้องได้ Khawpun124 approve และ Davidice23 ยืนยันแยกต่างหากก่อน merge `main`.<br>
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

## แผนเดิม (v2.4; เก็บไว้เป็นประวัติ)

**Candidate:** SHA ของ `staging` ที่ freeze เป็น head ของ release PR `staging → main`; บันทึก SHA และห้ามเปลี่ยน candidate ระหว่าง S3-T13/manual QA. ถ้ามี commit ใหม่หลัง freeze ให้ถือเป็น candidate ใหม่และรัน S3-T13 ซ้ำ. เปิด PR/รันทดสอบได้โดยยังไม่ merge หรือ deploy; merge เข้า `main` ต้องรอแถว 6–8 และ Davidice23 ยืนยัน

| # | งาน | เจ้าของ | ผู้รีวิว | ขึ้นกับ | เป้าหมาย | สถานะ / หลักฐาน |
|---|---|---|---|---|---|---|
| 1 | ล็อก [contract F-07/F-08 v1.0](f07-f08-contract.md) และเปิด Issue F-07/F-08 | Khawpun124 | Davidice23 | — | 1 ธ.ค. | **DONE** 30 พ.ย. — PR #68 → `723707e`; Issue #66, #67 |
| 2 | F-07 server (#66): migration `checkedInAt` + check-in API + roster field (RED → GREEN); STS S3-T01–T05, S3-T12 | Khawpun124 | Davidice23 | 1 | 4 ธ.ค. | **DONE** 30 พ.ย. — PR #69 → `0417d2e` (RED `5535fa7` → GREEN `4316d5f`) |
| 3 | F-07 UI + concurrency (#66): ปุ่ม/สถานะเช็กชื่อใน roster + E2E (S3-T06); เช็กชื่อซ้ำพร้อมกัน (S3-T07) และเช็กชื่อชนยกเลิก (S3-T08) | Khawpun124 | Davidice23 | 2 | 5 ธ.ค. | **DONE** 30 พ.ย. — PR #70 → `e0886f5`; Issue #66 ปิดแล้ว |
| 4 | Concurrency สมัครชนยกเลิก (ค้างจาก Sprint 2, #55) | Khawpun124 | Davidice23 | — | 6 ธ.ค. | **DONE** 30 พ.ย. — PR #73 → `fcaf35c` (test `e6425ac`; CI 46303134187, integration 69/69). Manual QA ของ F-05 ยังค้างในแถว 7 |
| 5 | F-08 server + UI summary (#67): S3-T09 (ว่าง/ACTIVE/CANCELLED/เช็กชื่อ), S3-T10 (สิทธิ์, no-leak, `no-store`), S3-T11 (อ่านระหว่างเช็กชื่อ) | **Davidice23** | **Khawpun124** | 2 | 7 ธ.ค. | **DONE** 30 พ.ย. — PR #71 → `50797b9` (RED `17106dc` → GREEN `8429295`, `f06bf30` → fixes `d41487c`); Issue #67 ปิดแล้ว |
| 6 | Regression ทั้งชุด (S3-T13) บน candidate SHA ที่ freeze ในแถว 9a | **Davidice23** | **Khawpun124** | 2–5, 9a | 9 ธ.ค. | PLANNED — run 46303942738 เป็นผลบน staging ก่อน freeze ไม่ใช่ผล candidate; รัน CI ของ release PR หรือ workflow บน SHA เดียวกัน แล้วบันทึกผล/SHA |
| 7 | Manual QA: F-05 keyboard/mobile, F-06 + F-07 + F-08 screen reader บน build จาก candidate SHA | **Davidice23** | **Khawpun124** | 3, 5, 9a | 9 ธ.ค. | PLANNED — ยังไม่มีผล manual; บันทึก environment, SHA, ขั้นตอน, ผลจริง และหลักฐาน |
| 8 | อัปเดต SRS/SDS/traceability สำหรับ Sprint 3 หลัง regression และ manual QA | **Davidice23** | **Khawpun124** | 2–7, 9a | 10 ธ.ค. | IN PROGRESS — PR #75 (`3c6f923`) เป็น interim; Khawpun124 เขียนและ Davidice23 อนุมัติ. เติมผลแถว 6–7 โดยไม่อ้าง PASS ล่วงหน้า |
| 9a | เตรียม candidate: freeze SHA ของ `staging` และเปิด release PR `staging → main` โดยยังไม่ merge | Khawpun124 | Davidice23 | 1–5 | 8 ธ.ค. | PLANNED — บันทึก SHA/PR; หลัง freeze ห้ามเปลี่ยน SHA จนทดสอบเสร็จ |
| 9b | Merge `main` → deploy → tag → post-deploy check | Khawpun124 เตรียม | **Davidice23 ยืนยันก่อน merge** | 6–8, 9a และการยืนยันจาก Davidice23 | 11 ธ.ค. | PLANNED — ห้าม merge/deploy ก่อนทุก gate ผ่านและ Davidice23 ยืนยัน |
| 10 | PDF Final | Khawpun124 | Davidice23 | 9b | 12 ธ.ค. | PLANNED |

## แผนปัจจุบัน (v2.6)

| # | งาน | เจ้าของ | ผู้รีวิว | ขึ้นกับ | เป้าหมาย | สถานะ / หลักฐาน |
|---|---|---|---|---|---|---|
| 1 | ล็อก [contract F-07/F-08 v1.0](f07-f08-contract.md) และเปิด Issue F-07/F-08 | Khawpun124 | Davidice23 | — | 1 ธ.ค. | **DONE** 30 พ.ย. — PR #68 → `723707e`; Issue #66, #67 |
| 2 | F-07 server (#66): migration `checkedInAt` + check-in API + roster field (RED → GREEN); STS S3-T01–T05, S3-T12 | Khawpun124 | Davidice23 | 1 | 4 ธ.ค. | **DONE** 30 พ.ย. — PR #69 → `0417d2e` (RED `5535fa7` → GREEN `4316d5f`) |
| 3 | F-07 UI + concurrency (#66): ปุ่ม/สถานะเช็กชื่อใน roster + E2E (S3-T06); เช็กชื่อซ้ำพร้อมกัน (S3-T07) และเช็กชื่อชนยกเลิก (S3-T08) | Khawpun124 | Davidice23 | 2 | 5 ธ.ค. | **DONE** 30 พ.ย. — PR #70 → `e0886f5`; Issue #66 ปิดแล้ว |
| 4 | Concurrency สมัครชนยกเลิก (ค้างจาก Sprint 2, #55) | Khawpun124 | Davidice23 | — | 6 ธ.ค. | **DONE** 30 พ.ย. — PR #73 → `fcaf35c` (test `e6425ac`; CI 46303134187, integration 69/69). Manual QA ของ F-05 ยังค้างในแถว 7 |
| 5 | F-08 server + UI summary (#67): S3-T09 (ว่าง/ACTIVE/CANCELLED/เช็กชื่อ), S3-T10 (สิทธิ์, no-leak, `no-store`), S3-T11 (อ่านระหว่างเช็กชื่อ) | **Davidice23** | **Khawpun124** | 2 | 7 ธ.ค. | **DONE** 30 พ.ย. — PR #71 → `50797b9` (RED `17106dc` → GREEN `8429295`, `f06bf30` → fixes `d41487c`); Issue #67 ปิดแล้ว |
| 6 | Regression ทั้งชุด (S3-T13) บน candidate SHA ที่ freeze ในแถว 9a | **Davidice23** | **Khawpun124** | 2–5, 9a | 9 ธ.ค. | PLANNED — run 46303942738 เป็นผลบน staging ก่อน freeze ไม่ใช่ผล candidate; รัน CI ของ release PR หรือ workflow บน SHA เดียวกัน แล้วบันทึกผล/SHA |
| 7 | Manual QA: F-05 keyboard/mobile, F-06 + F-07 + F-08 screen reader บน build จาก candidate SHA | **Davidice23** | **Khawpun124** | 3, 5, 9a | 9 ธ.ค. | PLANNED — ยังไม่มีผล manual; บันทึก environment, SHA, ขั้นตอน, ผลจริง และหลักฐาน |
| 8 | อัปเดต SRS/SDS/traceability สำหรับ Sprint 3 หลัง regression และ manual QA | **Davidice23** | **Khawpun124** | 2–7, 9a | 10 ธ.ค. | IN PROGRESS — PR #75 (`3c6f923`) เป็น interim; Khawpun124 เขียนและ Davidice23 อนุมัติ. เติมผลแถว 6–7 โดยไม่อ้าง PASS ล่วงหน้า |
| 9a | เตรียม candidate: สร้าง snapshot branch `release/sprint3-rc1` ที่ application SHA และเปิด release PR #79 → `main` โดยยังไม่ merge | **Davidice23** | **Khawpun124** | 1–5 | 8 ธ.ค. | **DONE** 30 พ.ย. — application SHA `8b0acdf971d5058ae4d19631a0d9950e9fd33e74`; PR #79 head ถูกตรึงแยกจาก `staging`; CI ใหม่, regression, manual QA และ traceability ยัง pending |
| 9b | Merge release PR #79 `release/sprint3-rc1 → main` → auto-deploy → tag → post-deploy check | Davidice23 (merge หลังผ่าน gate); Khawpun124 (tag/post-deploy) | — (release PR reviewer คือ Khawpun124 ในแถว 9a; Davidice23 confirmation เป็น gate แยก ไม่ใช่ review) | 6–8, 9a และ Davidice23 ยืนยัน | 11 ธ.ค. | PLANNED — Khawpun124 ต้อง APPROVE PR #79 บน candidate ที่ตรวจแล้ว; ใช้ merge commit (ไม่ squash/rebase). หลัง migration ห้าม rollback เป็น image ก่อน Sprint 2; recovery เป็น roll-forward เท่านั้น. Davidice23 ยืนยันเป็นลายลักษณ์อักษรก่อน merge; หลัง auto-deploy Khawpun124 ตรวจ revision/digest และบันทึก tag |
| 10 | PDF Final | Khawpun124 | Davidice23 | 9b | 12 ธ.ค. | PLANNED |

## Change log

| วันที่ | เวอร์ชัน | การเปลี่ยน | เหตุผล | ผู้ตกลง |
|---|---|---|---|---|
| 29 พ.ย. 2026 | v1 | แผนใน PDF Deliverable 2 Part C: F-06 Organizer UI และ S2-T09 (Khawpun124, 2 ธ.ค.), concurrency สมัครชนยกเลิก/ยกเลิกชนลด capacity (6 ธ.ค.), F-05 manual QA (Davidice23, 3 ธ.ค.), contract F-07/F-08 (ทั้งคู่, 1 ธ.ค.), F-07 (Davidice23, 7 ธ.ค.), F-08 (Khawpun124, 9 ธ.ค.), SRS/SDS/traceability (ทั้งคู่, 10 ธ.ค.), release (ทั้งคู่, 12 ธ.ค.) | แผนตอนส่ง D2 | Khawpun124 (เขียน PDF) |
| 29–30 พ.ย. 2026 | — | เสร็จก่อนแผน: F-06 UI (#62), S2-T09 (#63), ยกเลิกชนลด capacity (#64), SRS/SDS/traceability Sprint 2 (#65) | ทำต่อหลังส่ง D2 | Davidice23 review + merge |
| 30 พ.ย. 2026 | v2 | Davidice23 ตกลงข้อตัดสินใจ F-07/F-08 ทั้ง 6 ข้อ และ**โอนงานที่เหลือทั้งหมดให้ Khawpun124**: F-07 (เดิม Davidice23), concurrency สมัครชนยกเลิก (เดิม Davidice23), manual QA (เดิมแบ่งกัน); ดึง F-07 เป็น 4–5 ธ.ค. และ F-08 เป็น 7 ธ.ค. | Davidice23 ขอให้ Khawpun124 รับผิดชอบงานต่อจากนี้; Sprint 2 เสร็จก่อนแผน | Davidice23 (ข้อความ 30 พ.ย.), Khawpun124 |
| 30 พ.ย. 2026 | v2.1 | แบ่ง STS ตาม Issue ไม่ให้ซ้ำหรือตกหล่น: #66 (F-07) = S3-T01–T08 และ S3-T12; #67 (F-08) = S3-T09–T11; S3-T13 เป็นแถว regression แยก. เดิมแถว 6 รวม S3-T07/T08/T11 ซ้ำกับ Issue | ความเห็นของ Davidice23 ใน #66, #67 | Davidice23 (comment), Khawpun124 |
| 30 พ.ย. 2026 | v2.2 | (ก) **เปลี่ยนผู้รับผิดชอบ F-08 (แถว 5):** เจ้าของจาก Khawpun124 เป็น Davidice23 และผู้รีวิวจาก Davidice23 เป็น Khawpun124 — Davidice23 เขียน PR #71, Khawpun124 รีวิว (Request changes → Approve) และ merge. (ข) **อัปเดตสถานะ:** แถว 1, 2, 3, 5 เป็น DONE พร้อม PR และ merge SHA — เสร็จก่อนเป้าหมาย (1–7 ธ.ค.) ทั้งหมด. (ค) แถว 7 เพิ่ม F-08 ใน manual QA เพราะมี UI ใหม่. (ง) ปรับย่อหน้า "บทบาท" ให้ตรงกับการแบ่งงานจริง. แถวอื่นไม่เปลี่ยน | ทีมตกลงให้ Davidice23 ทำ F-08 และ Khawpun124 รีวิว; F-07/F-08 merge เข้า `staging` แล้วแต่แผนบน `staging` ยังแสดงว่ายังไม่เริ่ม | Davidice23 (ขอให้อัปเดต 30 พ.ย.), Khawpun124 |
| 30 พ.ย. 2026 | v2.3 | แถว 4 (concurrency สมัครชนยกเลิก, #55) เป็น **DONE** — PR #73 (เขียนโดย Khawpun124, รีวิวและ merge โดย Davidice23) → `fcaf35c`, CI 46303134187; เสร็จก่อนเป้าหมาย 6 ธ.ค. ครบทั้งสามคู่ concurrency ของ Sprint 2 (#63, #64, #73). **ไม่เปลี่ยนแถว 7:** manual QA (F-05 keyboard/mobile, F-06/F-07/F-08 screen reader) ยังไม่ได้ทำและไม่อ้างว่าผ่าน. ยังไม่ merge เข้า `main` หรือ deploy. แถวอื่นไม่เปลี่ยน | PR #73 merge เข้า `staging` แล้ว | Davidice23 (ขอให้อัปเดต 30 พ.ย.), Khawpun124 |
| 30 พ.ย. 2026 | v2.4 | (1) โอนแถว 6–8 เป็น Davidice23 โดย Khawpun124 รีวิว; (2) กำหนด candidate เป็น SHA `staging` ที่ freeze ใน head ของ release PR; แยกแถว 9a เตรียม candidate (ก่อนทดสอบ) กับ 9b merge/deploy (หลังแถว 6–8 และยืนยันจาก Davidice23); (3) แถว 8 ขึ้นกับแถว 6–7; (4) บันทึกที่มาของ interim docs: PR #75 Khawpun124 เขียน, Davidice23 อนุมัติ → `3c6f923`; Davidice23 รับช่วง final refresh; (5) เพิ่ม Khawpun124 เป็นผู้รีวิว/ผู้ขอแก้ PR #76 และจำกัด snapshot เดิมไว้เฉพาะรอบเปลี่ยนเจ้าของ | แก้ตาม review PR #76 และการยืนยันรับงานของ Davidice23 | Davidice23; Khawpun124 (review PR #76) |
| 30 พ.ย. 2026 | v2.5 | โอนเจ้าของแถว 9a เป็น Davidice23; เพิ่มนิยาม candidate ถาวรและกำหนดให้แถว 6–8 ใช้ SHA เดียวกัน; แยก Khawpun124 approve release PR บน SHA นั้นจากการยืนยันก่อน merge ของ Davidice23; ระบุ Khawpun124 เตรียม tag/post-deploy checklist และตรวจ revision/digest | Davidice23 ขอรับช่วงเตรียม candidate เอง; แก้ตาม review PR #77 | Davidice23 (ยืนยันในแชต); Khawpun124 (รอรีวิว PR #77) |
| 30 พ.ย. 2026 | v2.6 | เปลี่ยน release candidate จาก head ที่ตาม `staging` (#78) เป็น snapshot branch `release/sprint3-rc1` และ PR #79 → `main` ที่ application SHA `8b0acdf`; ระบุขอบเขต PRs Sprint 2/Sprint 3/docs และ PR #57 เป็น post-D2 polish ไม่ใช่หลักฐาน D2; เพิ่มกติกา docs-only commit, fresh CI, roll-forward-only หลัง migration, ห้าม rollback ไป image ก่อน Sprint 2 และ merge commit เท่านั้น. Regression/manual QA/traceability ยังไม่ผ่านจนกว่าจะทำจริง | แก้ตามรีวิว Khawpun124 ใน #78; สอดคล้องกับ Issue #58 ที่อัปเดต | Davidice23; Khawpun124 (review) |
