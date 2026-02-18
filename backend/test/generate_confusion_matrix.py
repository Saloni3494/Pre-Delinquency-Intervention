"""
Script to generate confusion matrix for the trained hybrid model.
This script:
1. Loads test data (tabular, sequence, and labels)
2. Loads the trained models from backend/models
3. Makes predictions using the hybrid model
4. Generates and saves a confusion matrix
"""

import json
import numpy as np
import pandas as pd
import joblib
import torch
import torch.nn as nn
import os
import sys
from sklearn.metrics import confusion_matrix, classification_report, accuracy_score, precision_score, recall_score, f1_score, roc_auc_score

# Add backend to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# ========================
# LSTM MODEL ARCHITECTURE
# ========================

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


# ========================
# LOAD MODELS
# ========================

def load_models(models_dir="models"):
    """Load all trained models"""
    print("Loading models...")
    
    # Load scaler
    scaler = joblib.load(os.path.join(models_dir, "sequence_scaler.pkl"))
    print("  - Scaler loaded")
    
    # Load gradient boosting models
    lgb_model = joblib.load(os.path.join(models_dir, "lgb_model.pkl"))
    xgb_model = joblib.load(os.path.join(models_dir, "xgb_model.pkl"))
    cat_model = joblib.load(os.path.join(models_dir, "cat_model.pkl"))
    meta_model = joblib.load(os.path.join(models_dir, "meta_model.pkl"))
    print("  - LightGBM, XGBoost, CatBoost, Meta models loaded")
    
    # Load LSTM model
    device = torch.device("cpu")
    lstm_model = OptimizedLSTM(input_size=9, hidden_size=128)
    lstm_model.load_state_dict(
        torch.load(os.path.join(models_dir, "best_lstm_model_v2.pth"), map_location=device)
    )
    lstm_model.eval()
    print("  - LSTM model loaded")
    
    return {
        "scaler": scaler,
        "lgb": lgb_model,
        "xgb": xgb_model,
        "cat": cat_model,
        "meta": meta_model,
        "lstm": lstm_model,
        "device": device
    }


# ========================
# LOAD DATA
# ========================

def load_test_data(data_dir="pre_delinquency_feature_store/data"):
    """Load test data (tabular, sequence, and labels)"""
    print("Loading test data...")
    
    # Load labels
    with open(os.path.join(data_dir, "barclays_labels_v3.json"), "r") as f:
        labels_data = json.load(f)
    labels_df = pd.DataFrame(labels_data)
    print(f"  - Loaded {len(labels_df)} labels")
    
    # Load tabular features
    with open(os.path.join(data_dir, "barclays_tabular_v3.json"), "r") as f:
        tabular_data = json.load(f)
    tabular_df = pd.DataFrame(tabular_data)
    print(f"  - Loaded {len(tabular_df)} tabular records")
    
    # Load sequence data
    with open(os.path.join(data_dir, "barclays_sequence_v3.json"), "r") as f:
        sequence_data = json.load(f)
    print(f"  - Loaded {len(sequence_data)} sequence records")
    
    # Merge data on customer_id
    merged_df = tabular_df.merge(labels_df, on="customer_id")
    print(f"  - Merged data: {len(merged_df)} records")
    
    return merged_df, sequence_data


# ========================
# PREPARE FEATURES
# ========================

def prepare_features(tabular_df, sequence_data, scaler, sequence_length=60):
    """Prepare features for model input"""
    print("Preparing features...")
    
    # Define tabular features (must match training)
    tabular_features = [
        "age", "gender", "region", "income_group", "employment_type",
        "loan_type", "relationship_manager_flag", "income", "loan_amount",
        "emi_amount", "emi_to_income_ratio", "loan_to_income_ratio",
        "liquidity_buffer", "credit_utilization", "days_to_next_emi",
        "repo_rate", "inflation", "sector_layoff_index", "industry_distress_score",
        "previous_intervention_flag", "intervention_success_flag"
    ]
    
    # Sequence features (9 features per timestep)
    sequence_features = [
        "balance", "discretionary_spend", "essential_spend",
        "upi_lending_txn", "utility_paid_flag", "atm_withdrawal",
        "debit_fail", "salary_credit_flag", "credit_utilization"
    ]
    
    # Build feature arrays
    X_tabular = tabular_df[tabular_features].values
    
    # Create sequence arrays
    X_sequence = []
    for idx, row in tabular_df.iterrows():
        customer_id = row["customer_id"]
        # Find sequence for this customer
        seq = None
        for s in sequence_data:
            if s["customer_id"] == customer_id:
                seq = s["sequence"]
                break
        
        if seq is not None and len(seq) >= sequence_length:
            # Take last sequence_length days
            seq_array = np.array([[day.get(f, 0) for f in sequence_features] for day in seq[-sequence_length:]])
        else:
            # Use zeros if no sequence available
            seq_array = np.zeros((sequence_length, len(sequence_features)))
        
        X_sequence.append(seq_array)
    
    X_sequence = np.array(X_sequence)
    print(f"  - Tabular shape: {X_tabular.shape}")
    print(f"  - Sequence shape: {X_sequence.shape}")
    
    return X_tabular, X_sequence


# ========================
# PREDICT (BATCH PROCESSING)
# ========================

def predict(models, X_tabular, X_sequence, threshold=0.6, batch_size=500):
    """Make predictions using the hybrid model with batch processing to avoid memory issues"""
    print("Making predictions (batch processing)...")
    
    scaler = models["scaler"]
    lgb_model = models["lgb"]
    xgb_model = models["xgb"]
    cat_model = models["cat"]
    meta_model = models["meta"]
    lstm_model = models["lstm"]
    device = models["device"]
    
    nsamples = X_tabular.shape[0]
    n_batches = (nsamples + batch_size - 1) // batch_size
    
    all_predictions = []
    
    for batch_idx in range(n_batches):
        start_idx = batch_idx * batch_size
        end_idx = min((batch_idx + 1) * batch_size, nsamples)
        
        print(f"  - Processing batch {batch_idx + 1}/{n_batches} (samples {start_idx} to {end_idx})")
        
        # Get batch data
        X_tabular_batch = X_tabular[start_idx:end_idx]
        X_sequence_batch = X_sequence[start_idx:end_idx]
        
        # Scale sequence data for this batch
        batch_samples, ntimesteps, nfeatures = X_sequence_batch.shape
        reshaped = X_sequence_batch.reshape(-1, nfeatures)
        scaled = scaler.transform(reshaped)
        X_sequence_scaled = scaled.reshape(batch_samples, ntimesteps, nfeatures)
        
        # Extract LSTM embeddings for this batch
        tensor = torch.tensor(X_sequence_scaled, dtype=torch.float32)
        with torch.no_grad():
            _, embeddings = lstm_model(tensor)
        embeddings = embeddings.numpy()
        
        # Combine tabular features with embeddings
        X_combined = np.hstack([X_tabular_batch, embeddings])
        
        # Get predictions from each model
        lgb_pred = lgb_model.predict_proba(X_combined)[:, 1]
        xgb_pred = xgb_model.predict_proba(X_combined)[:, 1]
        cat_pred = cat_model.predict_proba(X_combined)[:, 1]
        
        # Meta model
        meta_features = np.column_stack([lgb_pred, xgb_pred, cat_pred])
        final_pred = meta_model.predict_proba(meta_features)[:, 1]
        
        all_predictions.extend(final_pred)
        
        # Clear memory
        del tensor, embeddings, X_combined, meta_features
        import gc
        gc.collect()
    
    final_pred = np.array(all_predictions)
    
    # Convert to binary predictions
    y_pred = (final_pred >= threshold).astype(int)
    
    print(f"  - Predictions made: {len(y_pred)} samples")
    print(f"  - Predicted positive: {np.sum(y_pred)}")
    print(f"  - Predicted negative: {np.sum(y_pred == 0)}")
    
    return y_pred, final_pred


# ========================
# GENERATE CONFUSION MATRIX
# ========================

def generate_confusion_matrix(y_true, y_pred, output_dir="outputs"):
    """Generate confusion matrix and metrics"""
    print("\n" + "="*50)
    print("CONFUSION MATRIX RESULTS")
    print("="*50)
    
    # Calculate confusion matrix
    cm = confusion_matrix(y_true, y_pred)
    
    # Extract values
    tn, fp, fn, tp = cm.ravel()
    
    print(f"\nConfusion Matrix:")
    print(f"                  Predicted")
    print(f"                  Neg    Pos")
    print(f"Actual Neg       {tn:5d}  {fp:5d}")
    print(f"Actual Pos       {fn:5d}  {tp:5d}")
    
    # Calculate metrics
    accuracy = accuracy_score(y_true, y_pred)
    precision = precision_score(y_true, y_pred, zero_division=0)
    recall = recall_score(y_true, y_pred, zero_division=0)
    f1 = f1_score(y_true, y_pred, zero_division=0)
    
    # AUC requires probability scores, not available here directly
    # We'll note this in the output
    
    print(f"\nMetrics:")
    print(f"  Accuracy:  {accuracy:.4f}")
    print(f"  Precision: {precision:.4f}")
    print(f"  Recall:    {recall:.4f}")
    print(f"  F1 Score:  {f1:.4f}")
    
    # Additional metrics
    specificity = tn / (tn + fp) if (tn + fp) > 0 else 0
    print(f"  Specificity: {specificity:.4f}")
    
    # Store results
    results = {
        "confusion_matrix": {
            "true_negatives": int(tn),
            "false_positives": int(fp),
            "false_negatives": int(fn),
            "true_positives": int(tp)
        },
        "metrics": {
            "accuracy": float(accuracy),
            "precision": float(precision),
            "recall": float(recall),
            "f1_score": float(f1),
            "specificity": float(specificity)
        },
        "data_summary": {
            "total_samples": len(y_true),
            "actual_positives": int(np.sum(y_true)),
            "actual_negatives": int(np.sum(y_true == 0)),
            "predicted_positives": int(np.sum(y_pred)),
            "predicted_negatives": int(np.sum(y_pred == 0))
        }
    }
    
    # Save results
    os.makedirs(output_dir, exist_ok=True)
    output_file = os.path.join(output_dir, "confusion_matrix_results.json")
    with open(output_file, "w") as f:
        json.dump(results, f, indent=2)
    print(f"\nResults saved to: {output_file}")
    
    # Also save as text report
    report_file = os.path.join(output_dir, "classification_report.txt")
    with open(report_file, "w") as f:
        f.write("Classification Report\n")
        f.write("="*50 + "\n\n")
        f.write(f"Confusion Matrix:\n")
        f.write(f"                  Predicted\n")
        f.write(f"                  Neg    Pos\n")
        f.write(f"Actual Neg       {tn:5d}  {fp:5d}\n")
        f.write(f"Actual Pos       {fn:5d}  {tp:5d}\n\n")
        f.write(f"Metrics:\n")
        f.write(f"  Accuracy:  {accuracy:.4f}\n")
        f.write(f"  Precision: {precision:.4f}\n")
        f.write(f"  Recall:    {recall:.4f}\n")
        f.write(f"  F1 Score:  {f1:.4f}\n")
        f.write(f"  Specificity: {specificity:.4f}\n\n")
        f.write(f"Data Summary:\n")
        f.write(f"  Total Samples: {len(y_true)}\n")
        f.write(f"  Actual Positives: {int(np.sum(y_true))}\n")
        f.write(f"  Actual Negatives: {int(np.sum(y_true == 0))}\n")
        f.write(f"  Predicted Positives: {int(np.sum(y_pred))}\n")
        f.write(f"  Predicted Negatives: {int(np.sum(y_pred == 0))}\n")
    print(f"Report saved to: {report_file}")
    
    return results


# ========================
# MAIN
# ========================

def main():
    # Set paths
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    models_dir = os.path.join(backend_dir, "models")
    data_dir = os.path.join(backend_dir, "pre_delinquency_feature_store", "data")
    output_dir = os.path.join(backend_dir, "outputs")
    
    print("="*50)
    print("GENERATING CONFUSION MATRIX")
    print("="*50)
    
    # Load models
    models = load_models(models_dir)
    
    # Load test data
    tabular_df, sequence_data = load_test_data(data_dir)
    
    # Use a subset for faster processing (optional - remove for full evaluation)
    # For demonstration, we'll use a sample
    sample_size = min(5000, len(tabular_df))
    tabular_df = tabular_df.head(sample_size)
    print(f"\nUsing {sample_size} samples for evaluation")
    
    # Prepare features
    X_tabular, X_sequence = prepare_features(tabular_df, sequence_data, models["scaler"])
    
    # Get ground truth labels
    y_true = tabular_df["default_next_30_days"].values
    print(f"  - Ground truth: {np.sum(y_true)} positives, {np.sum(y_true == 0)} negatives")
    
    # Make predictions
    y_pred, y_pred_proba = predict(models, X_tabular, X_sequence)
    
    # Generate confusion matrix
    results = generate_confusion_matrix(y_true, y_pred, output_dir)
    
    print("\n" + "="*50)
    print("COMPLETED!")
    print("="*50)
    
    return results


if __name__ == "__main__":
    main()
