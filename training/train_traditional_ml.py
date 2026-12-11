
from pathlib import Path
import json
import cv2
import joblib
import numpy as np

from skimage.feature import hog
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score

ROOT = Path(__file__).resolve().parents[1]
TRAIN_DIR = ROOT / "dataset_small" / "train"
TEST_DIR = ROOT / "dataset_small" / "test"
MODEL_DIR = ROOT / "models"
MODEL_DIR.mkdir(exist_ok=True)

IMAGE_SIZE = (128, 128)
CLASSES = sorted(p.name for p in TRAIN_DIR.iterdir() if p.is_dir())


def extract_features(image_path):
    image = cv2.imread(str(image_path))

    if image is None:
        raise ValueError(f"Could not read image: {image_path}")

    image = cv2.resize(image, IMAGE_SIZE)
    image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

    # HOG texture and shape features
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    hog_features = hog(
        gray,
        orientations=9,
        pixels_per_cell=(8, 8),
        cells_per_block=(2, 2),
        block_norm="L2-Hys"
    )

    # Colour histogram features
    color_features = []
    for channel in range(3):
        hist = cv2.calcHist(
            [image], [channel], None, [32], [0, 256]
        )
        color_features.extend(hist.flatten())

    return np.concatenate([hog_features, color_features])


def load_dataset(folder):
    features, labels = [], []

    for class_name in CLASSES:
        class_dir = folder / class_name

        if not class_dir.exists():
            raise FileNotFoundError(class_dir)

        for image_path in class_dir.iterdir():
            if image_path.suffix.lower() not in {
                ".jpg", ".jpeg", ".png", ".bmp"
            }:
                continue

            try:
                features.append(extract_features(image_path))
                labels.append(class_name)
            except Exception as error:
                print(f"Skipping {image_path.name}: {error}")

    return np.asarray(features), np.asarray(labels)


print("Extracting training features...")
X_train, y_train = load_dataset(TRAIN_DIR)

print("Extracting test features...")
X_test, y_test = load_dataset(TEST_DIR)

print("Training samples:", len(y_train))
print("Testing samples:", len(y_test))
print("Feature count:", X_train.shape[1])

models = {
    "SVM": Pipeline([
        ("scaler", StandardScaler()),
        ("classifier", SVC(kernel="rbf", C=2, gamma="scale"))
    ]),
    "Random Forest": RandomForestClassifier(
        n_estimators=100,
        max_depth=20,
        random_state=42,
        n_jobs=-1
    )
}

results = {}

for name, model in models.items():
    print(f"\nTraining {name}...")
    model.fit(X_train, y_train)

    predictions = model.predict(X_test)
    accuracy = accuracy_score(y_test, predictions)

    print(f"{name} accuracy: {accuracy * 100:.2f}%")
    print(classification_report(
        y_test, predictions, labels=CLASSES, zero_division=0
    ))

    filename = name.lower().replace(" ", "_") + ".joblib"
    joblib.dump(model, MODEL_DIR / filename)

    results[name] = {
        "accuracy": round(float(accuracy), 4),
        "model_file": filename
    }

results_path = MODEL_DIR / "traditional_ml_results.json"
results_path.write_text(json.dumps(results, indent=4))

print("\nTraining completed!")
print("Results saved to:", results_path)
