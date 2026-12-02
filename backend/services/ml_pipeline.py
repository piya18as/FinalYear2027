"""ML model loading, preprocessing, and prediction pipeline for NIVORIX."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

from explainability.shap_explainer import explain_pipeline_prediction

# Project root: .../FinalYrProject
PROJECT_ROOT = Path(__file__).resolve().parents[2]
CVD_MODEL_DIR = PROJECT_ROOT / "ML" / "CVD_Results_No_Score"
CVD_MODEL_PATH = CVD_MODEL_DIR / "best_cvd_model_no_score.pkl"
CVD_ENCODER_PATH = CVD_MODEL_DIR / "label_encoder_no_score.pkl"

CVD_FEATURE_COLUMNS = [
    "Age",
    "Weight (kg)",
    "Height (m)",
    "Abdominal Circumference (cm)",
    "Systolic BP",
    "Diastolic BP",
    "Total Cholesterol (mg/dL)",
    "HDL (mg/dL)",
    "Fasting Blood Sugar (mg/dL)",
    "Sex",
    "Smoking Status",
    "Diabetes Status",
    "Physical Activity Level",
    "Family History of CVD",
]

_ACTIVITY_MAP = {
    "low": "Low",
    "moderate": "Moderate",
    "high": "High",
}


def parse_blood_pressure(bp_value: str) -> tuple[float, float]:
    """Parse 'systolic/diastolic' blood pressure string into numeric floats."""
    systolic_str, diastolic_str = bp_value.split("/")
    return float(systolic_str.strip()), float(diastolic_str.strip())


def build_cvd_dataframe(payload: dict[str, Any]) -> pd.DataFrame:
    """Transform API assessment payload into the 14-column DataFrame expected by the CVD pipeline."""
    systolic_bp, diastolic_bp = parse_blood_pressure(payload["blood_pressure"])

    raw_activity = str(payload.get("physical_activity", "")).strip().lower()
    activity = _ACTIVITY_MAP.get(raw_activity, payload.get("physical_activity"))

    def _optional_float(value: Any) -> float:
        return float(value) if value is not None else np.nan

    row = {
        "Age": _optional_float(payload.get("age")),
        "Weight (kg)": float(payload["weight"]),
        "Height (m)": float(payload["height"]),
        "Abdominal Circumference (cm)": float(payload["abdominal_circumference"]),
        "Systolic BP": systolic_bp,
        "Diastolic BP": diastolic_bp,
        "Total Cholesterol (mg/dL)": _optional_float(payload.get("total_cholesterol")),
        "HDL (mg/dL)": _optional_float(payload.get("hdl")),
        "Fasting Blood Sugar (mg/dL)": _optional_float(payload.get("fasting_blood_sugar")),
        "Sex": str(payload["sex"]).strip().upper(),
        "Smoking Status": str(payload["smoking_status"]).strip().upper(),
        "Diabetes Status": str(payload["diabetes"]).strip().upper(),
        "Physical Activity Level": activity,
        "Family History of CVD": str(payload["family_history_cvd"]).strip().upper(),
    }

    return pd.DataFrame([row], columns=CVD_FEATURE_COLUMNS)


class CVDModelService:
    """Singleton-friendly service wrapping the trained CVD pipeline and label encoder."""

    def __init__(
        self,
        model_path: Path = CVD_MODEL_PATH,
        encoder_path: Path = CVD_ENCODER_PATH,
    ) -> None:
        self.model_path = model_path
        self.encoder_path = encoder_path
        self.pipeline: Any = None
        self.label_encoder: Any = None

    def load(self) -> None:
        """Load the serialized scikit-learn Pipeline and LabelEncoder from disk."""
        if not self.model_path.exists():
            raise FileNotFoundError(f"CVD model not found at {self.model_path}")
        if not self.encoder_path.exists():
            raise FileNotFoundError(f"CVD label encoder not found at {self.encoder_path}")

        self.pipeline = joblib.load(self.model_path)
        self.label_encoder = joblib.load(self.encoder_path)

    @property
    def is_loaded(self) -> bool:
        return self.pipeline is not None and self.label_encoder is not None

    def predict(self, payload: dict[str, Any]) -> dict[str, Any]:
        """Run preprocessing, risk classification, probability scoring, and SHAP explanation."""
        if not self.is_loaded:
            self.load()

        input_df = build_cvd_dataframe(payload)
        encoded_pred = int(self.pipeline.predict(input_df)[0])
        predicted_label = str(self.label_encoder.inverse_transform([encoded_pred])[0])

        probabilities = self.pipeline.predict_proba(input_df)[0]
        class_labels = [str(label) for label in self.label_encoder.classes_]
        class_probabilities = {
            label: round(float(prob), 4)
            for label, prob in zip(class_labels, probabilities)
        }

        # Use probability of HIGH risk if present, otherwise the predicted class confidence
        high_prob = class_probabilities.get("HIGH")
        risk_probability = (
            high_prob if high_prob is not None else round(float(probabilities[encoded_pred]), 4)
        )

        explanation = explain_pipeline_prediction(
            pipeline=self.pipeline,
            input_df=input_df,
            predicted_class_index=encoded_pred,
        )

        missing_optional = [
            field
            for field in ("age", "total_cholesterol", "hdl", "fasting_blood_sugar")
            if payload.get(field) is None
        ]

        return {
            "prediction": predicted_label,
            "risk_probability": risk_probability,
            "confidence": round(float(probabilities[encoded_pred]), 4),
            "class_probabilities": class_probabilities,
            "explanation": explanation,
            "imputed_fields": missing_optional,
            "model_name": type(self.pipeline.named_steps["classifier"]).__name__,
        }


cvd_model_service = CVDModelService()
