# ITADMS — Integrated Travel & Accommodation Database Management System

A cross-platform **3NF Relational Travel & Accommodation Database Management System** covering all **36 States & Union Territories of India**, with a real-time trip cost estimator, multi-modal routes (Flight, Train, Bus, Ferry), hotel directory, customer profile switcher, cancellation refund engine, and interactive **SQL Studio & 16-Table Visual Explorer**.

Works seamlessly **with MySQL 8.0** OR **100% offline** using the built-in In-Memory 3NF SQL Engine.

---

## Project Structure (Platform Folders)

| Folder | Platform | Description |
| :--- | :--- | :--- |
| [`windows/`](./windows) | **Windows 10/11** | One-click `.bat` / `.ps1` launchers + Electron `.exe` desktop packaging |
| [`mac/`](./mac) | **macOS (M1–M4 & Intel)** | Double-clickable `.command` / `.sh` launchers + Universal `.dmg` desktop packaging |
| [`android/`](./android) | **Android 7.0+ (SDK 35)** | Android Studio Gradle project with bundled offline `WebView` assets & sync scripts |
| [`frontend/`](./frontend) | **Shared Web Source** | Optimized Vite frontend (`index.html`, PWA `manifest.json`, local assets) |
| [`backend/`](./backend) | **Node.js + MySQL 8.0** | Express API server & SQL schema/dataset scripts (`.env.example` included) |

---

## Quick Start by Platform

- **Windows:** Run `windows\start-windows.bat`
- **macOS:** Run `chmod +x mac/start-mac.command mac/start-mac.sh && ./mac/start-mac.sh`
- **Android:** Open `android/` in Android Studio and click **Run** or **Build APK(s)**

---

## Database Setup (Optional — App Also Runs Offline)
1. Copy `backend/.env.example` to `backend/.env` and update your MySQL credentials.
2. Import the SQL schema from `backend/ITADMS_all_in_one_1.sql` into MySQL 8.0.
3. Start the backend with `cd backend && npm install && npm start`.
