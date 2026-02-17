import sqlite3
import os

db_path = r"d:\Hackathons\15. Barclays-Hack-O-Hire-26\Pre-Delinquency-Intervention\backend\mlflow.db"

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Check metrics table schema
print("=== Metrics Table Schema ===")
cursor.execute("PRAGMA table_info(metrics)")
for row in cursor.fetchall():
    print(f"  {row[1]}: {row[2]}")

# Check params table schema
print("\n=== Params Table Schema ===")
cursor.execute("PRAGMA table_info(params)")
for row in cursor.fetchall():
    print(f"  {row[1]}: {row[2]}")

# Check tags table schema
print("\n=== Tags Table Schema ===")
cursor.execute("PRAGMA table_info(tags)")
for row in cursor.fetchall():
    print(f"  {row[1]}: {row[2]}")

# Get all metrics
run_uuid = "a34611a277264cb0a3d8da130972a3dc"
print(f"\n=== All Metrics for run {run_uuid} ===")
cursor.execute("SELECT * FROM metrics WHERE run_uuid = ?", (run_uuid,))
metrics = cursor.fetchall()
print(f"Number of metrics: {len(metrics)}")
for m in metrics:
    print(f"  {m}")

# Get all params
print(f"\n=== All Params for run {run_uuid} ===")
cursor.execute("SELECT * FROM params WHERE run_uuid = ?", (run_uuid,))
params = cursor.fetchall()
print(f"Number of params: {len(params)}")
for p in params:
    print(f"  {p}")

# Get all tags
print(f"\n=== All Tags for run {run_uuid} ===")
cursor.execute("SELECT * FROM tags WHERE run_uuid = ?", (run_uuid,))
tags = cursor.fetchall()
print(f"Number of tags: {len(tags)}")
for t in tags:
    print(f"  {t}")

conn.close()
