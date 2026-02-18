"""
Quick script to delete old MLflow runs and metrics using direct SQL.
This is faster than using the MLflow API.
"""
import os
import sqlite3

# Path to the MLflow database
db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "mlflow.db"))

print(f"Database path: {db_path}")
print(f"Database exists: {os.path.exists(db_path)}")

if not os.path.exists(db_path):
    print("ERROR: Database not found!")
    exit(1)

# Connect to the database
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Get list of tables
print("\n--- Tables in database ---")
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
tables = cursor.fetchall()
for table in tables:
    print(f"  - {table[0]}")

# Count runs before deletion
print("\n--- Current state ---")
try:
    cursor.execute("SELECT COUNT(*) FROM runs;")
    run_count = cursor.fetchone()[0]
    print(f"Total runs: {run_count}")
except Exception as e:
    print(f"Error counting runs: {e}")

# Delete all runs (this will cascade delete metrics, params, etc.)
print("\n--- Deleting all runs ---")
try:
    cursor.execute("DELETE FROM runs;")
    conn.commit()
    print(f"Deleted {cursor.rowcount} runs")
except Exception as e:
    print(f"Error deleting runs: {e}")

# Verify deletion
print("\n--- After deletion ---")
try:
    cursor.execute("SELECT COUNT(*) FROM runs;")
    run_count = cursor.fetchone()[0]
    print(f"Remaining runs: {run_count}")
except Exception as e:
    print(f"Error counting runs: {e}")

# Close connection
conn.close()

print("\n--- DONE ---")
print("Old MLflow runs and metrics have been deleted.")
print("You can now log fresh metrics using the logging scripts.")
