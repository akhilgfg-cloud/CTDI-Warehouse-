# CTDI Warehouse

Receiving scanner for Android. Point the camera at a shipping label or packing slip: the phone's own text reader
(Google ML Kit, on-device, offline) reads the printed TO / FROM / Ship To / Ship From blocks, tracking or Way Bill,
and piece count, then logs the box with a beep. Barcodes and QR codes are never read.

- Delivery sets with expected totals, a finish check that lists missing piece numbers, and a sign-off screen for the driver
- Log by person with a date filter, search, edit and undo
- People with email addresses, email templates, and pickup emails opened in Outlook
- Daily / weekly / monthly exports by date, courier or person, as Excel (missing boxes in red) or CSV
- All data stays on the phone

## Getting the APK
Every push to `main` builds a signed APK (GitHub Actions) and publishes it under **Releases**.
Open the latest release on the phone, download the `.apk`, and allow installing from that source.

Optional: add repository secrets `SIGNING_KEYSTORE_B64` and `SIGNING_PASSWORD` so every build has the same key
and new versions install over the old one without uninstalling.

## Code
- `app/src/main/java/.../MainActivity.kt` – camera (CameraX), text reader (ML Kit), sounds, files, Outlook
- `app/src/main/assets/www/` – the app screens and logic (`app.js`), label parser (`parser.js`), Excel writer (`xlsx.js`)
