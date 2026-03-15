# 📦 CoreInventory

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Node.js](https://img.shields.io/badge/Node.js-18.x-green.svg)
![React](https://img.shields.io/badge/React-18-blue.svg)
![SQLite](https://img.shields.io/badge/SQLite-3-lightgrey.svg)

A full-stack Inventory Management System built with **React + Vite** (frontend) and **Node.js + Express + SQLite** (backend). Features real-time stock tracking, barcode/SKU management, order validation flows, and TOTP Two-Factor Authentication (2FA).

## ✨ Features
- **Authentication**: JWT login, OTP password reset, and optional **TOTP 2FA** (Google Authenticator / Authy).
- **Dashboard**: Real-time KPI cards, stock trend charts, low-stock alerts, and recent operations.
- **Products & Stock**: Complete CRUD for products, categories, warehouses, and individual locations. Real-time stock status per location.
- **Operations Flow**: Draft → Waiting → Ready → Done / Canceled workflows for all operations.
  - **Receipts**: Incoming goods with automatic stock increments.
  - **Deliveries**: Outgoing orders with stock deductions.
  - **Transfers**: Moving goods between physical warehouses/locations.
- **Stock Adjustments**: Correct discrepancies from physical counts with descriptive reasons.
- **Move History / Ledger**: Immutable, append-only audit log for every single stock movement. Includes CSV exports.
- **Warehouse Management**: Add and manage multi-location warehouse setups smoothly.

---

## 🚀 Quick Setup Guide

### Prerequisites
1. **[Node.js](https://nodejs.org/)** (v18 or higher is required).
   - *Windows Users:* Make sure to check the box that says **"Automatically install the necessary tools"** during the Node.js installation. This installs Python and Visual Studio Build Tools, which are often required for SQLite (`better-sqlite3`) to compile correctly.
2. **Git**

### 1. Clone the repository
```bash
git clone https://github.com/your-username/coreinventory.git
cd coreinventory
```

### 2. Environment Variables
Create a `.env` file in the root `coreinventory/` folder, and populate it:
```env
# backend
PORT=5000
JWT_SECRET=super_secret_jwt_key_change_me
DB_PATH=./db/inventory.sqlite
CLIENT_URL=http://localhost:5173

# frontend
VITE_API_URL=http://localhost:5000/api
```

### 3. Backend Setup & SQLite Troubleshooting
The backend uses `better-sqlite3`, which requires native compilation on some systems.

```bash
cd backend

# Clear any broken installations (optional but recommended if you faced issues)
# Windows: rmdir /s /q node_modules
# Mac/Linux: rm -rf node_modules
npm cache clean --force

# Install dependencies
npm install

# Seed the database (Creates the SQLite DB and populates demo data)
npm run seed     

# Start the API server
npm run dev      
```
> **Troubleshooting `better-sqlite3` errors on Windows:**
> If `npm install` fails with `node-gyp` or python errors, run this command as an Administrator to install the build tools natively:
> `npm install --global windows-build-tools`
> Then delete your `node_modules` folder and try `npm install` again.

### 4. Frontend Setup
Open a new terminal session, navigate to the frontend folder, and start the Vite development server:
```bash
cd frontend
npm install
npm run dev      # Starts the React app on http://localhost:5173
```

---

## 🔑 Demo Login

The `npm run seed` script creates the following accounts:

| Email | Password | Role |
|-------|----------|------|
| admin@coreinventory.com | admin123 | Inventory Manager |
| staff@coreinventory.com | staff123 | Warehouse Staff |

> **Note on 2FA:** You can enable Two-Factor Authentication for any user by logging in, navigating to **My Profile** via the sidebar, and clicking **Set up 2FA**. Scan the resulting QR code with an Authenticator app.

---

## 🗂️ Project Architecture

```
coreinventory/
├── .env                          # Shared config
├── backend/
│   ├── server.js                 # Express app / entry point
│   ├── db/
│   │   ├── database.js           # SQLite WAL-mode connection
│   │   ├── schema.sql            # Table definitions
│   │   └── seed.js               # Demo populator
│   ├── middleware/               # Auth boundaries / Global Error Handler
│   ├── routes/                   # API definitions
│   ├── controllers/              # Business logic (products, ops, 2fa, etc.)
│   └── utils/                    # JWT, Ledger, Stock helpers
└── frontend/
    ├── index.html                # Vite entry point
    ├── tailwind.config.js        # Tailwind CSS config
    └── src/
        ├── api/                  # Axios interceptors (auto-attaches JWT)
        ├── components/layout/    # App shell, responsive Sidebar, Header
        ├── pages/                # Modular React Pages (Auth, Dashboard, Ops, etc.)
        ├── store/                # Zustand global state (Auth, UI)
        ├── App.jsx               # React Router layout & Lazy Loading
        └── index.css             # Vanilla CSS design system variables
```

## 🛡️ Best Practices Used
* **Decoupled Architecture:** Clean separation of React frontend and Express JSON API.
* **Immutable Audit Trail:** `stock_movements` table is append-only ensuring safe financial-style ledger tracking.
* **ACID Transactions:** Utilizing `better-sqlite3`'s synchronous executions and WAL mode for high concurrency.
* **Modern React:** Zustand for minimal-boilerplate state management, React-Router v6 for lazy-load routing, and Tailwind for utility-first styling.
* **Security:** bcrypt password hashes, HttpOnly JWTs handling, strict standard CORS rules, and TOTP standards.

## 🤝 Contributing
Contributions, issues, and feature requests are welcome!
Feel free to check [issues page](https://github.com/your-username/coreinventory/issues).

## 📝 License
This project is [MIT](./LICENSE) licensed.
