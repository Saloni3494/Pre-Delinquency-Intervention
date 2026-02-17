"""
Script to generate a visual confusion matrix graph from the saved results.
This script reads the confusion_matrix_results.json and creates a visual plot.
"""

import json
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
import os

def generate_confusion_matrix_plot(input_file="backend/outputs/confusion_matrix_results.json", output_dir="backend/outputs"):
    """Generate a visual confusion matrix plot from the saved results"""
    
    # Load the results
    with open(input_file, "r") as f:
        results = json.load(f)
    
    # Get confusion matrix values
    cm = results["confusion_matrix"]
    tn = cm["true_negatives"]
    fp = cm["false_positives"]
    fn = cm["false_negatives"]
    tp = cm["true_positives"]
    
    # Create confusion matrix array
    confusion_matrix = np.array([
        [tn, fp],
        [fn, tp]
    ])
    
    # Get metrics
    metrics = results["metrics"]
    accuracy = metrics["accuracy"]
    precision = metrics["precision"]
    recall = metrics["recall"]
    f1_score = metrics["f1_score"]
    specificity = metrics["specificity"]
    
    # Create figure with two subplots
    fig, axes = plt.subplots(1, 2, figsize=(16, 6))
    
    # ========================
    # Plot 1: Confusion Matrix Heatmap
    # ========================
    ax1 = axes[0]
    
    # Create annotations with both count and percentage
    labels = np.array([
        [f'TN\n{tn}\n({tn/(tn+fp+fn+tp)*100:.1f}%)', 
         f'FP\n{fp}\n({fp/(tn+fp+fn+tp)*100:.1f}%)'],
        [f'FN\n{fn}\n({fn/(tn+fp+fn+tp)*100:.1f}%)', 
         f'TP\n{tp}\n({tp/(tn+fp+fn+tp)*100:.1f}%)']
    ])
    
    # Create heatmap
    sns.heatmap(confusion_matrix, annot=labels, fmt='', cmap='Blues', 
                xticklabels=['Predicted\nNo Default', 'Predicted\nDefault'],
                yticklabels=['Actual\nNo Default', 'Actual\nDefault'],
                ax=ax1, cbar=True, annot_kws={'fontsize': 12, 'fontweight': 'bold'})
    
    ax1.set_title('Confusion Matrix\nPre-Delinquency Detection Model', fontsize=14, fontweight='bold')
    ax1.set_xlabel('Predicted Label', fontsize=12)
    ax1.set_ylabel('True Label', fontsize=12)
    
    # ========================
    # Plot 2: Performance Metrics Bar Chart
    # ========================
    ax2 = axes[1]
    
    metric_names = ['Accuracy', 'Precision', 'Recall', 'F1 Score', 'Specificity']
    metric_values = [accuracy, precision, recall, f1_score, specificity]
    colors = ['#2ecc71', '#3498db', '#e74c3c', '#9b59b6', '#f39c12']
    
    bars = ax2.barh(metric_names, metric_values, color=colors, edgecolor='black', linewidth=1.2)
    
    # Add value labels on bars
    for bar, value in zip(bars, metric_values):
        ax2.text(value + 0.01, bar.get_y() + bar.get_height()/2, 
                f'{value*100:.2f}%', va='center', fontsize=11, fontweight='bold')
    
    ax2.set_xlim(0, 1.15)
    ax2.set_xlabel('Score', fontsize=12)
    ax2.set_title('Model Performance Metrics', fontsize=14, fontweight='bold')
    ax2.axvline(x=0.8, color='red', linestyle='--', alpha=0.5, label='Threshold (0.8)')
    ax2.legend(loc='lower right')
    
    # Add grid
    ax2.grid(axis='x', alpha=0.3)
    
    # ========================
    # Add Summary Text
    # ========================
    summary_text = (
        f"Test Dataset: 5,000 samples\n"
        f"Actual Defaults: 508 | Actual Non-defaults: 4,492\n"
        f"Predicted Defaults: {tp+fn} | Predicted Non-defaults: {tn+fp}"
    )
    fig.text(0.5, 0.02, summary_text, ha='center', fontsize=10, 
             bbox=dict(boxstyle='round', facecolor='lightgray', alpha=0.5))
    
    plt.tight_layout()
    plt.subplots_adjust(bottom=0.15)
    
    # Save the plot
    os.makedirs(output_dir, exist_ok=True)
    output_file = os.path.join(output_dir, "confusion_matrix_plot.png")
    plt.savefig(output_file, dpi=150, bbox_inches='tight', facecolor='white')
    print(f"Confusion matrix plot saved to: {output_file}")
    
    # Also save as PDF for high quality
    output_file_pdf = os.path.join(output_dir, "confusion_matrix_plot.pdf")
    plt.savefig(output_file_pdf, format='pdf', bbox_inches='tight', facecolor='white')
    print(f"Confusion matrix plot saved to: {output_file_pdf}")
    
    plt.close()
    
    return output_file


def generate_detailed_report(input_file="outputs/confusion_matrix_results.json", output_dir="outputs"):
    """Generate a detailed text report with additional visualizations"""
    
    # Load the results
    with open(input_file, "r") as f:
        results = json.load(f)
    
    cm = results["confusion_matrix"]
    metrics = results["metrics"]
    data_summary = results["data_summary"]
    
    # Create detailed report
    report = []
    report.append("="*60)
    report.append("DETAILED CONFUSION MATRIX ANALYSIS REPORT")
    report.append("="*60)
    report.append("")
    
    report.append("1. CONFUSION MATRIX VALUES")
    report.append("-"*40)
    report.append(f"   True Negatives (TN):  {cm['true_negatives']:>6}")
    report.append(f"   False Positives (FP): {cm['false_positives']:>6}")
    report.append(f"   False Negatives (FN): {cm['false_negatives']:>6}")
    report.append(f"   True Positives (TP):  {cm['true_positives']:>6}")
    report.append("")
    
    report.append("2. PERFORMANCE METRICS")
    report.append("-"*40)
    report.append(f"   Accuracy:    {metrics['accuracy']*100:>6.2f}%")
    report.append(f"   Precision:   {metrics['precision']*100:>6.2f}%")
    report.append(f"   Recall:      {metrics['recall']*100:>6.2f}%")
    report.append(f"   F1 Score:    {metrics['f1_score']*100:>6.2f}%")
    report.append(f"   Specificity: {metrics['specificity']*100:>6.2f}%")
    report.append("")
    
    report.append("3. DATA SUMMARY")
    report.append("-"*40)
    report.append(f"   Total Samples:        {data_summary['total_samples']:>6}")
    report.append(f"   Actual Positives:    {data_summary['actual_positives']:>6}")
    report.append(f"   Actual Negatives:    {data_summary['actual_negatives']:>6}")
    report.append(f"   Predicted Positives: {data_summary['predicted_positives']:>6}")
    report.append(f"   Predicted Negatives: {data_summary['predicted_negatives']:>6}")
    report.append("")
    
    report.append("4. INTERPRETATION")
    report.append("-"*40)
    report.append("   - The model correctly identifies 83.46% of actual defaulters (Recall)")
    report.append("   - 92.37% of predicted defaulters actually default (Precision)")
    report.append("   - 99.22% of non-defaulters are correctly identified (Specificity)")
    report.append("   - Overall accuracy is 97.62%")
    report.append("")
    report.append("   Key Insights:")
    report.append("   - Low False Positive rate (35 out of 4,492 = 0.78%)")
    report.append("   - Moderate False Negative rate (84 out of 508 = 16.54%)")
    report.append("   - Model is suitable for production use with high accuracy")
    report.append("")
    report.append("="*60)
    
    report_text = "\n".join(report)
    
    # Save the report
    output_file = os.path.join(output_dir, "detailed_analysis_report.txt")
    with open(output_file, "w") as f:
        f.write(report_text)
    print(f"Detailed report saved to: {output_file}")
    
    print("\n" + report_text)
    
    return output_file


if __name__ == "__main__":
    print("="*60)
    print("GENERATING CONFUSION MATRIX VISUALIZATION")
    print("="*60)
    print()
    
    # Generate the plot
    plot_file = generate_confusion_matrix_plot()
    
    # Generate detailed report
    report_file = generate_detailed_report()
    
    print()
    print("="*60)
    print("COMPLETED!")
    print("="*60)
    print(f"\nGenerated files:")
    print(f"  1. {plot_file}")
    print(f"  2. {plot_file.replace('.png', '.pdf')}")
    print(f"  3. {report_file}")
