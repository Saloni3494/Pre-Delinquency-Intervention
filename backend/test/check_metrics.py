import sqlite3

conn = sqlite3.connect('backend/mlflow.db')
cursor = conn.cursor()

# Check runs
cursor.execute('SELECT COUNT(*) FROM runs')
print(f"Total runs: {cursor.fetchone()[0]}")

# Check metrics table schema
cursor.execute('PRAGMA table_info(metrics)')
print("\nMetrics table columns:")
for row in cursor.fetchall():
    print(f"  {row[1]}")

# Try to get metrics
try:
    cursor.execute('SELECT * FROM metrics LIMIT 10')
    rows = cursor.fetchall()
    print(f"\nMetrics (first 10 rows):")
    for row in rows:
        print(f"  {row}")
except Exception as e:
    print(f"Error: {e}")

conn.close()
