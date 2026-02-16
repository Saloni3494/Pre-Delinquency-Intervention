from customer_entity import customer
from feast import FeatureView, Field, FileSource
from feast.types import Float32, Int64, String
from datetime import timedelta

# ----------------------------
# TABULAR SOURCE
# ----------------------------

tabular_source = FileSource(
    path="data/tabular_features.parquet",
    timestamp_field="event_timestamp",
)

tabular_feature_view = FeatureView(
    name="customer_tabular_features",
    entities=[customer],
    ttl=timedelta(days=365),
    schema=[
        Field(name="age", dtype=Int64),
        Field(name="gender", dtype=Int64),
        Field(name="region", dtype=Int64),
        Field(name="income_group", dtype=Int64),
        Field(name="employment_type", dtype=Int64),
        Field(name="loan_type", dtype=Int64),
        Field(name="relationship_manager_flag", dtype=Int64),
        Field(name="income", dtype=Float32),
        Field(name="loan_amount", dtype=Float32),
        Field(name="emi_amount", dtype=Float32),
        Field(name="emi_to_income_ratio", dtype=Float32),
        Field(name="loan_to_income_ratio", dtype=Float32),
        Field(name="liquidity_buffer", dtype=Float32),
        Field(name="credit_utilization", dtype=Float32),
        Field(name="days_to_next_emi", dtype=Int64),
        Field(name="repo_rate", dtype=Float32),
        Field(name="inflation", dtype=Float32),
        Field(name="sector_layoff_index", dtype=Float32),
        Field(name="industry_distress_score", dtype=Float32),
        Field(name="previous_intervention_flag", dtype=Int64),
        Field(name="intervention_success_flag", dtype=Int64),
    ],
    source=tabular_source,
    online=True,
)

# ----------------------------
# SEQUENCE SOURCE
# ----------------------------

sequence_source = FileSource(
    path="data/sequence_features.parquet",
    timestamp_field="event_timestamp",
)

sequence_feature_view = FeatureView(
    name="customer_sequence_features",
    entities=[customer],
    ttl=timedelta(days=365),
    schema=[
        Field(name="sequence_json", dtype=String),
    ],
    source=sequence_source,
    online=True,
)
