import requests
import numpy as np

url = "http://127.0.0.1:8000/invocations"

tabular_features = 21 # <-- SET CORRECT VALUE
sequence_length = 60
sequence_features = 9

total_features = tabular_features + (sequence_length * sequence_features)

X = np.random.rand(1, total_features)

payload = {
    "dataframe_split": {
        "columns": [f"f{i}" for i in range(total_features)],
        "data": X.tolist()
    }
}

response = requests.post(url, json=payload)

print("Status Code:", response.status_code)
print("Response:", response.text)
