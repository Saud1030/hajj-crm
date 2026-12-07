# نظام إدارة الموظفين والمرشدين - موسم الحج

Next.js + Drizzle + Neon Postgres. عربي RTL.

## التشغيل على جهازك
1. ثبّت Node.js 20 أو أحدث.
2. انسخ `.env.example` إلى `.env.local` واملأه (HAJJ_DATABASE_URL من Neon، وSESSION_SECRET نص عشوائي).
3. `npm install --legacy-peer-deps` ثم `npm run db:push` ثم `npm run db:seed` ثم `npm run dev`.
4. افتح http://localhost:3000 وادخل ببريد وكلمة مرور المدير من SEED_*.

## التشغيل والنشر
1. أنشئ قاعدة Neon وانسخ الرابط واستخدمه باسم `HAJJ_DATABASE_URL` (لا تستخدم `DATABASE_URL`).
2. متغيرات البيئة: `HAJJ_DATABASE_URL`, `SESSION_SECRET` (نص عشوائي 32+ حرف), `BLOB_READ_WRITE_TOKEN` (Vercel Blob لرفع الصور).
3. `npm install --legacy-peer-deps`
4. `npm run db:push` لإنشاء الجداول.
5. `SEED_EMAIL=you@x.com SEED_PASSWORD=... npm run db:seed` لإنشاء الشركة والمدير الأول.
6. `npm test` للاختبارات، ثم انشر على Vercel.

## خريطة قوقل (بقع اليوم)
- فعّل Maps JavaScript API في Google Cloud وأنشئ مفتاحاً مقيّداً بنطاق موقعك (HTTP referrer).
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` المفتاح، و`NEXT_PUBLIC_GOOGLE_MAP_ID` (اختياري، معرّف خريطة من Cloud Console؛ الافتراضي DEMO_MAP_ID للتجربة فقط).
