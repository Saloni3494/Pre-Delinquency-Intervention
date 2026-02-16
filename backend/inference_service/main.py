from fastapi import FastAPI
import pandas as pd

from inference_service.feast_client import fetch_customer_features
from inference_service.model_loader import predict
from inference_service.decision_engine import apply_threshold

app = FastAPI()

@app.get("/predict/{customer_id}")
def predict_customer(customer_id: str):

    features_dict, sequence = fetch_customer_features(customer_id)

    if not sequence:
        return {"error": "Sequence data not found for customer"}

    # -----------------------------
    # TABULAR FEATURES
    # -----------------------------
    tabular_features = [
        features_dict["age"][0],
        features_dict["gender"][0],
        features_dict["region"][0],
        features_dict["income_group"][0],
        features_dict["employment_type"][0],
        features_dict["loan_type"][0],
        features_dict["relationship_manager_flag"][0],
        features_dict["income"][0],
        features_dict["loan_amount"][0],
        features_dict["emi_amount"][0],
        features_dict["emi_to_income_ratio"][0],
        features_dict["loan_to_income_ratio"][0],
        features_dict["liquidity_buffer"][0],
        features_dict["credit_utilization"][0],
        features_dict["days_to_next_emi"][0],
        features_dict["repo_rate"][0],
        features_dict["inflation"][0],
        features_dict["sector_layoff_index"][0],
        features_dict["industry_distress_score"][0],
        features_dict["previous_intervention_flag"][0],
        features_dict["intervention_success_flag"][0],
    ]

    # -----------------------------
    # SEQUENCE FEATURES
    # -----------------------------
    import numpy as np

    sequence_array = np.array([
        [
            day["balance"],
            day["discretionary_spend"],
            day["essential_spend"],
            day["upi_lending_txn"],
            day["utility_paid_flag"],
            day["atm_withdrawal"],
            day["debit_fail"],
            day["salary_credit_flag"],
            day["credit_utilization"],
        ]
        for day in sequence
    ])

    # Ensure correct shape (60, 9)
    if sequence_array.shape != (60, 9):
        return {"error": f"Sequence shape mismatch: {sequence_array.shape}"}

    sequence_flat = sequence_array.flatten()

    # -----------------------------
    # COMBINE FEATURES
    # -----------------------------
    final_input = np.concatenate([tabular_features, sequence_flat])
    final_input = final_input.reshape(1, -1)

    import pandas as pd
    df = pd.DataFrame(final_input)

    prediction = predict(df)

    return prediction.to_dict(orient="records")[0]
