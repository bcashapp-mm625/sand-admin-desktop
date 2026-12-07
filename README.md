# SAND Admin Desktop (Windows)

تطبيق ويندوز للوحة تحكم سند. الواجهة مدمجة جوه التطبيق (مش لينك)، بيتكلم مباشرة مع الـAPI،
وفيه إشعارات ويندوز حقيقية من الأحداث اللي جاية من السيرفر، وتحديث من داخل التطبيق.

- `windows-app/` — Electron app (main.js, preload.js, assets = لوحة التحكم نفسها)
- مثبّت NSIS بيتبني على GitHub Actions (رنر windows-latest مجاني): `.github/workflows/build-win.yml`
- التطبيق بيفضل شغال في الـtray عشان الإشعارات توصل، وبيتشغّل مع ويندوز تلقائيًا.

## Build locally (Windows)
```
cd windows-app
npm ci
npx electron-builder --win nsis --x64
```
