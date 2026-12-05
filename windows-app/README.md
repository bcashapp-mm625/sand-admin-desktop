# SAND Admin — Windows app (Electron)

Source of the released portable Windows build (SAND-Admin-Windows-1.0.0.zip).

Build on any machine with Node:
```
npm i electron@33.2.1 @electron/packager@18.3.6
npx @electron/packager . "SAND Admin" --platform=win32 --arch=x64 --out=dist --overwrite --icon=icon.ico --app-version=1.0.0
zip -r -1 SAND-Admin-Windows.zip "dist/SAND Admin-win32-x64"
```

The app loads https://sand-admin-chi.vercel.app/ in its own window, keeps the login in a persistent
session, and sends outside links to the default browser. Because it loads the live site, admin changes
reach it without a new download; only changes to the shell (menu, window) need a new zip.

It is not code signed, so Windows SmartScreen shows "Windows protected your PC" on first run
(More info -> Run anyway).
