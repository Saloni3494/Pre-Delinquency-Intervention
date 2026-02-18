"""
Script to delete the old MLflow run data (keep only the new run with fresh metrics).
"""
import sqlite3

# Connect to the database
conn = sqlite3.connect('backend/mlflow.db')
cursor = conn.cursor()

# The old run UUID to delete
old_run_uuid = "a34611a277264cb0a3d8da130972a3dc"

print(f"Deleting old run: {old_run_uuid}")

# Delete from metrics table
cursor.execute("DELETE FROM metrics WHERE run_uuid = ?", (old_run_uuid,))
print(f"Deleted {cursor.rowcount} rows from metrics table")

# Delete from latest_metrics table
cursor.execute("DELETE FROM latest_metrics WHERE run_uuid = ?", (old_run_uuid,))
print(f"Deleted {cursor.rowcount} rows from latest_metrics table")

# Delete from params table
cursor.execute("DELETE FROM params WHERE run_uuid = ?", (old_run_uuid,))
print(f"Deleted {cursor.rowcount} rows from params table")

# Delete from tags table
cursor.execute("DELETE FROM tags WHERE run_uuid = ?", (old_run_uuid,))
print(f"Deleted {cursor.rowcount} rows from tags table")

# Delete from runs table
cursor.execute("DELETE FROM runs WHERE run_uuid = ?", (old_run_uuid,))
print(f"Deleted {cursor.rowcount} rows from runs table")

# Commit changes
conn.commit()

# Verify what's left
print("\n--- Verification ---")
cursor.execute('SELECT run_uuid, lifecycle_stage, status FROM runs')
rows = cursor.fetchall()
print(f"Remaining runs: {len(rows)}")
for row in rows:
    print(f"  {row}")

conn.close()

print("\nDone! Old run data has been deleted.")
print("The backend should now fetch metrics from the new run.")
