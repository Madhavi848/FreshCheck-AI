"""FreshCheck AI — TensorFlow/Keras CNN Training & Evaluation Pipeline.

Trains a 6-class fruit freshness CNN on:
    dataset/train/  (split 80% training, 20% validation with fixed seed)
    dataset/test/   (kept completely separate for final evaluation)

Exact expected class folders:
    - freshapples
    - freshbanana
    - freshoranges
    - rottenapples
    - rottenbanana
    - rottenoranges

Compatibility contract with backend/services/image_preprocessing.py:
    - Input tensor shape: (224, 224, 3), dtype float32, RGB, normalized to [0.0, 1.0].
    - Do NOT embed a Rescaling(1./255) layer inside the saved Keras model because
      the backend already divides pixel values by 255.0 before calling model.predict().
    - Artifacts saved:
        models/cnn_model.keras
        models/class_names.json
        reports/training_curves.png
        reports/confusion_matrix.png
        reports/evaluation_metrics.json
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import random
import sys
from typing import Any

import numpy as np
from PIL import Image, UnidentifiedImageError

# Exact alphabetical class names matching dataset/train/* and dataset/test/*
EXPECTED_CLASSES: list[str] = [
    "freshapples",
    "freshbanana",
    "freshoranges",
    "rottenapples",
    "rottenbanana",
    "rottenoranges",
]

IMAGE_HEIGHT = 224
IMAGE_WIDTH = 224
IMAGE_CHANNELS = 3
DEFAULT_SEED = 42
DEFAULT_BATCH_SIZE = 32
DEFAULT_EPOCHS = 25
DEFAULT_VAL_SPLIT = 0.2
SUPPORTED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".bmp", ".webp"}


def verify_dataset_structure(
    dataset_dir: Path,
    expected_classes: list[str] = EXPECTED_CLASSES,
    validate_images: bool = True,
) -> dict[str, dict[str, int]]:
    """Verify train/ and test/ folders, exact class folders, and image readability."""
    if not dataset_dir.exists():
        raise FileNotFoundError(
            f"Dataset directory not found at '{dataset_dir}'. "
            "Place your dataset with train/ and test/ subfolders there."
        )

    counts: dict[str, dict[str, int]] = {}
    invalid_files: list[str] = []

    for split in ("train", "test"):
        split_dir = dataset_dir / split
        if not split_dir.is_dir():
            raise FileNotFoundError(
                f"Expected split directory '{split_dir}' does not exist."
            )

        actual_dirs = sorted(p.name for p in split_dir.iterdir() if p.is_dir())
        missing_classes = [cls for cls in expected_classes if cls not in actual_dirs]
        extra_classes = [cls for cls in actual_dirs if cls not in expected_classes]

        if missing_classes:
            raise ValueError(
                f"Missing class folders in '{split_dir}': {missing_classes}. "
                f"Found: {actual_dirs}"
            )
        if extra_classes:
            raise ValueError(
                f"Unexpected extra class folders in '{split_dir}': {extra_classes}. "
                f"Expected exactly: {expected_classes}"
            )

        split_counts: dict[str, int] = {}
        for cls_name in expected_classes:
            cls_dir = split_dir / cls_name
            files = [
                f
                for f in cls_dir.iterdir()
                if f.is_file() and f.suffix.lower() in SUPPORTED_IMAGE_EXTENSIONS
            ]
            if not files:
                raise ValueError(f"No valid image files found in '{cls_dir}'.")

            if validate_images:
                for img_path in files:
                    try:
                        with Image.open(img_path) as img:
                            img.verify()
                    except (UnidentifiedImageError, OSError) as exc:
                        invalid_files.append(f"{img_path} ({exc})")

            split_counts[cls_name] = len(files)

        counts[split] = split_counts

    if invalid_files:
        preview = "\n  ".join(invalid_files[:10])
        raise ValueError(
            f"Found {len(invalid_files)} unreadable/corrupt images:\n  {preview}"
        )

    return counts


def compute_balanced_class_weights(train_counts: dict[str, int], class_names: list[str]) -> dict[int, float]:
    """Compute balanced inverse-frequency class weights indexed by class integer ID."""
    total_samples = sum(train_counts[name] for name in class_names)
    num_classes = len(class_names)
    return {
        idx: round(total_samples / (num_classes * train_counts[name]), 6)
        for idx, name in enumerate(class_names)
    }


def build_cnn_model(
    num_classes: int = len(EXPECTED_CLASSES),
    input_shape: tuple[int, int, int] = (IMAGE_HEIGHT, IMAGE_WIDTH, IMAGE_CHANNELS),
    learning_rate: float = 1e-3,
):
    """Build a modular TensorFlow/Keras CNN expecting RGB inputs normalized to [0.0, 1.0]."""
    import tensorflow as tf
    from tensorflow.keras import layers, models

    inputs = layers.Input(shape=input_shape, name="rgb_normalized_input")

    # Block 1
    x = layers.Conv2D(32, (3, 3), padding="same", use_bias=False)(inputs)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.Conv2D(32, (3, 3), padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.MaxPooling2D((2, 2))(x)

    # Block 2
    x = layers.Conv2D(64, (3, 3), padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.Conv2D(64, (3, 3), padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.MaxPooling2D((2, 2))(x)
    x = layers.Dropout(0.15)(x)

    # Block 3
    x = layers.Conv2D(128, (3, 3), padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.Conv2D(128, (3, 3), padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.MaxPooling2D((2, 2))(x)
    x = layers.Dropout(0.2)(x)

    # Block 4
    x = layers.Conv2D(256, (3, 3), padding="same", use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.MaxPooling2D((2, 2))(x)
    x = layers.Dropout(0.25)(x)

    # Classification Head
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.Dense(256, use_bias=False)(x)
    x = layers.BatchNormalization()(x)
    x = layers.Activation("relu")(x)
    x = layers.Dropout(0.4)(x)
    outputs = layers.Dense(num_classes, activation="softmax", name="freshness_probabilities")(x)

    model = models.Model(inputs=inputs, outputs=outputs, name="FreshCheck_CNN")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
        loss=tf.keras.losses.SparseCategoricalCrossentropy(),
        metrics=["accuracy"],
    )
    return model


def save_training_curves(history_dict: dict[str, list[float]], output_path: Path) -> None:
    """Plot and save training vs. validation accuracy and loss curves."""
    import matplotlib.pyplot as plt

    epochs = range(1, len(history_dict["accuracy"]) + 1)
    fig, axes = plt.subplots(1, 2, figsize=(13, 5))

    axes[0].plot(epochs, history_dict["accuracy"], marker="o", label="Train Accuracy")
    axes[0].plot(epochs, history_dict["val_accuracy"], marker="s", label="Val Accuracy")
    axes[0].set_title("Model Accuracy")
    axes[0].set_xlabel("Epoch")
    axes[0].set_ylabel("Accuracy")
    axes[0].legend()
    axes[0].grid(alpha=0.3)

    axes[1].plot(epochs, history_dict["loss"], marker="o", label="Train Loss")
    axes[1].plot(epochs, history_dict["val_loss"], marker="s", label="Val Loss")
    axes[1].set_title("Model Loss")
    axes[1].set_xlabel("Epoch")
    axes[1].set_ylabel("Sparse Categorical Crossentropy")
    axes[1].legend()
    axes[1].grid(alpha=0.3)

    fig.tight_layout()
    fig.savefig(output_path, dpi=180)
    plt.close(fig)


def save_confusion_matrix(
    cm: np.ndarray,
    class_names: list[str],
    output_path: Path,
) -> None:
    """Plot and save confusion matrix heatmap for the independent test dataset."""
    import matplotlib.pyplot as plt
    import seaborn as sns

    fig, ax = plt.subplots(figsize=(9, 7))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap="Greens",
        xticklabels=class_names,
        yticklabels=class_names,
        ax=ax,
    )
    ax.set_title("FreshCheck AI — Test Set Confusion Matrix")
    ax.set_xlabel("Predicted Class")
    ax.set_ylabel("True Class")
    plt.xticks(rotation=30, ha="right")
    plt.yticks(rotation=0)
    fig.tight_layout()
    fig.savefig(output_path, dpi=180)
    plt.close(fig)


def train_and_evaluate(
    dataset_dir: Path,
    models_dir: Path,
    reports_dir: Path,
    epochs: int = DEFAULT_EPOCHS,
    batch_size: int = DEFAULT_BATCH_SIZE,
    seed: int = DEFAULT_SEED,
    learning_rate: float = 1e-3,
    validate_images: bool = True,
) -> dict[str, Any]:
    """Run dataset validation, 80/20 split training, test evaluation, and artifact export."""
    print("Step 1/6: Verifying dataset directory structure...")
    dataset_counts = verify_dataset_structure(
        dataset_dir=dataset_dir,
        expected_classes=EXPECTED_CLASSES,
        validate_images=validate_images,
    )
    for split, split_counts in dataset_counts.items():
        total = sum(split_counts.values())
        print(f"  {split}: {total} images -> {split_counts}")

    try:
        import tensorflow as tf
        from sklearn.metrics import classification_report, confusion_matrix
    except ImportError as exc:
        raise RuntimeError(
            "TensorFlow failed to import in this Python environment. "
            "On Windows systems where Application Control blocks TensorFlow DLLs, "
            "run training/FreshCheck_Colab.ipynb in Google Colab and download "
            "cnn_model.keras and class_names.json into the models/ directory."
        ) from exc

    # Reproducibility seeds
    random.seed(seed)
    np.random.seed(seed)
    tf.keras.utils.set_random_seed(seed)

    models_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)

    train_dir = dataset_dir / "train"
    test_dir = dataset_dir / "test"

    print("Step 2/6: Loading RGB datasets (224x224, 80% train / 20% validation)...")
    train_raw, val_raw = tf.keras.utils.image_dataset_from_directory(
        train_dir,
        labels="inferred",
        label_mode="int",
        class_names=EXPECTED_CLASSES,
        color_mode="rgb",
        batch_size=batch_size,
        image_size=(IMAGE_HEIGHT, IMAGE_WIDTH),
        shuffle=True,
        seed=seed,
        validation_split=DEFAULT_VAL_SPLIT,
        subset="both",
    )

    test_raw = tf.keras.utils.image_dataset_from_directory(
        test_dir,
        labels="inferred",
        label_mode="int",
        class_names=EXPECTED_CLASSES,
        color_mode="rgb",
        batch_size=batch_size,
        image_size=(IMAGE_HEIGHT, IMAGE_WIDTH),
        shuffle=False,
    )

    class_names = list(train_raw.class_names)
    if class_names != EXPECTED_CLASSES:
        raise ValueError(f"Unexpected class order: {class_names}")

    # Save exact class order immediately so it stays synced with the model
    class_names_path = models_dir / "class_names.json"
    with class_names_path.open("w", encoding="utf-8") as f:
        json.dump(class_names, f, indent=2)
    print(f"  Saved class order to {class_names_path}: {class_names}")

    # Normalize to [0.0, 1.0] in dataset pipeline (NOT inside model) to match backend
    augmentation = tf.keras.Sequential(
        [
            tf.keras.layers.RandomFlip("horizontal", seed=seed),
            tf.keras.layers.RandomRotation(0.08, seed=seed),
            tf.keras.layers.RandomZoom(0.10, seed=seed),
            tf.keras.layers.RandomContrast(0.10, seed=seed),
        ],
        name="training_only_augmentation",
    )

    autotune = tf.data.AUTOTUNE

    def prep_train(images, labels):
        images = tf.cast(images, tf.float32) / 255.0
        images = augmentation(images, training=True)
        images = tf.clip_by_value(images, 0.0, 1.0)
        return images, labels

    def prep_eval(images, labels):
        images = tf.cast(images, tf.float32) / 255.0
        return images, labels

    train_ds = train_raw.map(prep_train, num_parallel_calls=autotune).prefetch(autotune)
    val_ds = val_raw.map(prep_eval, num_parallel_calls=autotune).prefetch(autotune)
    test_ds = test_raw.map(prep_eval, num_parallel_calls=autotune).prefetch(autotune)

    class_weights = compute_balanced_class_weights(dataset_counts["train"], class_names)
    print(f"  Computed balanced class weights: {class_weights}")

    print("Step 3/6: Building CNN model for (224, 224, 3) -> 6 softmax classes...")
    model = build_cnn_model(
        num_classes=len(class_names),
        input_shape=(IMAGE_HEIGHT, IMAGE_WIDTH, IMAGE_CHANNELS),
        learning_rate=learning_rate,
    )
    model.summary()

    model_path = models_dir / "cnn_model.keras"
    callbacks = [
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(model_path),
            monitor="val_loss",
            save_best_only=True,
            verbose=1,
        ),
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss",
            patience=6,
            restore_best_weights=True,
            verbose=1,
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss",
            factor=0.5,
            patience=3,
            min_lr=1e-6,
            verbose=1,
        ),
    ]

    print(f"Step 4/6: Training for up to {epochs} epochs...")
    history = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=epochs,
        class_weight=class_weights,
        callbacks=callbacks,
        verbose=1,
    )

    history_dict = {
        key: [float(v) for v in values] for key, values in history.history.items()
    }
    curves_path = reports_dir / "training_curves.png"
    save_training_curves(history_dict, curves_path)
    print(f"  Saved training curves to {curves_path}")

    print("Step 5/6: Reloading best saved model & evaluating on separate test dataset...")
    best_model = tf.keras.models.load_model(model_path)
    test_loss, test_accuracy = best_model.evaluate(test_ds, verbose=1)

    y_true_batches = [labels.numpy() for _, labels in test_ds]
    y_true = np.concatenate(y_true_batches, axis=0)
    y_pred_probs = best_model.predict(test_ds, verbose=1)
    y_pred = np.argmax(y_pred_probs, axis=1)

    cm = confusion_matrix(y_true, y_pred)
    report_dict = classification_report(
        y_true,
        y_pred,
        target_names=class_names,
        output_dict=True,
        digits=4,
    )
    report_text = classification_report(
        y_true,
        y_pred,
        target_names=class_names,
        digits=4,
    )
    print("\nTest Set Classification Report:\n", report_text)

    cm_path = reports_dir / "confusion_matrix.png"
    save_confusion_matrix(cm, class_names, cm_path)
    print(f"  Saved confusion matrix to {cm_path}")

    metrics_payload = {
        "seed": seed,
        "epochs_completed": len(history_dict.get("accuracy", [])),
        "image_size": [IMAGE_HEIGHT, IMAGE_WIDTH, IMAGE_CHANNELS],
        "class_names": class_names,
        "dataset_counts": dataset_counts,
        "class_weights": class_weights,
        "test_loss": float(test_loss),
        "test_accuracy": float(test_accuracy),
        "confusion_matrix": cm.tolist(),
        "classification_report": report_dict,
        "history": history_dict,
    }

    metrics_path = reports_dir / "evaluation_metrics.json"
    with metrics_path.open("w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)
    print(f"Step 6/6: Saved evaluation metrics to {metrics_path}")

    return metrics_payload


def parse_args() -> argparse.Namespace:
    project_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(
        description="Train FreshCheck AI 6-class Fruit Freshness CNN model."
    )
    parser.add_argument(
        "--dataset-dir",
        type=Path,
        default=project_root / "dataset",
        help="Path to dataset directory containing train/ and test/.",
    )
    parser.add_argument(
        "--models-dir",
        type=Path,
        default=project_root / "models",
        help="Output directory for cnn_model.keras and class_names.json.",
    )
    parser.add_argument(
        "--reports-dir",
        type=Path,
        default=project_root / "reports",
        help="Output directory for curves, confusion matrix, and JSON metrics.",
    )
    parser.add_argument("--epochs", type=int, default=DEFAULT_EPOCHS)
    parser.add_argument("--batch-size", type=int, default=DEFAULT_BATCH_SIZE)
    parser.add_argument("--seed", type=int, default=DEFAULT_SEED)
    parser.add_argument("--learning-rate", type=float, default=1e-3)
    parser.add_argument(
        "--skip-image-verify",
        action="store_true",
        help="Skip full PIL verify scan before training (faster on large disks).",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    try:
        train_and_evaluate(
            dataset_dir=args.dataset_dir,
            models_dir=args.models_dir,
            reports_dir=args.reports_dir,
            epochs=args.epochs,
            batch_size=args.batch_size,
            seed=args.seed,
            learning_rate=args.learning_rate,
            validate_images=not args.skip_image_verify,
        )
    except Exception as exc:  # noqa: BLE001
        print(f"\n[ERROR] {exc}", file=sys.stderr)
        sys.exit(1)
