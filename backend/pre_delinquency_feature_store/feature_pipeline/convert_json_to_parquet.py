import pandas as pd
import json
from pathlib import Path
from datetime import datetime

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
FEATURE_DATA_DIR = BASE_DIR / "feature_repo" / "data"

FEATURE_DATA_DIR.mkdir(parents=True, exist_ok=True)


def load_json(file_path):
    with open(file_path, "r") as f:
        return json.load(f)


def convert_tabular():
    print("Processing tabular JSON...")

    data = load_json(DATA_DIR / "barclays_tabular_v3.json")
    df = pd.DataFrame(data)

    df["event_timestamp"] = datetime(2024, 12, 31)

    df.to_parquet(
        FEATURE_DATA_DIR / "tabular_features.parquet",
        index=False
    )

    print("Tabular features saved.")


def convert_sequence():
    print("Processing sequence JSON...")

    data = load_json(DATA_DIR / "barclays_sequence_v3.json")

    rows = []

    for item in data:
        rows.append({
            "customer_id": item["customer_id"],
            "sequence_json": json.dumps(item["sequence"]),  # serialize
            "event_timestamp": datetime(2024, 12, 31)
        })

    df = pd.DataFrame(rows)

    df.to_parquet(
        FEATURE_DATA_DIR / "sequence_features.parquet",
        index=False
    )

    print("Sequence features saved.")


def main():
    convert_tabular()
    convert_sequence()
    print("All conversions complete.")


if __name__ == "__main__":
    main()
