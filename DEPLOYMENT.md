# إعداد النشر للإنتاج

## Cloudflare Pages (واجهة الويب)

- Production branch: `main`
- Root directory: `client`
- Build command: `npm run build`
- Build output directory: `dist`
- Build environment variable في Production وPreview:
  - `VITE_API_URL=https://<render-service>.onrender.com`
- Node.js مثبت على `22.23.5` بملف `.node-version`.

البناء الإنتاجي يتوقف برسالة واضحة إذا كان `VITE_API_URL` ناقصًا أو لا يستخدم HTTPS، لتجنب نشر واجهة تشير إلى `localhost`.

## Render (API)

- Repository branch: `main`، مع Auto Deploy مفعّل
- Root directory: `server`
- Runtime: Node.js `22.23.5`
- Build command: `npm ci`
- Start command: `npm start`
- Health check path: `/health`
- أضف القيم التالية من Environment في Render:
  - `NODE_ENV=production`
  - `MONGO_URI` — رابط MongoDB Atlas
  - `JWT_SECRET` — قيمة سرية قوية
  - `FRONTEND_URL=https://velora-24z.pages.dev` — أضف أي نطاق مخصص آخر مفصولًا بفاصلة
  - `RESET_PASSWORD_URL=https://velora-24z.pages.dev` — أصل واحد للموقع
  - اختياري حسب المزايا المستخدمة: `GEMINI_API_KEY`, `PAYMOB_INTEGRATION_ID`, `PAYMOB_SECRET_KEY`, `VAPID_PUBLIC_KEY`

لا تضع الأسرار في GitHub أو في هذا الملف.

## البريد

Render Free يحجب SMTP على المنافذ `25`, `465`, و`587`. على هذه الخطة استخدم إرسال البريد عبر API:

- `EMAIL_PROVIDER=resend`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL` — عنوان مرسل تم التحقق منه في Resend

على خطة تسمح باتصالات SMTP، استخدم `EMAIL_PROVIDER=smtp`, `USER_EMAIL`, و`USER_APP`. لا تضبط `SMTP_TLS_REJECT_UNAUTHORIZED=false` في الإنتاج.

## قاعدة البيانات والملفات المرفوعة

- اسمح باتصالات خدمة Render إلى MongoDB Atlas من Network Access، وإلا سيتوقف السيرفر قبل بدء استقبال الطلبات.
- نظام ملفات Render مؤقت افتراضيًا. لحفظ الصور والمرفقات بعد إعادة التشغيل، أضف Persistent Disk إلى Render عند `/var/data`، ثم عيّن `UPLOADS_DIR=/var/data/uploads`. الأقراص الدائمة غير متاحة لخدمات Render Free. على Free استخدم تخزين ملفات خارجيًا مثل Cloudflare R2.

## التحقق بعد النشر

أي push إلى `main` يشغّل Cloudflare Pages وRender إذا كانا مربوطين بهذا المستودع والفرع. راجع سجلي النشر، ثم افتح `https://<render-service>.onrender.com/health`؛ يجب أن يرجع `{"status":"ok"}`.
