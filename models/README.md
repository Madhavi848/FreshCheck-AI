# Model Artifacts Folder

Place your trained TensorFlow/Keras model files here after training (via Google Colab or `training/train_cnn.py`):

1. `cnn_model.keras` — Saved Keras model expecting input shape `(None, 224, 224, 3)` in `[0.0, 1.0]` RGB and outputting 6 class probabilities.
2. `class_names.json` — Exact JSON list of the 6 class names matching the model's output index order:
   ```json
   [
     "freshapples",
     "freshbanana",
     "freshoranges",
     "rottenapples",
     "rottenbanana",
     "rottenoranges"
   ]
   ```

Until both files exist here, the backend runs `PlaceholderMLService` and never generates fake predictions.
