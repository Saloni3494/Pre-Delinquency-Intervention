import sqlite3
import os

db_path = r"d:\Hackathons\15. Barclays-Hack-O-Hire-26\Pre-Delinquency-Intervention\backend\mlflow.db"

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Check runs table schema
print("=== Runs Table Schema ===")
cursor.execute("PRAGMA table_info(runs)")
for row in cursor.fetchall():
    print(f"  {row[1]}: {row[2]}")

# Get the run data
print("\n=== Runs ===")
cursor.execute("SELECT * FROM runs")
rows = cursor.fetchall()
print(f"Number of runs: {len(rows)}")
for row in rows:
    print(f"  {row}")

# Check metrics for the specific run
run_id = "a34611a277264cb0a3d8da130972a3dc"
print(f"\n=== Metrics for run {run_id} ===")
cursor.execute("SELECT * FROM metrics WHERE run_id = ?", (run_id,))
metrics = cursor.fetchall()
print(f"Number of metrics: {len(metrics)}")
for m in metrics:
    print(f"  {m}")

# Check params for the specific run
print(f"\n=== Params for run {run_id} ===")
cursor.execute("SELECT * FROM params WHERE run_id = ?", (run_id,))
params = cursor.fetchall()
print(f"Number of params: {len(params)}")
for p in params:
    print(f"  {p}")

# Check tags for the specific run
print(f"\n=== Tags for run {run_id} ===")
cursor.execute("SELECT * FROM tags WHERE run_id = ?", (run_id,))
tags = cursor.fetchall()
print(f"Number of tags: {len(tags)}")
for t in tags:
    print(f"  {t}")

conn.close()
