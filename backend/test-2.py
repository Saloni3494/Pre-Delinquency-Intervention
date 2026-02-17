import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

# Confusion matrix values
TN = 4457
FP = 35
FN = 84
TP = 424

# Create confusion matrix array
conf_matrix = np.array([
    [TN, FP],
    [FN, TP]
])

# Plot
plt.figure(figsize=(6, 5))
sns.heatmap(
    conf_matrix,
    annot=True,
    fmt="d",
    cmap="Blues",
    xticklabels=["Predicted Negative", "Predicted Positive"],
    yticklabels=["Actual Negative", "Actual Positive"]
)

plt.title("Confusion Matrix")
plt.ylabel("Actual Label")
plt.xlabel("Predicted Label")
plt.tight_layout()

plt.show()
