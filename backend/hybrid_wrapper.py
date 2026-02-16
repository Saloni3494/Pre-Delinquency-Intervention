import mlflow.pyfunc
import numpy as np
import pandas as pd
import joblib
import torch
import torch.nn as nn
import os
import sys

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

# --------------------------------------------------
# EXACT LSTM ARCHITECTURE FROM YOUR NOTEBOOK
# --------------------------------------------------

class OptimizedLSTM(nn.Module):

    def __init__(self, input_size=9, hidden_size=128):
        super().__init__()

        self.lstm = nn.LSTM(
            input_size,
            hidden_size,
            num_layers=2,
            batch_first=True,
            dropout=0.3,
            bidirectional=True
        )

        self.fc1 = nn.Linear(hidden_size * 2, 64)
        self.relu = nn.ReLU()
        self.dropout = nn.Dropout(0.3)
        self.fc2 = nn.Linear(64, 1)

    def forward(self, x):

        lstm_out, (hidden, _) = self.lstm(x)

        forward_hidden = hidden[-2]
        backward_hidden = hidden[-1]

        embedding = torch.cat((forward_hidden, backward_hidden), dim=1)

        x = self.relu(self.fc1(embedding))
        x = self.dropout(x)

        logits = self.fc2(x)

        return logits, embedding


# --------------------------------------------------
# HYBRID MLFLOW MODEL
# --------------------------------------------------

class HybridDelinquencyModel(mlflow.pyfunc.PythonModel):

    def load_context(self, context):

        self.sequence_scaler = joblib.load(context.artifacts["scaler"])

        self.lgb_model = joblib.load(context.artifacts["lgb"])
        self.xgb_model = joblib.load(context.artifacts["xgb"])
        self.cat_model = joblib.load(context.artifacts["cat"])
        self.meta_model = joblib.load(context.artifacts["meta"])

        self.device = torch.device("cpu")

        # Rebuild exact architecture
        self.lstm_model = OptimizedLSTM(input_size=9, hidden_size=128)
        self.lstm_model.load_state_dict(
            torch.load(context.artifacts["lstm"], map_location=self.device)
        )
        self.lstm_model.eval()

        # SET YOUR SEQUENCE LENGTH HERE
        self.sequence_length = 60  # <-- CHANGE TO YOUR VALUE

    # --------------------------------------------------

    def extract_embeddings(self, sequence_array):

        nsamples, ntimesteps, nfeatures = sequence_array.shape

        reshaped = sequence_array.reshape(-1, nfeatures)
        scaled = self.sequence_scaler.transform(reshaped)
        sequence_array = scaled.reshape(nsamples, ntimesteps, nfeatures)

        tensor = torch.tensor(sequence_array, dtype=torch.float32)

        with torch.no_grad():
            logits, embeddings = self.lstm_model(tensor)

        return embeddings.numpy()

    # --------------------------------------------------

    def predict(self, context, model_input):

        if not isinstance(model_input, pd.DataFrame):
            model_input = pd.DataFrame(model_input)

        # 🔴 ADJUST THIS
        tabular_feature_count = 21  # <-- SET CORRECT VALUE

        tabular_array = model_input.iloc[:, :tabular_feature_count].values
        sequence_flat = model_input.iloc[:, tabular_feature_count:].values

        sequence_array = sequence_flat.reshape(
            -1,
            self.sequence_length,
            9
        )

        embeddings = self.extract_embeddings(sequence_array)

        X_combined = np.hstack([tabular_array, embeddings])

        lgb_pred = self.lgb_model.predict_proba(X_combined)[:, 1]
        xgb_pred = self.xgb_model.predict_proba(X_combined)[:, 1]
        cat_pred = self.cat_model.predict_proba(X_combined)[:, 1]

        meta_features = np.column_stack([
            lgb_pred,
            xgb_pred,
            cat_pred
        ])

        final_pred = self.meta_model.predict_proba(meta_features)[:, 1]

        risk_band = [
            "HIGH" if p >= 0.8 else
            "MEDIUM" if p >= 0.6 else
            "LOW"
            for p in final_pred
        ]

        return pd.DataFrame({
            "risk_score": final_pred,
            "risk_band": risk_band
        })
