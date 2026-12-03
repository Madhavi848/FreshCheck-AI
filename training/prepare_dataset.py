import random
import shutil
from pathlib import Path

# Project folders
BASE_DIR = Path(__file__).resolve().parent.parent
SOURCE_DIR = BASE_DIR / "dataset"
OUTPUT_DIR = BASE_DIR / "dataset_small"

# Keep 20% of each class
SAMPLE_FRACTION = 0.20
RANDOM_SEED = 42

random.seed(RANDOM_SEED)

splits = ["train", "test"]

if not SOURCE_DIR.exists():
    raise FileNotFoundError(f"Dataset folder not found: {SOURCE_DIR}")

for split in splits:
    split_source = SOURCE_DIR / split
    split_output = OUTPUT_DIR / split

    if not split_source.exists():
        raise FileNotFoundError(f"Missing folder: {split_source}")

    for class_dir in split_source.iterdir():
        if not class_dir.is_dir():
            continue

        images = [
            file for file in class_dir.iterdir()
            if file.suffix.lower() in [".png", ".jpg", ".jpeg"]
        ]

        if not images:
            print(f"No images found in {class_dir}")
            continue

        sample_count = max(1, round(len(images) * SAMPLE_FRACTION))
        selected = random.sample(images, min(sample_count, len(images)))

        destination = split_output / class_dir.name
        destination.mkdir(parents=True, exist_ok=True)

        for image in selected:
            shutil.copy2(image, destination / image.name)

        print(f"{split}/{class_dir.name}: copied {len(selected)} of {len(images)}")

print("\nDone! Smaller dataset created at:", OUTPUT_DIR)