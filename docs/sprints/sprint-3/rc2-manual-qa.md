# Manual QA: Sprint 2/3 release candidates (RC1 → RC2)

**ผู้ทดสอบ:** Khawpun124 (รับช่วงจาก Davidice23 ตามคำขอใน #79), ร่วมกับ AI assistant (Claude) ซึ่งเตรียม environment,
ทดสอบ keyboard/focus ใน built-in browser และตรวจฐานข้อมูล · **วันที่:** 30 พ.ย. 2026<br>
**ขอบเขต:** ทดสอบบนเครื่องเท่านั้น ด้วยฐานข้อมูล PostgreSQL ของ QA ที่แยกจากของจริง (container แยก, ผู้ใช้สังเคราะห์
`qa-*@example.test`). ไม่ใช่ deployed/GCP verification.

## 1. RC1 (#79, application `8b0acdf`): สิ่งที่พบ

ทดสอบ F-05 (keyboard, viewport 375 px แบบจำลอง), F-06 (keyboard + accessibility tree), F-07/F-08 (keyboard +
accessibility tree, 375 px) ไม่พบ defect ด้าน business rule, สิทธิ์ หรือข้อมูล.

| ID | ระดับ | สิ่งที่พบ | การตัดสิน (Davidice23, #80) |
|---|---|---|---|
| QA-1 | Medium (a11y) | หลังยกเลิก/สมัคร/เช็กชื่อ focus ตกไปที่ `<body>` เพราะปุ่มที่กดถูกลบหรือปิด | แก้ใน RC2 (#80) |
| QA-2 | Low | ใช้ `window.confirm` ของ browser | เลื่อนไปทำภายหลัง |
| QA-3 | Low (UX) | ยังแสดงปุ่มยกเลิกในกิจกรรมที่เริ่มแล้ว (server ปฏิเสธถูกต้อง) | เลื่อนไปทำภายหลัง |
| QA-4 | Low (a11y) | error ตอนยกเลิกใช้ `role=status` แทน `alert` | ตรวจใน RC2 ว่าเป็นตัวบล็อกหรือไม่ |
| QA-5 | Low (a11y) | label ในฟอร์มตั้งค่าไม่ระบุชื่อกิจกรรม | เลื่อนไปทำภายหลัง |
| QA-6 | Low (a11y) | หัวข้อหน้า roster ไม่ระบุชื่อกิจกรรม | เลื่อนไปทำภายหลัง |
| QA-7 | Low (a11y) | ยอดสรุปที่อัปเดตไม่ถูกประกาศเอง | ตรวจใน RC2 ว่าเป็นตัวบล็อกหรือไม่ |

## 2. RC2 (#81, application `84bf41238d34d71e99621371ec8a662077bf8a0f`)

ต่างจาก RC1 เฉพาะ #80 (5 ไฟล์ใน `client/src/ui/`). CI ของ #81: run 46320464118 ผ่าน (PR head `a95d4e7`).

**Environment:** worktree detached ที่ `84bf412`, `npm run build` ผ่าน, server บน `127.0.0.1` (`/api/health` คืน
`commitSha` = `84bf412…`), ฐานข้อมูล QA seed ใหม่ (migration ครบ 4 ตัว).

**ข้อมูลสังเคราะห์:** QA Open (เริ่ม +7 วัน, 1 ที่, ว่าง) · QA Full (1 ที่, Participant B ACTIVE) · QA Started
(เริ่มแล้ว −1 วัน, A และ B ACTIVE ยังไม่เช็กชื่อ).

### 2.1 Part 1: keyboard และ focus (AI assistant, built-in browser แบบ Chromium)

กด Enter บนปุ่มจริง แล้วตรวจ `document.activeElement`, accessibility tree และ DOM. ไม่ได้ใช้ screen reader.

| # | Focus หลังทำรายการ | Server / ข้อมูล | ผล |
|---|---|---|---|
| R1 สมัคร QA Open | `<p role="status">` "สมัครกิจกรรม “QA Open Workshop” สำเร็จแล้ว" | POST 201 | PASS |
| R2 สมัคร QA Full (error) | `<p role="alert">` "กิจกรรม “QA Full Workshop” เต็มแล้ว สมัครไม่สำเร็จ"; ปุ่ม "เต็มแล้ว" ปิด | POST 409 | PASS |
| C3 ยกเลิก QA Started (error, QA-4) | `<p role="status">` "ปิดรับแล้ว ไม่สามารถยกเลิกการสมัครได้" ได้ focus | ปฏิเสธ; ยัง ACTIVE | PASS |
| K1 เช็กชื่อ A | `<p role="status">` "เช็กชื่อ QA Participant A แล้ว" | สรุป 2/1/1/5 | PASS |
| K2 ยอดสรุป (QA-7) | ส่วนสรุป (`h2`) อยู่ถัดจากข้อความที่ได้ focus; ไม่ใช่ live region | — | ต้องยืนยันด้วย screen reader |
| K3 เช็กชื่อ B | `<p role="status">` "เช็กชื่อ QA Participant B แล้ว"; มีกรอบ focus | สรุป 2/2/0/5 | PASS |

ข้อจำกัด: built-in browser ไม่แสดง `confirm()` จริง (ตอบ Cancel เอง) จึงทดสอบ C1/C2 ไม่ได้ และ C3 ใช้ `confirm` ที่ stub
ให้ตอบ true. ส่วนนี้ย้ายไปทดสอบใน Part 2.

### 2.2 Part 2: screen reader จริง (Khawpun124, Windows Narrator + Microsoft Edge)

Seed ฐานข้อมูลใหม่ก่อนเริ่ม; ใช้คีย์บอร์ดอย่างเดียวและกล่องยืนยันจริง. ผู้ทดสอบรายงานว่า Narrator อ่านข้อความตามที่แสดงบนหน้า;
ผลทุกข้อตรวจซ้ำกับฐานข้อมูล.

| # | ที่ได้ยิน (ตามที่รายงาน) | ฐานข้อมูลหลังทดสอบ | ผล |
|---|---|---|---|
| R1 | ข้อความสมัครสำเร็จ | QA Open: A สมัคร | PASS |
| R2 (error) | ข้อความ "เต็มแล้ว" | QA Full: ไม่มีแถวของ A | PASS |
| C1 | อ่านข้อความในกล่องยืนยัน; กด Enter แล้วอ่านผลการยกเลิก | QA Open: แถวแรกของ A เป็น CANCELLED | PASS |
| C2 | กด Esc: ไม่มีการเปลี่ยนแปลง, focus กลับที่ปุ่มยกเลิก | QA Open: แถวใหม่ของ A ยัง ACTIVE | PASS |
| C3 (error, QA-4) | "ปิดรับแล้ว ไม่สามารถยกเลิกการสมัครได้" ทันทีหลังปิดกล่อง | QA Started: A ยัง ACTIVE | PASS |
| K-err (error) | "ยังเช็กชื่อไม่ได้ กิจกรรมยังไม่เริ่ม" (เปิด roster ของ QA Open โดยไม่ตั้งใจ) | QA Open: ไม่มี `checkedInAt` | PASS |
| K1 | "เช็กชื่อ QA Participant A แล้ว" บน roster ของ QA Started | A มี `checkedInAt` | PASS |
| K2 (QA-7) | กดลูกศรลงครั้งเดียวจากข้อความ: อ่าน "เช็กชื่อแล้ว 2", "ยังไม่เช็กชื่อ 0" | A และ B เช็กชื่อแล้ว | PASS |

หมายเหตุลำดับเหตุการณ์ของ K1: รายงานแรกสามครั้งไม่ตรงกับฐานข้อมูล (ไม่มี `checkedInAt`). เพื่อแยกว่า server มีปัญหาหรือไม่
AI assistant เช็กชื่อ Participant B ผ่าน API ของ RC2 โดยตรง (200, บันทึกเวลา, สรุป 1/1) จึงยืนยันว่า server ทำงานปกติ.
สาเหตุคือผู้ทดสอบเปิด roster ของ QA Open แทน QA Started (ตรงกับ QA-6). หลังเปิด roster ที่ถูกต้อง K1/K2 ผ่าน.
B จึงถูกเช็กชื่อผ่าน API ไม่ใช่ผ่าน UI ในรอบนี้.

## 3. ข้อสรุป

- **QA-1:** แก้แล้วและยืนยันบน RC2 ทั้งด้วยการตรวจ focus และ screen reader.
- **QA-4:** ยังเป็น `role=status` แต่ได้ focus หลังการแก้ QA-1 และ Narrator อ่านทันที — **ไม่ใช่ตัวบล็อก**.
- **QA-7:** ยอดไม่ถูกประกาศเอง แต่อยู่ถัดจากข้อความที่ได้ focus และอ่านได้ด้วยลูกศรลงครั้งเดียว — **ไม่ใช่ตัวบล็อก**.
- **QA-6:** เกิดขึ้นจริงระหว่าง retest (เปิด roster ผิดกิจกรรม); ยังเลื่อนไปทำภายหลังตามการตัดสินของ Davidice23.
- ไม่พบตัวบล็อกของ release ใน RC2. ข้อสรุป QA-4/QA-7 รอ Davidice23 ยืนยัน.

## 4. ข้อจำกัด

- คำที่ screen reader อ่านมาจากรายงานของผู้ทดสอบ (AI assistant ฟังเสียงไม่ได้) แต่ตรวจกับฐานข้อมูลทุกข้อ.
- ใช้ Narrator + Edge เท่านั้น ไม่ได้ทดสอบ NVDA หรือ screen reader บนมือถือ.
- ไม่ได้ทดสอบบนมือถือจริง; มือถือตรวจเฉพาะ viewport 375 px แบบจำลองใน RC1 (โค้ด layout ไม่เปลี่ยนใน RC2).
- ฟอร์มตั้งค่า F-06 ยังไม่ได้ทดสอบด้วย screen reader จริง (RC1 ตรวจด้วย keyboard + accessibility tree; โค้ดไม่เปลี่ยนใน RC2).
- ทดสอบบนเครื่อง ไม่ใช่ deployed/GCP.
