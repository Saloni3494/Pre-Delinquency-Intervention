import sqlite3
import os

db_path = r"d:\Hackathons\15. Barclays-Hack-O-Hire-26\Pre-Delinquency-Intervention\backend\mlflow.db"
print(f"DB path: {db_path}")
print(f"DB exists: {os.path.exists(db_path)}")

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Get all tables
cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
tables = cursor.fetchall()
print(f"Tables: {[t[0] for t in tables]}")

# Check if there's data in experiments table
if ('experiments',) in tables:
    cursor.execute("SELECT COUNT(*) FROM experiments")
    count = cursor.fetchone()[0]
    print(f"Number of experiments: {count}")
    
    cursor.execute("SELECT experiment_id, name FROM experiments")
    for row in cursor.fetchall():
        print(f"  Experiment: {row}")

# Check if there's data in runs table
if ('runs',) in tables:
    cursor.execute("SELECT COUNT(*) FROM runs")
    count = cursor.fetchone()[0]
    print(f"Number of runs: {count}")

# Check if there's data in metrics table
if ('metrics',) in tables:
    cursor.execute("SELECT COUNT(*) FROM metrics")
    count = cursor.fetchone()[0]
    print(f"Number of metrics: {count}")

# Check if there's data in params table
if ('params',) in tables:
    cursor.execute("SELECT COUNT(*) FROM params")
    count = cursor.fetchone()[0]
    print(f"Number of params: {count}")

# Check registered models
if ('registered_models',) in tables:
    cursor.execute("SELECT name FROM registered_models")
    models = cursor.fetchall()
    print(f"Registered models: {[m[0] for m in models]}")

conn.close()
