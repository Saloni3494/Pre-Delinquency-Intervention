def apply_threshold(risk_score: float):

    if risk_score > 0.80:
        return "Immediate Intervention"

    elif risk_score > 0.60:
        return "Monitor & Soft Reminder"

    else:
        return "Low Risk"
