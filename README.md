# Own Roblox FFlag Dumper (Self-Hosted, Auto-Realtime)

ดัมป์ FastFlag offsets ของตัวเอง 100% ไม่ต้องพึ่งเว็บ mirror หรือ repo ของคนอื่น
รันบน **GitHub Actions (`windows-latest`)** อัตโนมัติทุก **15 นาที** (นาทีที่ 4, 19, 34, 49 เพื่อเลี่ยงคิวหนักของ GitHub ลดปัญหา cron ถูกข้ามจนห่างกันหลายชั่วโมง) เมื่อไหร่ที่ Roblox ปล่อย build ใหม่ มันจะ:

1. เช็ก build ล่าสุดจาก `clientsettingscdn.roblox.com/v2/client-version/WindowsPlayer` (รอบที่เวอร์ชันไม่เปลี่ยนใช้เวลา <1 วินาที จบทันที)
2. โหลด `RobloxApp.zip` จาก CDN ของ Roblox เอง (`setup.rbxcdn.com`) แล้วดึงเฉพาะไฟล์ `RobloxPlayerBeta.exe` ออกมา
3. **Static PE analysis:** อ่าน struct record ของ flag ใน binary โดยตรง (ไม่ต้องเปิด process Roblox ไม่ติด Hyperion ไม่ติด headless runner) ใช้เวลาประมวลผลรวม ~7 วินาที ได้ offset ประมาณ 15,400+ ตัว
4. **ความแม่นยำพิสูจน์แล้ว:** ทดสอบเทียบกับการอ่านหน่วยความจำจริง (runtime memory walk 14,774 flags) แล้วตำแหน่ง RVA ตรงกัน **100.00%** และวิธี runtime memory reader แบบ read-only ก็ยังเปิดให้ใช้ได้ผ่าน `--method runtime`
5. Commit & push ไฟล์ใหม่ลง branch `main` ทันที -> ลิงก์ `raw.githubusercontent.com` และ GitHub Pages ของ repo อัปเดตอัตโนมัติ (พร้อมตัว keepalive กัน GitHub ปิด schedule เมื่อไม่มี commit นานเกิน 25 วัน)

## วิธีเอาขึ้น GitHub (ครั้งเดียว แล้วไม่ต้องแตะอีก)

1. สร้าง repo ใหม่บน GitHub (แนะนำ Public เพื่อให้ GitHub Actions ใช้ฟรีไม่จำกัดนาที และ raw link เข้าถึงได้ง่าย) — เช่นชื่อ `roblox-offsets`
2. อัปโหลดไฟล์ในโฟลเดอร์นี้ทั้งหมดขึ้นไป (รวมถึง `.github/workflows/dump.yml`) หรือ `git push` ขึ้น repo นั้น
3. ไปที่แท็บ **Actions** ใน repo -> กดยอมรับเปิดใช้งาน workflows ถ้ามีปุ่มแจ้งเตือน
4. ไปที่ workflow **"Update Roblox FFlag Offsets"** -> กด **Run workflow** ครั้งแรกเพื่อให้มีไฟล์ทันที (ไม่ต้องรอ cron 5 นาทีแรก)
5. รอราว 2–5 นาที ครั้งแรกมันจะโหลด Roblox + dump + push ไฟล์ขึ้น branch `main` (หรือ branch หลักของ repo)
6. *(แนะนำ)* ไปที่ **Settings -> Pages -> Build and deployment -> Deploy from a branch** เลือก branch `main` และโฟลเดอร์ `/ (root)` แล้ว Save — จะได้ URL แบบไม่ติด cache ของ raw.githubusercontent

## ลิงก์ใช้งานจริงของ repo นี้ (พร้อมใช้ได้ทันที)

**กดเปิดลิงก์แล้วเห็น offset เลย (เปิดใน browser ได้ทันที ไม่ต้อง download):**

- [FFlags.hpp — C++ Header](https://raw.githubusercontent.com/scaryiguess/roblox-offsets/main/FFlags.hpp)
- [FFlags.json — JSON ทั้งหมด](https://raw.githubusercontent.com/scaryiguess/roblox-offsets/main/FFlags.json)
- [FFlags.json ผ่าน GitHub Pages (cache สั้นกว่า)](https://scaryiguess.github.io/roblox-offsets/FFlags.json)
- [meta.json — เวอร์ชัน / สถานะ verify](https://scaryiguess.github.io/roblox-offsets/meta.json)


- **C++ Header:** `https://raw.githubusercontent.com/scaryiguess/roblox-offsets/main/FFlags.hpp`
- **JSON (เต็ม):** `https://raw.githubusercontent.com/scaryiguess/roblox-offsets/main/FFlags.json`
- **เช็กเวอร์ชัน build:** `https://raw.githubusercontent.com/scaryiguess/roblox-offsets/main/version`
- **Metadata / สถานะ verify:** `https://raw.githubusercontent.com/scaryiguess/roblox-offsets/main/meta.json`

สำรองผ่าน GitHub Pages (ถ้าเปิดใช้งานไว้): `https://scaryiguess.github.io/roblox-offsets/FFlags.json`

> **ทริคสำคัญสำหรับลิงก์ในแอปของคุณ:** ก่อนใช้ offset ให้ดึง `meta.json` (หรือ `version`) เทียบ `robloxVersion` กับเวอร์ชันที่ Roblox กำลังจะเปิด (`https://clientsettingscdn.roblox.com/v2/client-version/WindowsPlayer`) เสมอ ถ้าไม่ตรงแปลว่า Roblox เพิ่งอัปเดตและ pipeline กำลังจะ dump รอบใหม่ (ปกติเสร็จภายใน ~5–10 นาทีหลัง build ขึ้น) การใส่ query ต่อท้ายเช่น `?t=<timestamp>` ช่วยหลีกเลี่ยง cache ฝั่ง client/CDN ได้

## ตัวอย่างการใช้งาน C++

`FFlags.hpp` เก็บ **RVA** (offset จาก base ของ `RobloxPlayerBeta.exe`) ของตัวแปรเก็บค่า flag โดยตรง จึงไม่ต้องวน list เอง:

```cpp
#include "FFlags.hpp"

// address ของ flag ใน memory = ModuleBase + RVA
uintptr_t cameraMaxZoomAddr = RobloxBase + FFlags::CameraMaxZoomDistance;
uintptr_t valueGetSetOff = FFlagOffsets::ValueGetSet; // layout offset จาก node ไป descriptor
uintptr_t flagToValueOff = FFlagOffsets::FlagToValue; // offset จาก descriptor ไป value pointer
```

สำหรับ flag ที่เป็นชนิด `DFFlag`/`FFlag` ค่าอยู่ที่ byte เดียว ส่วน `DFInt`/`FInt` อ่าน `int32_t` ได้เลยที่ `ModuleBase + RVA` (ดูชนิดได้จาก `Types` ใน `FFlags.json`)

## รันเองในเครื่อง (ทางเลือก สำหรับทดสอบ)

ใช้ Python 3.10+ (stdlib ล้วน ไม่ต้องลงแพ็กเกจอะไรเพิ่ม):

```bash
# แบบ default (static) ไม่เปิดเกม Roblox เลย ปลอดภัย ใช้เวลา ~7 วินาที
python dumper.py --out . --force

# ระบุ exe เอง (ไม่ต้องโหลด zip)
python dumper.py --exe "C:/path/to/RobloxPlayerBeta.exe" --out out-test --force

# โหมดอ่าน memory จาก process จริงแบบ read-only (เปรียบเทียบ/ใช้งานทั่วไป)
python dumper.py --method runtime --out out-rt --force
```

## ไฟล์ในระบบ

- `dumper.py` — ตัวดัมป์หลักทั้งหมด (Python stdlib 100%)
- `.github/workflows/dump.yml` — cron ทุก 15 นาที + ปุ่ม Run workflow (เลือก force ได้) + commit/push + keepalive
- `FFlags.json`, `FFlags.hpp`, `meta.json`, `version` — ไฟล์ผลลัพธ์ที่ถูก push อัตโนมัติ

## ตัวเสริม: Cloudflare Watchdog (ทำให้อัปเดตไว ~5–10 นาที ไม่ต้องรอ cron ของ GitHub)

เพราะ GitHub Actions `schedule` มักถูก GitHub ข้ามรอบจนห่างกันหลายชั่วโมง จึงเพิ่ม Cloudflare Worker ชื่อ `roblox-fflag-watchdog` มาคอยเป็นนาฬิกาปลุกแทน:

- Cloudflare สั่งรัน cron `*/5 * * * *` (ทุก 5 นาที แม่นกว่า GitHub มาก ฟรี 100% รันบน Cloudflare ไม่เกี่ยวกับเครื่องคอมของคุณ)
- ทุกรอบจะเช็ก build ล่าสุดจาก CDN Roblox เทียบกับไฟล์ `version` ใน branch `main`
- ถ้าตรงกัน จบทันที (ไม่สั่งงานอะไรเลย) ถ้าไม่ตรง (Roblox เพิ่งอัปเดต) และยังไม่มี workflow กำลังรันอยู่ มันจะสั่ง `workflow_dispatch` (แบบไม่ force) ให้ GitHub Actions โหลด+dump+push ขึ้นลิงก์เดิมของเราทันที (ใช้เวลา ~18 วินาที)
- ลิงก์ offset ทั้งหมดยังเป็นลิงก์เดิม `raw.githubusercontent.com` และ `scaryiguess.github.io` (ตัว Cloudflare ไม่ได้เก็บไฟล์ ทำหน้าที่แค่ปลุกให้ตรงเวลา จึงไม่มีต้นทุนและไม่มีปัญหาเรื่อง bandwidth)
- เช็กสถานะสดได้ที่ `https://roblox-fflag-watchdog.miexniz-sq.workers.dev/` หรือสั่งเช็กทันทีที่ `/check`
- ไฟล์ต้นฉบับอยู่ในโฟลเดอร์ `cloudflare-worker/` (deploy ด้วย `wrangler deploy`) และเก็บ `GH_TOKEN` ไว้ใน Cloudflare Secret (token ของ GitHub ที่มีสิทธิ์ `workflow`) หากวันใด token ถูกเพิกถอนให้รัน `gh auth token | wrangler secret put GH_TOKEN` ในโฟลเดอร์นั้นอีกครั้ง
