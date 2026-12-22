import json
import os
import threading
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_REPO_PATH = BASE_DIR / "pre_delinquency_feature_store" / "feature_repo"
FEATURE_REPO_PATH = Path(os.getenv("FEAST_REPO_PATH", str(DEFAULT_REPO_PATH)))

_store = None
_store_error = None
_store_lock = threading.Lock()


def _get_store():
    global _store, _store_error
    if _store is not None:
        return _store

    with _store_lock:
        if _store is not None:
            return _store

        registry_path = FEATURE_REPO_PATH / "data" / "registry.db"
        if not registry_path.exists():
            _store_error = f"Feast registry not found at {registry_path}"
            raise RuntimeError(_store_error)

        try:
            from feast import FeatureStore

            _store = FeatureStore(repo_path=str(FEATURE_REPO_PATH))
            _store_error = None
            return _store
        except Exception as exc:
            _store_error = str(exc)
            raise RuntimeError(f"Feast FeatureStore unavailable: {_store_error}") from exc


def get_feast_status():
    registry_path = FEATURE_REPO_PATH / "data" / "registry.db"
    return {
        "initialized": _store is not None,
        "repo_path": str(FEATURE_REPO_PATH),
        "registry_exists": registry_path.exists(),
        "error": _store_error,
    }


def fetch_customer_features(customer_id: str):
    store = _get_store()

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
