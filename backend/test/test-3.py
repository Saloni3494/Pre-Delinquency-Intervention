import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np

# ==============================
# Given Data
# ==============================

# Confusion Matrix Values
tn = 4457
fp = 35
fn = 84
tp = 424

# Metrics
accuracy = 0.9762
precision = 0.9237
recall = 0.8346
f1 = 0.8769
specificity = 0.9922

# Data Summary
total_samples = 5000
actual_pos = 508
actual_neg = 4492
pred_pos = 459
pred_neg = 4541

# ==============================
# 1️⃣ Confusion Matrix Heatmap
# ==============================

plt.figure()
cm = np.array([[tn, fp],
               [fn, tp]])

sns.heatmap(cm, annot=True, fmt='d')
plt.title("Confusion Matrix")
plt.xlabel("Predicted Label")
plt.ylabel("Actual Label")
plt.xticks([0.5, 1.5], ["Negative", "Positive"])
plt.yticks([0.5, 1.5], ["Negative", "Positive"])
plt.show()

# ==============================
# 2️⃣ Metrics Bar Chart
# ==============================

plt.figure()
metrics_names = ["Accuracy", "Precision", "Recall", "F1 Score", "Specificity"]
metrics_values = [accuracy, precision, recall, f1, specificity]

plt.bar(metrics_names, metrics_values)
plt.ylim(0, 1)
plt.title("Model Performance Metrics")
plt.ylabel("Score")
plt.xticks(rotation=45)
plt.show()

# ==============================
# 3️⃣ Actual vs Predicted Distribution
# ==============================

plt.figure()
labels = ["Actual Positive", "Actual Negative",
          "Predicted Positive", "Predicted Negative"]
values = [actual_pos, actual_neg, pred_pos, pred_neg]

plt.bar(labels, values)
plt.title("Actual vs Predicted Distribution")
plt.xticks(rotation=45)
plt.ylabel("Count")
plt.show()

# ==============================
# 4️⃣ Precision, Recall & Specificity Comparison
# ==============================

plt.figure()
comparison_labels = ["Precision", "Recall", "Specificity"]
comparison_values = [precision, recall, specificity]

plt.bar(comparison_labels, comparison_values)
plt.ylim(0, 1)
plt.title("Precision vs Recall vs Specificity")
plt.ylabel("Score")
plt.show()
