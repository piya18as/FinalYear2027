"""SHAP-based explainability utilities for tree/pipeline ML models."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
import shap


def _clean_feature_name(raw_name: str) -> str:
    """Convert ColumnTransformer output names into readable labels."""
    if raw_name.startswith("numeric__"):
        return raw_name.removeprefix("numeric__")
    if raw_name.startswith("categorical__"):
        return raw_name.removeprefix("categorical__")
    return raw_name


def explain_pipeline_prediction(
    pipeline: Any,
    input_df: pd.DataFrame,
    predicted_class_index: int,
    top_k: int = 5,
) -> dict[str, Any]:
    """Compute top SHAP feature contributions for a single-row prediction.

    Returns a JSON-serializable dictionary with top positive/negative drivers.
    Falls back gracefully if SHAP cannot run on the underlying estimator.
    """
    try:
        preprocessor = pipeline.named_steps["preprocessor"]
        classifier = pipeline.named_steps["classifier"]

        transformed = preprocessor.transform(input_df)
        if hasattr(transformed, "toarray"):
            transformed = transformed.toarray()

        feature_names = [
            _clean_feature_name(name)
            for name in preprocessor.get_feature_names_out()
        ]

        explainer = shap.TreeExplainer(classifier)
        shap_values = explainer.shap_values(transformed)

        # Handle both list-of-arrays (older SHAP) and 3D ndarray (newer SHAP)
        if isinstance(shap_values, list):
            row_shap = np.asarray(shap_values[predicted_class_index][0], dtype=float)
        else:
            arr = np.asarray(shap_values, dtype=float)
            if arr.ndim == 3:
                row_shap = arr[0, :, predicted_class_index]
            elif arr.ndim == 2:
                row_shap = arr[0]
            else:
                row_shap = arr.ravel()

        contributions = []
        for idx, name in enumerate(feature_names):
            impact = float(row_shap[idx])
            contributions.append(
                {
                    "feature": name,
                    "impact": round(impact, 4),
                    "direction": "increases_risk" if impact >= 0 else "decreases_risk",
                }
            )

        contributions.sort(key=lambda item: abs(item["impact"]), reverse=True)

        return {
            "method": "SHAP TreeExplainer",
            "top_features": contributions[:top_k],
        }
    except Exception as exc:
        return {
            "method": "unavailable",
            "reason": str(exc),
            "top_features": [],
        }
