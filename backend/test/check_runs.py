import sqlite3

conn = sqlite3.connect('backend/mlflow.db')
cursor = conn.cursor()

# Check runs table
print("Runs in database:")
cursor.execute('SELECT run_uuid, lifecycle_stage, status FROM runs')
for row in cursor.fetchall():
    print(f"  {row}")

# Check latest_metrics table
print("\nLatest metrics:")
cursor.execute('SELECT run_uuid, key, value FROM latest_metrics')
for row in cursor.fetchall():
    print(f"  {row}")

conn.close()
