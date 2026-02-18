# TODO - Fix Kafka Integration for Alert Management

## Task
Fix the Alert Management page to fetch real-time transactions from Kafka instead of simulating data.

## Plan
1. [ ] Modify `backend/inference_service/main.py` to add Kafka consumer as a background task
2. [ ] Test the changes

## Implementation Details
- Add a Kafka consumer background task that starts when FastAPI starts
- The consumer will read from Kafka topic "pre_delinquency.transaction_stream"
- Push transactions and alerts to FastAPI endpoints for real-time updates
