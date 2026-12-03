# FreshCheck AI — Deep Learning-Based Fruit Freshness Classification

**FreshCheck AI** is a modular full-stack deep learning application for automated fruit freshness inspection across **6 classes** covering **Apples, Bananas, and Oranges**:

- `freshapples` / `rottenapples`
- `freshbanana` / `rottenbanana`
- `freshoranges` / `rottenoranges`

---

## 1. Project Folder Structure

```text
ML LAB/
├── backend/
│   ├── __init__.py
│   ├── config.py                    # Project-relative paths & image tensor settings (224x224x3)
│   ├── main.py                      # Starlette ASGI app + CORS + API routes
│   ├── schemas.py                   # Structured API payloads
│   ├── routes/
│   │   ├── __init__.py
│   │   └── api.py                   # /api/health, /api/model/status, /api/model/reload, /api/predict
│   └── services/
│       ├── __init__.py
│       ├── image_preprocessing.py   # Validates uploads, converts to RGB, resizes 224x224, scales [0,1]
│       └── ml_service.py            # PlaceholderMLService (honest) & TensorFlowCNNService
├── frontend/                        # React + Vite + Tailwind CSS + Framer Motion UI
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js               # Proxies /api/* to http://127.0.0.1:8000
│   ├── public/images/
│   └── src/
├── dataset/
│   ├── train/                       # 10,901 PNGs across the 6 classes (split 80/20 during training)
│   └── test/                        # 2,698 PNGs held out for independent final evaluation
├── models/
│   ├── README.md                    # Drop cnn_model.keras & class_names.json here after training
│   ├── cnn_model.keras              # (Created after training)
│   └── class_names.json             # (Created after training)
├── reports/                         # (Created after training: curves, confusion matrix, JSON metrics)
├── requirements/
│   ├── backend.txt
│   └── training.txt
├── training/
│   ├── __init__.py
│   ├── train_cnn.py                 # Local TensorFlow/Keras training & evaluation script
│   ├── FreshCheck_Colab.ipynb       # Google Colab notebook (recommended if Windows blocks TF DLLs)
│   └── README.md
├── tests/
│   └── test_project.py              # Automated backend, dataset, and notebook verification tests
└── requirements.txt
```

---

## 2. How to Install Dependencies (Windows)

### Backend & Training Python Dependencies
From inside `ML LAB/`:
```powershell
pip install -r requirements/backend.txt
```
*(To install training & plotting tools too: `pip install -r requirements.txt`)*

### Frontend Node Dependencies
```powershell
cd frontend
npm install
cd ..
```

---

## 3. How to Run the Backend and Frontend

Open **two PowerShell terminals** in `ML LAB/`:

**Terminal 1 — Start the Backend (Port 8000):**
```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — Start the Frontend (Port 5173):**
```powershell
cd frontend
npm run dev
```

Then open **http://127.0.0.1:5173/** in your browser.

---

## 4. Training the CNN Model

### Important Note for Windows Users
If Windows Application Control blocks TensorFlow DLLs on your computer (`ImportError: DLL load failed while importing _op_def_library_pybind`), **do not try to disable Windows security**—use **Google Colab** (Option B below). Your backend and frontend run completely normally without TensorFlow until you drop in the trained `.keras` file.

### Option A — Train Locally (If TensorFlow Runs on Your Machine)
```powershell
python -m training.train_cnn --epochs 25 --batch-size 32
```
This automatically writes:
- `models/cnn_model.keras`
- `models/class_names.json`
- `reports/training_curves.png`
- `reports/confusion_matrix.png`
- `reports/evaluation_metrics.json`

### Option B — Train in Google Colab (Recommended)
1. In Windows Explorer, right-click `ML LAB\dataset` → **Send to → Compressed (zipped) folder** (creating `dataset.zip` containing `train/` and `test/`).
   *(Alternatively, upload `dataset.zip` to Google Drive for faster upload/reuse.)*
2. Open [https://colab.research.google.com/](https://colab.research.google.com/).
3. Click **File → Upload notebook** and upload `training/FreshCheck_Colab.ipynb`.
4. Click **Runtime → Change runtime type → T4 GPU**.
5. Run all cells from Step 1 to Step 13.
6. In **Step 13**, download:
   - `cnn_model.keras`
   - `class_names.json`
   - (Optional) `training_curves.png`, `confusion_matrix.png`, `evaluation_metrics.json`

---

## 5. Connecting & Reloading the Trained Model

1. Place the two downloaded model files into `ML LAB\models\`:
   - `ML LAB\models\cnn_model.keras`
   - `ML LAB\models\class_names.json`
2. If the backend server is already running, click **Re-check Model** in the AI Fruit Scanner section on the website (which calls `POST /api/model/reload`), or restart the backend terminal.
3. The badge in the navbar and scanner changes from **Model Not Trained** (amber) to **CNN Ready** (neon lime).

---

## 6. Testing the AI Fruit Scanner

1. Scroll to **AI Fruit Scanner** at `http://127.0.0.1:5173/#scanner`.
2. Drag and drop an Apple, Banana, or Orange photo (or click one of the quick sample buttons).
3. Click **Analyze Freshness**.
4. - **Before training:** Backend returns HTTP `503` (`model_not_ready`) and the UI clearly displays *"Model Not Trained / Not Connected"* along with verified `224×224×3` tensor preprocessing telemetry—never fake predictions.
   - **After placing `models/cnn_model.keras` & `models/class_names.json`:** Backend loads `TensorFlowCNNService` and returns the predicted class, freshness state, confidence percentage, and 6-class probability bars.
