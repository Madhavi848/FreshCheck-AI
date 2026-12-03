# FreshCheck AI — Model Training Guide

This directory contains everything needed to train the 6-class Fruit Freshness CNN (`freshapples`, `freshbanana`, `freshoranges`, `rottenapples`, `rottenbanana`, `rottenoranges`).

## Files in This Folder
- [`train_cnn.py`](train_cnn.py) — Standalone Python script for training and evaluating locally on machines where TensorFlow DLLs are permitted.
- [`FreshCheck_Colab.ipynb`](FreshCheck_Colab.ipynb) — Self-contained Google Colab notebook (recommended when Windows Application Control blocks TensorFlow locally).

## Windows Note (Why Google Colab Is Recommended)
On Windows systems with **Application Control / Smart App Control** enabled, importing `tensorflow` locally can fail with:
`ImportError: DLL load failed while importing _op_def_library_pybind: An Application Control policy has blocked this file.`

The backend server (`PlaceholderMLService`) and React frontend do **not** require TensorFlow until a trained model exists, so you can train in Google Colab and download the two artifacts below.

## Dataset Contract
Place your dataset at `dataset/` with exact subfolders:
- `dataset/train/`: `freshapples`, `freshbanana`, `freshoranges`, `rottenapples`, `rottenbanana`, `rottenoranges`
- `dataset/test/`: same 6 folders (kept strictly separate for final test evaluation)

All images are loaded in **3-channel RGB** (`224×224`) and normalized to `[0.0, 1.0]` in the data pipeline (not inside the saved Keras model) so training matches `backend/services/image_preprocessing.py`.

## Option A — Train in Google Colab (Recommended)
1. Compress your `dataset/` folder into `dataset.zip` (containing `train/` and `test/`).
2. Open [Google Colab](https://colab.research.google.com/) and upload `training/FreshCheck_Colab.ipynb`.
3. Select **Runtime → Change runtime type → T4 GPU**.
4. Run the notebook cells top to bottom.
5. Download the generated artifacts:
   - `cnn_model.keras` → place into `ML LAB/models/cnn_model.keras`
   - `class_names.json` → place into `ML LAB/models/class_names.json`
   - (Optional) Save `training_curves.png`, `confusion_matrix.png`, and `evaluation_metrics.json` into `ML LAB/reports/`.

## Option B — Train Locally (If TensorFlow Is Allowed)
```powershell
python -m training.train_cnn --epochs 25 --batch-size 32
```

## Connecting the Trained Model to the Website
Once `models/cnn_model.keras` and `models/class_names.json` exist:
1. Either click **Re-check Model** in the AI Fruit Scanner UI (calls `POST /api/model/reload`), or restart the backend server.
2. Verify `GET /api/model/status` reports `"model_loaded": true` and `"service_name": "TensorFlowCNNService"`.
