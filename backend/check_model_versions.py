import sqlite3
import os

db_path = r"d:\Hackathons\15. Barclays-Hack-O-Hire-26\Pre-Delinquency-Intervention\backend\mlflow.db"

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Check model versions table schema
print("=== Model Versions Table Schema ===")
cursor.execute("PRAGMA table_info(model_versions)")
for row in cursor.fetchall():
    print(f"  {row[1]}: {row[2]}")

# Check model versions
print("\n=== Model Versions ===")
cursor.execute("SELECT name, version, run_id FROM model_versions")
for row in cursor.fetchall():
    print(f"  Model: {row[0]}, Version: {row[1]}, Run ID: {row[2]}")

# Check runs table
print("\n=== Runs ===")
cursor.execute("SELECT run_id, experiment_id, status FROM runs")
for row in cursor.fetchall():
    print(f"  Run ID: {row[0]}, Experiment: {row[1]}, Status: {row[2]}")

conn.close()
