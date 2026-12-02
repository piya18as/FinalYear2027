# ================================================================
# CVD RISK LEVEL PREDICTION USING SMOTENC
# Algorithms: SVM, KNN, Logistic Regression, Decision Tree,
#             Random Forest and XGBoost (optional)
# Target: CVD Risk Level
# CVD Risk Score: EXCLUDED
# Resampling: SMOTENC (training folds only)
# Hyperparameter tuning: GridSearchCV with 5-fold Stratified CV
# ================================================================

import warnings
import joblib
import pandas as pd
import matplotlib.pyplot as plt

from pathlib import Path
from collections import Counter

from sklearn.preprocessing import LabelEncoder, StandardScaler, OneHotEncoder, OrdinalEncoder
from sklearn.model_selection import train_test_split, GridSearchCV, StratifiedKFold
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer

from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    balanced_accuracy_score,
    classification_report,
    confusion_matrix,
    ConfusionMatrixDisplay
)

from imblearn.over_sampling import SMOTENC
from imblearn.pipeline import Pipeline as ImbPipeline

warnings.filterwarnings("ignore")


# ================================================================
# 1. LOAD DATASET
# ================================================================

BASE_DIR = Path(__file__).resolve().parent

# Accept either filename, since downloaded copies may have (2)(2).
possible_paths = [
    BASE_DIR / "CVD Dataset (2).csv",
    BASE_DIR / "CVD Dataset (2)(2).csv"
]

DATA_PATH = next((path for path in possible_paths if path.exists()), None)

if DATA_PATH is None:
    raise FileNotFoundError(
        "Dataset not found. Place 'CVD Dataset (2).csv' or "
        "'CVD Dataset (2)(2).csv' in the same folder as this script."
    )

OUTPUT_DIR = BASE_DIR / "CVD_Results_SMOTENC"
OUTPUT_DIR.mkdir(exist_ok=True)

df = pd.read_csv(DATA_PATH)

print("\n========================================")
print("       CVD DATASET INFORMATION")
print("========================================")
print("Dataset:", DATA_PATH.name)
print("Dataset Shape:", df.shape)
print("\nMissing Values:")
print(df.isnull().sum())


# ================================================================
# 2. DATA CLEANING
# ================================================================

df = df.drop_duplicates().copy()
df = df.dropna(subset=["CVD Risk Level"]).copy()

df["CVD Risk Level"] = (
    df["CVD Risk Level"].astype(str).str.strip().str.upper()
)

print("\nOriginal Target Class Distribution:")
print(df["CVD Risk Level"].value_counts())


# ================================================================
# 3. BLOOD PRESSURE PROCESSING
# ================================================================

bp = df["Blood Pressure (mmHg)"].astype(str).str.extract(
    r"^\s*(\d+(?:\.\d+)?)\s*/\s*(\d+(?:\.\d+)?)\s*$"
)

parsed_systolic = pd.to_numeric(bp[0], errors="coerce")
parsed_diastolic = pd.to_numeric(bp[1], errors="coerce")

df["Systolic BP"] = pd.to_numeric(
    df["Systolic BP"], errors="coerce"
).fillna(parsed_systolic)

df["Diastolic BP"] = pd.to_numeric(
    df["Diastolic BP"], errors="coerce"
).fillna(parsed_diastolic)


# ================================================================
# 4. FEATURE SELECTION
# ================================================================

# CVD Risk Score is deliberately excluded.
# Derived/redundant features are also excluded in this experiment.

features = [
    "Sex",
    "Age",
    "Weight (kg)",
    "Height (m)",
    "Abdominal Circumference (cm)",
    "Systolic BP",
    "Diastolic BP",
    "Total Cholesterol (mg/dL)",
    "HDL (mg/dL)",
    "Fasting Blood Sugar (mg/dL)",
    "Smoking Status",
    "Diabetes Status",
    "Physical Activity Level",
    "Family History of CVD"
]

target = "CVD Risk Level"

missing_columns = [
    col for col in features + [target, "Blood Pressure (mmHg)"]
    if col not in df.columns
]

if missing_columns:
    raise ValueError(
        f"Missing required columns in dataset: {missing_columns}"
    )

X = df[features].copy()
y = df[target].copy()


# ================================================================
# 5. IDENTIFY NUMERICAL AND CATEGORICAL FEATURES
# ================================================================

numeric_features = [
    "Age",
    "Weight (kg)",
    "Height (m)",
    "Abdominal Circumference (cm)",
    "Systolic BP",
    "Diastolic BP",
    "Total Cholesterol (mg/dL)",
    "HDL (mg/dL)",
    "Fasting Blood Sugar (mg/dL)"
]

categorical_features = [
    "Sex",
    "Smoking Status",
    "Diabetes Status",
    "Physical Activity Level",
    "Family History of CVD"
]

for col in numeric_features:
    X[col] = pd.to_numeric(X[col], errors="coerce")

for col in categorical_features:
    X[col] = (
        X[col].astype("string").str.strip().str.upper()
    )


# ================================================================
# 6. ENCODE TARGET LABELS
# ================================================================

label_encoder = LabelEncoder()
y_encoded = label_encoder.fit_transform(y)

class_labels = ["LOW", "INTERMEDIARY", "HIGH"]

if set(label_encoder.classes_) != set(class_labels):
    raise ValueError(
        f"Unexpected target classes: {label_encoder.classes_}"
    )

print("\nEncoded Target Classes:")
for index, label in enumerate(label_encoder.classes_):
    print(f"{label} = {index}")


# ================================================================
# 7. TRAIN-TEST SPLIT
# ================================================================

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y_encoded,
    test_size=0.20,
    random_state=42,
    stratify=y_encoded
)

print("\n========================================")
print("          TRAIN-TEST SPLIT")
print("========================================")
print("Training Samples:", len(X_train))
print("Testing Samples:", len(X_test))

print("\nTraining Class Distribution BEFORE SMOTENC:")
print(
    pd.Series(label_encoder.inverse_transform(y_train))
    .value_counts()
)


# ================================================================
# 8. PREPROCESSING + SMOTENC PIPELINE
# ================================================================

# Step A: Impute and scale numerical columns.
numeric_transformer = Pipeline(steps=[
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler())
])

# Step B: Impute and ordinal-encode categorical columns.
# SMOTENC needs categorical columns represented as integer codes.
categorical_transformer = Pipeline(steps=[
    ("imputer", SimpleImputer(strategy="most_frequent")),
    ("ordinal_encoder", OrdinalEncoder(
        handle_unknown="use_encoded_value",
        unknown_value=-1
    ))
])

# The transformed columns are arranged as:
# [all numerical columns] followed by [all categorical columns].
preprocessor_before_smote = ColumnTransformer(
    transformers=[
        ("num", numeric_transformer, numeric_features),
        ("cat", categorical_transformer, categorical_features)
    ],
    remainder="drop",
    sparse_threshold=0
)

# Categorical column positions in the transformed matrix.
categorical_indices = list(
    range(
        len(numeric_features),
        len(numeric_features) + len(categorical_features)
    )
)

# After SMOTENC, one-hot encode the categorical columns.
# Numerical columns are passed through unchanged.
preprocessor_after_smote = ColumnTransformer(
    transformers=[
        ("num", "passthrough", list(range(len(numeric_features)))),
        ("cat", OneHotEncoder(handle_unknown="ignore"), categorical_indices)
    ],
    remainder="drop"
)


def create_model_pipeline(classifier):
    """
    Build a pipeline in this order:
    1. Imputation and numerical scaling / categorical ordinal encoding
    2. SMOTENC resampling
    3. One-hot encoding of categorical columns
    4. Classifier

    ImbPipeline ensures SMOTENC is applied only to each training fold.
    """

    return ImbPipeline(steps=[
        ("preprocessor", preprocessor_before_smote),
        ("smote", SMOTENC(
            categorical_features=categorical_indices,
            sampling_strategy="not majority",
            random_state=42,
            k_neighbors=5
        )),
        ("postprocessor", preprocessor_after_smote),
        ("classifier", classifier)
    ])


# ================================================================
# 9. DEFINE MODELS AND PARAMETER GRIDS
# ================================================================

# Do not combine SMOTE with class_weight='balanced' here by default.
# SMOTENC already balances the training classes; using both can
# overcompensate for the minority classes.

models = {
    "SVM": (
        SVC(),
        {
            "classifier__C": [0.1, 1, 10, 100],
            "classifier__kernel": ["linear", "rbf"],
            "classifier__gamma": ["scale", "auto"]
        }
    ),

    "KNN": (
        KNeighborsClassifier(),
        {
            "classifier__n_neighbors": [3, 5, 7, 9, 11],
            "classifier__weights": ["uniform", "distance"],
            "classifier__p": [1, 2]
        }
    ),

    "Logistic Regression": (
        LogisticRegression(max_iter=3000),
        {
            "classifier__C": [0.01, 0.1, 1, 10, 100]
        }
    ),

    "Decision Tree": (
        DecisionTreeClassifier(random_state=42),
        {
            "classifier__max_depth": [3, 5, 7, 10, None],
            "classifier__min_samples_split": [2, 5, 10],
            "classifier__min_samples_leaf": [1, 2, 5],
            "classifier__criterion": ["gini", "entropy"]
        }
    ),

    "Random Forest": (
        RandomForestClassifier(
            random_state=42,
            n_jobs=1
        ),
        {
            "classifier__n_estimators": [100, 200],
            "classifier__max_depth": [5, 10, 15, None],
            "classifier__min_samples_split": [2, 5],
            "classifier__min_samples_leaf": [1, 2]
        }
    )
}


# ================================================================
# 10. ADD XGBOOST IF INSTALLED
# ================================================================

try:
    from xgboost import XGBClassifier

    models["XGBoost"] = (
        XGBClassifier(
            objective="multi:softprob",
            eval_metric="mlogloss",
            random_state=42,
            n_jobs=1
        ),
        {
            "classifier__n_estimators": [100, 200],
            "classifier__max_depth": [3, 5],
            "classifier__learning_rate": [0.03, 0.1],
            "classifier__subsample": [0.8, 1.0]
        }
    )

    print("\nXGBoost is available.")

except ImportError:
    print("\nXGBoost is not installed. Skipping XGBoost.")


# ================================================================
# 11. CROSS-VALIDATION SETUP
# ================================================================

cv = StratifiedKFold(
    n_splits=5,
    shuffle=True,
    random_state=42
)

scoring = {
    "accuracy": "accuracy",
    "precision_weighted": "precision_weighted",
    "recall_weighted": "recall_weighted",
    "f1_weighted": "f1_weighted",
    "f1_macro": "f1_macro",
    "balanced_accuracy": "balanced_accuracy"
}

results = []
best_models = {}


# ================================================================
# 12. HYPERPARAMETER TUNING AND MODEL TRAINING
# ================================================================

for model_name, (classifier, param_grid) in models.items():

    print("\n")
    print("=" * 65)
    print("TRAINING MODEL WITH SMOTENC:", model_name.upper())
    print("=" * 65)

    pipeline = create_model_pipeline(classifier)

    grid_search = GridSearchCV(
        estimator=pipeline,
        param_grid=param_grid,
        scoring=scoring,
        refit="f1_macro",
        cv=cv,
        n_jobs=-1,
        verbose=1,
        return_train_score=False
    )

    # SMOTENC is applied only within the training portion of each CV fold.
    grid_search.fit(X_train, y_train)

    best_model = grid_search.best_estimator_
    best_models[model_name] = best_model

    # Predict on the untouched, original test set.
    y_pred = best_model.predict(X_test)

    y_test_labels = label_encoder.inverse_transform(y_test)
    y_pred_labels = label_encoder.inverse_transform(y_pred)

    # Performance metrics.
    accuracy = accuracy_score(y_test, y_pred)

    precision = precision_score(
        y_test, y_pred, average="weighted", zero_division=0
    )

    recall = recall_score(
        y_test, y_pred, average="weighted", zero_division=0
    )

    weighted_f1 = f1_score(
        y_test, y_pred, average="weighted", zero_division=0
    )

    macro_f1 = f1_score(
        y_test, y_pred, average="macro", zero_division=0
    )

    balanced_acc = balanced_accuracy_score(y_test, y_pred)

    best_index = grid_search.best_index_

    cv_accuracy = grid_search.cv_results_[
        "mean_test_accuracy"
    ][best_index]

    cv_macro_f1 = grid_search.cv_results_[
        "mean_test_f1_macro"
    ][best_index]

    results.append({
        "Algorithm": model_name,
        "Accuracy (%)": round(accuracy * 100, 2),
        "Precision (%)": round(precision * 100, 2),
        "Recall (%)": round(recall * 100, 2),
        "Weighted F1 (%)": round(weighted_f1 * 100, 2),
        "Macro F1 (%)": round(macro_f1 * 100, 2),
        "Balanced Accuracy (%)": round(balanced_acc * 100, 2),
        "CV Accuracy (%)": round(cv_accuracy * 100, 2),
        "CV Macro F1 (%)": round(cv_macro_f1 * 100, 2)
    })

    print("\nBest Parameters:")
    print(grid_search.best_params_)

    print(f"\nAccuracy: {accuracy * 100:.2f}%")
    print(f"Precision: {precision * 100:.2f}%")
    print(f"Recall: {recall * 100:.2f}%")
    print(f"Weighted F1: {weighted_f1 * 100:.2f}%")
    print(f"Macro F1: {macro_f1 * 100:.2f}%")
    print(f"Balanced Accuracy: {balanced_acc * 100:.2f}%")
    print(f"CV Accuracy: {cv_accuracy * 100:.2f}%")
    print(f"CV Macro F1: {cv_macro_f1 * 100:.2f}%")

    print("\nClassification Report:")
    print(classification_report(
        y_test_labels,
        y_pred_labels,
        labels=class_labels,
        zero_division=0
    ))

    # Confusion matrix.
    cm = confusion_matrix(
        y_test_labels,
        y_pred_labels,
        labels=class_labels
    )

    disp = ConfusionMatrixDisplay(
        confusion_matrix=cm,
        display_labels=class_labels
    )

    fig, ax = plt.subplots(figsize=(7, 5))
    disp.plot(ax=ax, cmap="Blues", values_format="d")
    plt.title(f"{model_name} - SMOTENC Confusion Matrix")
    plt.tight_layout()

    safe_name = model_name.lower().replace(" ", "_")

    plt.savefig(
        OUTPUT_DIR / f"{safe_name}_smotenc_confusion_matrix.png",
        dpi=300
    )
    plt.close()

    print(f"\n{model_name} evaluation completed.")


# ================================================================
# 13. FINAL MODEL COMPARISON
# ================================================================

results_df = pd.DataFrame(results)

# Select/rank models using cross-validation Macro F1.
results_df = results_df.sort_values(
    by="CV Macro F1 (%)",
    ascending=False
).reset_index(drop=True)

print("\n")
print("=" * 115)
print("             FINAL MODEL COMPARISON - WITH SMOTENC")
print("=" * 115)
print(results_df.round(2).to_string(index=False))

results_df.to_csv(
    OUTPUT_DIR / "CVD_Model_Comparison_SMOTENC.csv",
    index=False
)


# ================================================================
# 14. MODEL COMPARISON GRAPH
# ================================================================

plot_df = results_df.set_index("Algorithm")[
    [
        "Accuracy (%)",
        "Macro F1 (%)",
        "Balanced Accuracy (%)"
    ]
]

plot_df.plot(kind="bar", figsize=(12, 6))

plt.title("CVD Classification - Model Comparison with SMOTENC")
plt.ylabel("Score (%)")
plt.xlabel("Algorithm")
plt.ylim(0, 100)
plt.xticks(rotation=30, ha="right")
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "SMOTENC_Model_Comparison.png",
    dpi=300
)
plt.close()


# ================================================================
# 15. SAVE BEST MODEL
# ================================================================

# The best model is selected by cross-validation Macro F1,
# matching the model-selection criterion used in GridSearchCV.

best_algorithm = results_df.iloc[0]["Algorithm"]
best_model = best_models[best_algorithm]

joblib.dump(
    best_model,
    OUTPUT_DIR / "best_cvd_model_smotenc.pkl"
)

joblib.dump(
    label_encoder,
    OUTPUT_DIR / "cvd_label_encoder_smotenc.pkl"
)

print("\n")
print("=" * 65)
print("              FINAL MODEL SELECTION")
print("=" * 65)

print("Best Algorithm (CV Macro F1):", best_algorithm)
print(
    "Test Accuracy:",
    results_df.iloc[0]["Accuracy (%)"],
    "%"
)
print(
    "Test Macro F1:",
    results_df.iloc[0]["Macro F1 (%)"],
    "%"
)
print(
    "Cross Validation Macro F1:",
    results_df.iloc[0]["CV Macro F1 (%)"],
    "%"
)

print("\nBest SMOTENC model saved successfully!")
print("Model:", OUTPUT_DIR / "best_cvd_model_smotenc.pkl")
print("Label Encoder:", OUTPUT_DIR / "cvd_label_encoder_smotenc.pkl")
print("\nAll results saved inside:", OUTPUT_DIR)
print("=" * 65)
