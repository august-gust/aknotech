# ปีใหม่แล้ววนะ ♡

เว็บของขวัญปีใหม่: โต๊ะทำงานที่มีแฟ้มวางอยู่ห้าใบ ใบสีชมพูซ่อนจดหมายไว้ข้างใน
HTML + CSS + JavaScript ล้วน ไม่มีขั้นตอน build ไม่มีเซิร์ฟเวอร์ ดับเบิลคลิก `index.html` ก็เปิดดูได้

## ขึ้น Cloudflare Pages (Direct Upload)

1. เข้า Cloudflare dashboard ไปที่ **Workers & Pages**
2. เลือก **Create application** > **Get started** > **Drag and drop your files**
3. ตั้งชื่อโปรเจกต์ แล้วลากโฟลเดอร์ `romantic-folder` ทั้งโฟลเดอร์ (หรือไฟล์ zip) ลงไป
4. กด **Deploy site** จะได้ลิงก์ `https://<ชื่อโปรเจกต์>.pages.dev`

ถ้าอยากให้มีรูปพรีวิวตอนส่งลิงก์ใน LINE หรือ Messenger ให้แก้ `og:image` ใน `index.html` เป็นลิงก์เต็ม
เช่น `https://<ชื่อโปรเจกต์>.pages.dev/assets/images/og.jpg` แล้วอัปโหลดใหม่ (รูปเป็นหน้าโต๊ะ ไม่เฉลยข้อความในจดหมาย)

## อยากแก้อะไร แก้ตรงไหน

| อยากแก้ | ไฟล์ |
| --- | --- |
| ข้อความในจดหมาย ชื่อแฟ้ม | `index.html` |
| สี | ตัวแปรใน `:root` บนสุดของ `css/style.css` |
| จังหวะแต่ละฉาก | ฟังก์ชัน `lift` `takeOut` `putBack` `shut` ใน `js/script.js` (ตัวเลขคือมิลลิวินาที) |

## ฟอนต์

- Mali: SIL Open Font License 1.1, © The Mali Project Authors
- Homemade Apple: Apache License 2.0
- `heart.woff2`, ภาพดอกไม้และพื้นผิวทั้งหมด สร้างขึ้นสำหรับเว็บนี้
