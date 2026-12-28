# Own Roblox FFlag Dumper (Self-Hosted, Auto-Realtime)

ดัมป์ FastFlag offsets ของตัวเอง 100% ไม่ต้องพึ่งเว็บ mirror หรือ repo ของคนอื่น
รันบน **GitHub Actions (`windows-latest`)** อัตโนมัติทุก **5 นาที** เมื่อไหร่ที่ Roblox ปล่อย build ใหม่ มันจะ:

1. เช็ก build ล่าสุดจาก `clientsettingscdn.roblox.com/v2/client-version/WindowsPlayer`
2. โหลด `RobloxApp.zip` จาก CDN ของ Roblox เอง (`setup.rbxcdn.com`)
3. เปิด client แบบซ่อนหน้าต่าง (`-app`) แล้วอ่าน memory แบบ **read-only เท่านั้น** (ไม่เขียน ไม่ inject)
4. หาตำแหน่ง `ToFlag` / `ToValue` ด้วย multi-probe consensus และวน list ดึง flag ทั้งหมด
5. **ตรวจสอบค่าใน memory เทียบกับค่าที่ Roblox เผยแพร่บน CDN ก่อน** — ถ้าจำนวน flag ไม่พอหรือค่าไม่ตรง จะไม่ publish ลงลิงก์เด็ดขาด
6. Commit & push ไฟล์ใหม่ลง repo ของเราทันที (พร้อมตัว keepalive กัน GitHub ปิด schedule เมื่อ repo ไม่มีคนใช้)

## วิธีเอาขึ้น GitHub (ครั้งเดียว แล้วไม่ต้องแตะอีก)

1. สร้าง repo ใหม่บน GitHub (แนะนำ Public เพื่อให้ GitHub Actions ใช้ฟรีไม่จำกัดนาที และ raw link เข้าถึงได้ง่าย) — เช่นชื่อ `roblox-offsets`
2. อัปโหลดไฟล์ในโฟลเดอร์นี้ทั้งหมดขึ้นไป (รวมถึง `.github/workflows/dump.yml`) หรือ `git push` ขึ้น repo นั้น
3. ไปที่แท็บ **Actions** ใน repo -> กดยอมรับเปิดใช้งาน workflows ถ้ามีปุ่มแจ้งเตือน
4. ไปที่ workflow **"Update Roblox FFlag Offsets"** -> กด **Run workflow** ครั้งแรกเพื่อให้มีไฟล์ทันที (ไม่ต้องรอ cron 5 นาทีแรก)
5. รอราว 2–5 นาที ครั้งแรกมันจะโหลด Roblox + dump + push ไฟล์ขึ้น branch `main` (หรือ branch หลักของ repo)
6. *(แนะนำ)* ไปที่ **Settings -> Pages -> Build and deployment -> Deploy from a branch** เลือก branch `main` และโฟลเดอร์ `/ (root)` แล้ว Save — จะได้ URL แบบไม่ติด cache ของ raw.githubusercontent

## ลิงก์ใช้งานจริงของ repo นี้ (พร้อมใช้ได้ทันที)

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
# ใช้ Roblox ที่ติดตั้งอยู่ในเครื่องถ้าตรงเวอร์ชันล่าสุด ไม่อยู่ก็โหลดจาก CDN ให้เอง
python dumper.py --out . --force

# ระบุ exe เอง
python dumper.py --exe "C:\path\to\RobloxPlayerBeta.exe" --out out-test --force
```

## ไฟล์ในระบบ

- `dumper.py` — ตัวดัมป์หลักทั้งหมด (Python stdlib 100%)
- `.github/workflows/dump.yml` — cron ทุก 5 นาที + ปุ่ม Run workflow (เลือก force ได้) + commit/push + keepalive
- `FFlags.json`, `FFlags.hpp`, `meta.json`, `version` — ไฟล์ผลลัพธ์ที่ถูก push อัตโนมัติ
