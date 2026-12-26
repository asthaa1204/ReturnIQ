# ReturnIQ Execution & Setup Guide

## Prerequisites
- **Python**: Version 3.10+ (tested on Python 3.13)
- **Node.js**: Version 18+ (tested on Node v24)
- **Git** / PowerShell / Command Prompt

---

## 1. Backend Setup

1. Open a terminal in the project root:
   ```bash
   cd c:\Users\91735\Desktop\returniq
   ```

2. (Optional) Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   .\venv\Scripts\activate   # On Windows
   # source venv/bin/activate # On Linux/macOS
   ```

3. Install required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

4. Start the FastAPI backend server:
   ```bash
   uvicorn backend.main:app --reload --port 8000
   ```
   The backend API will be live at: `http://127.0.0.1:8000`
   Interactive OpenAPI docs at: `http://127.0.0.1:8000/docs`

---

## 2. Frontend Setup

1. Open a second terminal window in the `frontend/` directory:
   ```bash
   cd c:\Users\91735\Desktop\returniq\frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
   The dashboard UI will be live at: `http://localhost:3000` (or `http://localhost:5173`)

---

## 3. Dataset Upload & Quick Start

1. Open the dashboard in your web browser.
2. Navigate to **Dataset Management** in the left sidebar:
   - **Option A (Instant Test Demo)**: Click **"Sample IEEE-CIS Fraud"** and **"Sample UCI Online Retail II"** to immediately generate and preprocess 9,000 realistic records matching Kaggle and UCI specifications.
   - **Option B (Custom Upload)**: Drag and drop your `.csv` or `.xlsx` files downloaded from Kaggle / UCI.
3. Click **Overview** to view all **7 interactive analytical graphs** populated from actual data.
4. Explore **Fraud Detection** to train Logistic Regression, Random Forest, or Isolation Forest models and test live transactions.
5. Explore **Return Analysis**, **Pattern Mining**, and **Customer Analysis** for detailed data mining outputs.
