from feast import FeatureStore
from pathlib import Path
import json

# Get absolute path to feature_repo
BASE_DIR = Path(__file__).resolve().parent.parent
FEATURE_REPO_PATH = BASE_DIR / "pre_delinquency_feature_store" / "feature_repo"

store = FeatureStore(repo_path=str(FEATURE_REPO_PATH))


def fetch_customer_features(customer_id: str):

    features = store.get_online_features(
        features=[
            # TABULAR FEATURES
            "customer_tabular_features:age",
            "customer_tabular_features:gender",
            "customer_tabular_features:region",
            "customer_tabular_features:income_group",
            "customer_tabular_features:employment_type",
            "customer_tabular_features:loan_type",
            "customer_tabular_features:relationship_manager_flag",
            "customer_tabular_features:income",
            "customer_tabular_features:loan_amount",
            "customer_tabular_features:emi_amount",
            "customer_tabular_features:emi_to_income_ratio",
            "customer_tabular_features:loan_to_income_ratio",
            "customer_tabular_features:liquidity_buffer",
            "customer_tabular_features:credit_utilization",
            "customer_tabular_features:days_to_next_emi",
            "customer_tabular_features:repo_rate",
            "customer_tabular_features:inflation",
            "customer_tabular_features:sector_layoff_index",
            "customer_tabular_features:industry_distress_score",
            "customer_tabular_features:previous_intervention_flag",
            "customer_tabular_features:intervention_success_flag",

            # SEQUENCE FEATURE
            "customer_sequence_features:sequence_json",
        ],
        entity_rows=[{"customer_id": customer_id}],
    ).to_dict()

    sequence_json = features.get("sequence_json", [None])[0]
    sequence = json.loads(sequence_json) if sequence_json else []

    return features, sequence
