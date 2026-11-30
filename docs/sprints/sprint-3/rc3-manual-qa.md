# Manual QA: Sprint 2/3 release candidate RC3

**ผู้ทดสอบ:** Khawpun124 ร่วมกับ AI assistant (Claude)
- Claude: เตรียม environment, ทดสอบ keyboard/focus ใน built-in browser และตรวจฐานข้อมูล
- Khawpun124: ทดสอบด้วย Windows Narrator + Edge

**วันที่:** 30 พ.ย. 2026

**Candidate:** PR #84, branch `release/sprint3-rc3`, application SHA `57258693b83dcafca82e6c4fefb9e8ae034efadf` (merge #83 เข้า `staging`; ยืนยันจาก `/api/health`)
- แทน RC2 (#81, `84bf412`) ซึ่งปิดโดยไม่ merge
- ผลของ RC2 ใน [RC2 manual QA](rc2-manual-qa.md) เป็นหลักฐานของรอบเดิมเท่านั้น

**ขอบเขต:** ทดสอบบนเครื่องเท่านั้น (server `127.0.0.1:3214`) ด้วยฐานข้อมูล PostgreSQL ของ QA ที่แยกจากของจริง
- container แยก, ผู้ใช้สังเคราะห์ `qa-*@example.test`
- seed ใหม่ 30 พ.ย. 2026
- ไม่ใช่ deployed/GCP verification

## 1. สิ่งที่เปลี่ยนจาก RC2

- **โค้ด:** มีเฉพาะ #83 (`101f120`, `13c75a4`) แก้ฝั่ง client อย่างเดียว ไม่เปลี่ยน server, API, Prisma หรือ migration
- **QA-6:** หน้า roster ระบุชื่อกิจกรรมในหัวข้อ `h1`, บรรทัดเวลาเริ่มและสถานที่ และชื่อแท็บ
  - ชื่อแท็บคืนค่าเดิมเมื่อออกจาก roster
  - ปุ่ม "ดูรายชื่อผู้ลงทะเบียน" มี accessible name ที่ต่อท้ายด้วยชื่อกิจกรรม
  - ชื่อกิจกรรมอ่านจาก `GET /api/organizer/events` ซึ่งกรองตาม owner
  - ปุ่มเช็กชื่อจะ disable (พร้อม `aria-describedby` บอกเหตุผล) จนกว่าจะยืนยันกิจกรรมของ owner ได้ ตามรีวิว #83
- **QA-8:** หลังบันทึกการตั้งค่า F-06 focus ไปที่ข้อความผล ทั้งกรณีสำเร็จและ error
  - ย้ายเฉพาะเมื่อ focus หลุดจริง
  - กรณีผลไม่แน่นอนที่ระบบโหลดรายการใหม่ focus ไปที่ข้อความแจ้งของหน้า

## 2. CI

PR #84, run [#46384523858](https://github.com/Davidice23/event-registration-attendance/actions/runs/46384523858) ผ่าน
- head `5725869`, merge ref `ab0b4f0` (= `5725869` merge เข้า `main` `fb8fea2`)
- unit: safety 7, client 72, server 79
- integration: 69
- Playwright E2E: 31 (รวม `e2e/roster-context-settings-focus.spec.ts` 8 test)
- ไม่ใช่ผลบน GCP

## 3. ข้อมูลทดสอบ

QA Organizer A เป็นเจ้าของ:
- QA Started Workshop และ QA Started Seminar: เริ่มแล้ว และทั้งคู่มีผู้เข้าร่วม A และ B ที่ ACTIVE (ชื่อผู้เข้าร่วมซ้ำกันข้าม roster ตามสถานการณ์ QA-6)
- QA Settings Workshop: 2 ที่นั่ง, ACTIVE 2 คน
- QA Open Workshop และ QA Full Workshop

QA Organizer B เป็นเจ้าของ "QA Organizer B Event" (A ACTIVE)

## 4. Part 1: keyboard / focus (Claude, built-in browser, Chromium)

| # | ขั้นตอน | ผลจริง | ผล |
|---|---|---|---|
| K1 | รายการกิจกรรม: accessible name ของปุ่ม roster | ทั้ง 5 ปุ่มเป็น "ดูรายชื่อผู้ลงทะเบียน {ชื่อกิจกรรม}" ไม่ซ้ำกัน; ข้อความที่เห็นไม่เปลี่ยน | PASS |
| K2 | Focus ปุ่มของ Seminar แล้วกด Enter | h1 "รายชื่อผู้ลงทะเบียน: QA Started Seminar"; บรรทัด "เริ่ม … · QA Room"; ชื่อแท็บตรงกัน; ปุ่มเช็กชื่อ enable หลังยืนยันกิจกรรม | PASS |
| K3 | เช็กชื่อ A ด้วย Enter | focus ไปที่ `role=status` "เช็กชื่อ QA Participant A แล้ว"; สรุป 2/1/1/5. DB: Seminar/A เช็กชื่อแล้ว ส่วน Workshop/A และ B ไม่เปลี่ยน | PASS |
| K4 | ปุ่ม "กลับไปกิจกรรมของฉัน", เปิด roster Workshop, แล้วกด Back ของเบราว์เซอร์ | ชื่อแท็บกลับเป็น "Event Registration and Attendance" ทุกครั้ง; roster Workshop แสดงชื่อถูกต้อง ไม่ค้างชื่อเดิม | PASS |
| K5 | Deep link ไป roster ของ Organizer B | ขึ้น alert "ไม่พบกิจกรรมนี้ หรือคุณไม่มีสิทธิ์…"; h1 และชื่อแท็บไม่มีชื่อกิจกรรม; ไม่มีชื่อกิจกรรมหรือผู้เข้าร่วมของ owner อื่น; ปุ่มเช็กชื่อ 0 ปุ่ม; API 404; รายการกิจกรรมของ owner ไม่มีกิจกรรมนี้ | PASS |
| K6 | ชะลอการโหลดชื่อกิจกรรม (probe: override `fetch` ในหน้า) | ปุ่มเช็กชื่อ disable และอ่านเหตุผล "กำลังโหลดชื่อกิจกรรม… ยังเช็กชื่อไม่ได้จนกว่าจะโหลดเสร็จ"; คลิกแล้วไม่มี POST; โหลดเสร็จแล้วปุ่ม enable | PASS |
| K7 | โหลดชื่อกิจกรรมได้ 503 แล้วกด "โหลดชื่อกิจกรรมอีกครั้ง" (probe) | ขึ้น alert และปุ่มมีคำอธิบาย "โหลดชื่อกิจกรรมไม่สำเร็จ จึงยังเช็กชื่อไม่ได้…"; ชื่อแท็บไม่มีชื่อกิจกรรม; retry แล้วแสดงชื่อ, alert 0, ปุ่ม enable; POST 0 | PASS |
| K8 | Settings: ที่นั่ง 1 (ต่ำกว่า ACTIVE 2) แล้วกด Enter บนปุ่มบันทึก | focus อยู่ที่ `role=alert` "จำนวนที่นั่งต้องไม่น้อยกว่าจำนวนผู้ที่สมัครอยู่" (RC2: `<body>`) | PASS (QA-8 แก้แล้ว) |
| K9 | ที่นั่ง 3 แล้วกด Enter บนปุ่ม แล้วกด Tab | focus อยู่ที่ `role=status` "บันทึกแล้ว"; การ์ด 2 / 3; Tab ไปที่ "ดูรายชื่อผู้ลงทะเบียน QA Settings Workshop" | PASS |
| K10 | ที่นั่ง 4 แล้วกด Enter ในช่องข้อมูล | focus ยังอยู่ที่ช่องจำนวนที่นั่ง (ไม่ถูกดึง); "บันทึกแล้ว"; DB capacity 4 | PASS |

K6 และ K7 เปลี่ยนผลตอบของ network เฉพาะในหน้าเว็บ จึงเป็นการ probe สถานะเดียวกันนี้ครอบคลุมด้วย E2E ใน CI แล้ว ส่วนกรณีไม่พบกิจกรรม และกรณีบันทึกการตั้งค่าที่ผลไม่แน่นอน (5xx) ตรวจด้วย E2E เท่านั้น

## 5. Part 2: Windows Narrator + Edge (Khawpun124, คีย์บอร์ดอย่างเดียว)

ผู้ทดสอบรายงานว่า "ทำ N1–N5 แล้ว ได้ยินตามที่คาดทุกข้อ"

| # | ขั้นตอน | เสียงที่คาด | รายงาน | ตรวจ DB |
|---|---|---|---|---|
| N1 | Tab ไปที่ปุ่ม roster ของการ์ด Workshop | "ดูรายชื่อผู้ลงทะเบียน QA Started Workshop" | ตามที่คาด | — |
| N2 | กด Enter เพื่อเปิด roster | หัวข้อ "รายชื่อผู้ลงทะเบียน: QA Started Workshop" | ตามที่คาด | — |
| N3 | เช็กชื่อ B (Enter) แล้วกด Tab | "เช็กชื่อ QA Participant B แล้ว" | ตามที่คาด | Workshop/B เช็กชื่อแล้ว; Workshop/A และ Seminar/B ไม่เปลี่ยน |
| N4 | Settings ที่นั่ง 1 แล้วกด Enter บนปุ่มบันทึก แล้วกด Tab | "จำนวนที่นั่งต้องไม่น้อยกว่าจำนวนผู้ที่สมัครอยู่" | ตามที่คาด | ที่นั่งไม่ถูกลด |
| N5 | ที่นั่ง 5 แล้วกด Enter บนปุ่มบันทึก แล้วกด Tab | "บันทึกแล้ว" แล้วตามด้วย "ดูรายชื่อผู้ลงทะเบียน QA Settings Workshop" | ตามที่คาด | capacity 5 |

**ข้อจำกัด:**
- ข้อ N3 และ N4 ใน checklist ไม่ได้ระบุเสียงที่คาดหลังกด Tab และผู้ทดสอบไม่ได้บรรยายแยก จึงยืนยันตำแหน่ง focus ของสองข้อนี้จาก K3 และ K8
- ข้อ N5 ระบุเสียงหลังกด Tab ไว้ และผู้ทดสอบรายงานว่าได้ยินตามนั้น

## 6. ข้อสรุป

- **QA-6:** แก้แล้วบน RC3
  - roster ระบุกิจกรรมทั้งบนจอ, ในชื่อแท็บ และสำหรับ screen reader
  - เช็กชื่อไม่ได้จนกว่าจะยืนยันกิจกรรมของ owner ได้
  - ไม่เปิดเผยข้อมูลข้าม owner
  - ยืนยันจาก K1–K7, N1–N3 และ E2E
- **QA-8:** แก้แล้วบน RC3
  - focus ไปที่ข้อความผลทั้งกรณีสำเร็จและ error
  - ไม่ดึง focus ที่ผู้ใช้ย้ายเอง
  - ยืนยันจาก K8–K10, N4–N5 และ E2E
- **QA-1 regression** (focus หลังเช็กชื่อ) ยังผ่าน (K3)
- ไม่พบปัญหาใหม่
- QA-2/3/5 ยังเลื่อนไปทำภายหลังตามเดิม
- ข้อสรุป QA-4/QA-7 จากรอบ RC2 ไม่เปลี่ยน เพราะโค้ดส่วนนั้นไม่เปลี่ยน

## 7. ข้อจำกัด

- ทดสอบบนเครื่องด้วยฐานข้อมูล QA แยก ไม่ใช่ GCP/deployed ผลหลัง deploy อยู่ในแถว 9b ของแผน
- ไม่ได้ทดสอบบนมือถือจริง และไม่ได้ทดสอบด้วย NVDA (ใช้ Narrator เท่านั้น)
- RC3 ไม่ได้ retest F-05 สมัคร/ยกเลิก เพราะ #83 ไม่แตะส่วนนั้น ผล RC2 และ E2E ใน CI ของ RC3 ยังครอบคลุมอยู่
