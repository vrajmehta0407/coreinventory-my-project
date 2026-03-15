# 📦 CoreInventory (AI-Powered)

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![Node.js](https://img.shields.io/badge/Node.js-18.x-green.svg)
![Python](https://img.shields.io/badge/Python-3.10+-yellow.svg)
![React](https://img.shields.io/badge/React-18-blue.svg)

A next-generation, full-stack Inventory Management System featuring **AI-Powered Demand Forecasting**, **Enterprise Security** (Google OAuth + Email OTP), and an **AWS Serverless-Ready Architecture**.

## ✨ Key Features
- **AI Intelligence Ecosystem (Python/FastAPI)**:
  - Predictive Demand Forecasting (ARIMA models).
  - Algorithmic Reorder Recommendations based on historical velocity.
  - Anomaly Detection isolating supply-chain disruptions.
  - Interactive Natural Language AI Assistant for querying inventory metrics.
- **Enterprise Authentication (Node.js)**:
  - Passwordless single-click login via **Google OAuth**.
  - Highly secure **Email-based OTP** (One-Time Passwords) powered by Nodemailer and the Resend API.
  - Database-native rate limiting, brute-force lockouts, and HttpOnly JWT Refresh Token rotation.
- **Dynamic Operations Flow**:
  - Real-time management of CRUD objects (Products, Warehouses, Categories).
  - Workflow-driven execution (Draft → Waiting → Ready → Done) for Receipts, Deliveries, and Transfers.
  - Append-only Financial Ledger tracking every unit movement safely.

---

## 🚀 Quick Setup Guide

### 1. Requirements
- **Node.js**: (v18+) for the backend API and React Vite Server.
- **Python**: (v3.10+) for the AI Inference Engine.

### 2. Environment Variables (.env)
You must configure the `.env` at the root of the project:
```env
# Node Backend & JWT
PORT=5000
JWT_SECRET=super_secret_jwt_key
JWT_REFRESH_SECRET=super_secret_refresh_key
DB_PATH=./db/inventory.sqlite
CLIENT_URL=http://localhost:5173

# Email OTP Integration (Nodemailer / Resend)
GMAIL_USER=your_email@gmail.com
GMAIL_APP_PASSWORD=your_app_password
FROM_EMAIL="CoreInventory App <your_email@gmail.com>"

# AI Python Integration
AI_SERVICE_URL=http://127.0.0.1:8000
AI_INTERNAL_KEY=coreinventory-ai-secret-key
```

And in `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_cloud_client_id.apps.googleusercontent.com
```

### 3. Initialize the AI Service (Python)
```bash
cd ai-service
python -m venv venv
# Activate the venv (Windows: venv\Scripts\activate, Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 4. Initialize the Express Backend & Database (Node.js)
```bash
cd backend
npm install
node db/apply_auth_schema.js # Applies the latest security schemas to SQLite
npm run dev                  # Starts the API on port 5000
```

### 5. Initialize the Frontend Dashboard (React)
```bash
cd frontend
npm install
npm run dev                  # Starts Vite on port 5173
```

---

## ☁️ AWS Serverless Deployment

This project has been architected to deploy to **AWS Lambda**.

Because Lambda environments are ephemeral (read-only file systems), the backend includes automatic initialization logic in `db/database.js` that catches cold starts and seamlessly migrates the `inventory.sqlite` database bundle into Lambda's readable/writable `/tmp` directory.

To deploy the backend to AWS API Gateway:
```bash
cd backend
npm install -g serverless
npm install -D serverless-http serverless@3
# Ensure you have AWS IAM credentials configured
serverless deploy
```

---

## 🗂️ Project Architecture

```
coreinventory/
├── ai-service/                   # Python FastAPI Predictive Engine
│   ├── main.py                   # API Entry
│   └── models/                   # ARIMA Forecasting & Analysis logic
├── backend/                      # Node.js / Express Logic
│   ├── server.js                 # Express app / serverless-http wrapper
│   ├── serverless.yml            # AWS CloudFormation deployment schema
│   ├── controllers/              # Business logic (auth, receipts, deliveries)
│   └── db/                       # SQLite WAL-mode databases
└── frontend/                     # React User Interface
    ├── src/
    │   ├── api/                  # Axios queue interceptors for token refresh
    │   ├── store/                # Zustand global state (Auth, UI)
    │   └── pages/                # Modular React Pages (AI Insights, Auth)
```

## 📝 License
This project is open-source and [MIT](./LICENSE) licensed.
