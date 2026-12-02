
import warnings
warnings.filterwarnings("ignore")

from pathlib import Path

import pandas as pd
import joblib

from sklearn.model_selection import (
    train_test_split,
    GridSearchCV,
    StratifiedKFold
)

from sklearn.preprocessing import (
    StandardScaler,
    OneHotEncoder,
    LabelEncoder
)

from sklearn.impute import SimpleImputer
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline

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
    confusion_matrix
)

# =====================================================
# 1. PATHS AND DATASET
# =====================================================

BASE_DIR = Path(__file__).resolve().parent

DATASET_PATH = BASE_DIR / "CVD Dataset (2).csv"
OUTPUT_DIR = BASE_DIR / "CVD_Results_No_Score"

OUTPUT_DIR.mkdir(exist_ok=True)

df = pd.read_csv(DATASET_PATH)

print("Dataset loaded successfully!")
print("Original dataset shape:", df.shape)

# =====================================================
# 2. DATA CLEANING
# =====================================================

df.columns = df.columns.str.strip()

df = df.drop_duplicates()

TARGET = "CVD Risk Level"

if TARGET not in df.columns:
    raise ValueError(f"Target column '{TARGET}' not found.")

# Clean target labels
df[TARGET] = (
    df[TARGET]
    .astype("string")
    .str.strip()
    .str.upper()
)

df = df.dropna(subset=[TARGET])
df = df[df[TARGET] != ""]

# =====================================================
# 3. PROCESS BLOOD PRESSURE
# =====================================================

# Extract systolic and diastolic values from BP
# Example: 120/80

if "Blood Pressure (mmHg)" in df.columns:

    bp = df["Blood Pressure (mmHg)"].astype(str).str.extract(
        r"^\s*(\d+(?:\.\d+)?)\s*/\s*(\d+(?:\.\d+)?)\s*$"
    )

    parsed_systolic = pd.to_numeric(
        bp[0], errors="coerce"
    )

    parsed_diastolic = pd.to_numeric(
        bp[1], errors="coerce"
    )

    if "Systolic BP" not in df.columns:
        df["Systolic BP"] = parsed_systolic
    else:
        df["Systolic BP"] = pd.to_numeric(
            df["Systolic BP"], errors="coerce"
        ).fillna(parsed_systolic)

    if "Diastolic BP" not in df.columns:
        df["Diastolic BP"] = parsed_diastolic
    else:
        df["Diastolic BP"] = pd.to_numeric(
            df["Diastolic BP"], errors="coerce"
        ).fillna(parsed_diastolic)

# =====================================================
# 4. SELECT INPUT FEATURES
# =====================================================

# CVD Risk Score is deliberately NOT included.
# Derived variables are also excluded.

numerical_features = [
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

# Retain only columns available in the dataset
numerical_features = [
    col for col in numerical_features if col in df.columns
]

categorical_features = [
    col for col in categorical_features if col in df.columns
]

features = numerical_features + categorical_features

if not features:
    raise ValueError("No valid input features found.")

X = df[features].copy()
y = df[TARGET].copy()

print("\nFeatures being used:")
for feature in features:
    print("-", feature)

print("\nCVD Risk Score included: NO")

# =====================================================
# 5. PREPROCESSING
# =====================================================

numeric_transformer = Pipeline(steps=[
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler())
])

categorical_transformer = Pipeline(steps=[
    ("imputer", SimpleImputer(strategy="most_frequent")),
    ("encoder", OneHotEncoder(handle_unknown="ignore"))
])

preprocessor = ColumnTransformer(
    transformers=[
        ("numeric", numeric_transformer, numerical_features),
        ("categorical", categorical_transformer, categorical_features)
    ]
)

# Encode target labels for XGBoost compatibility
label_encoder = LabelEncoder()
y_encoded = label_encoder.fit_transform(y)

print("\nTarget classes:", list(label_encoder.classes_))

# =====================================================
# 6. TRAIN-TEST SPLIT
# =====================================================

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y_encoded,
    test_size=0.20,
    random_state=42,
    stratify=y_encoded
)

print("\nTraining records:", len(X_train))
print("Testing records:", len(X_test))

# =====================================================
# 7. DEFINE MACHINE LEARNING MODELS
# =====================================================

models = {

    "SVM": (
        SVC(class_weight="balanced"),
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
        LogisticRegression(
            max_iter=3000,
            class_weight="balanced"
        ),
        {
            "classifier__C": [0.01, 0.1, 1, 10, 100]
        }
    ),

    "Decision Tree": (
        DecisionTreeClassifier(
            class_weight="balanced",
            random_state=42
        ),
        {
            "classifier__max_depth": [3, 5, 7, 10, None],
            "classifier__min_samples_split": [2, 5, 10],
            "classifier__min_samples_leaf": [1, 2, 5],
            "classifier__criterion": ["gini", "entropy"]
        }
    ),

    "Random Forest": (
        RandomForestClassifier(
            class_weight="balanced",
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

# =====================================================
# 8. ADD XGBOOST
# =====================================================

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

    print("\nXGBoost successfully imported.")

except ImportError:
    print("\nXGBoost not installed. Skipping XGBoost.")

# =====================================================
# 9. HYPERPARAMETER TUNING AND MODEL TRAINING
# =====================================================

cv = StratifiedKFold(
    n_splits=5,
    shuffle=True,
    random_state=42
)

results = []
best_models = {}

for name, (model, param_grid) in models.items():

    print("\n" + "=" * 65)
    print("TRAINING:", name)
    print("=" * 65)

    pipeline = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("classifier", model)
    ])

    grid_search = GridSearchCV(
        estimator=pipeline,
        param_grid=param_grid,
        scoring={
            "accuracy": "accuracy",
            "macro_f1": "f1_macro"
        },
        refit="macro_f1",
        cv=cv,
        n_jobs=-1,
        verbose=1
    )

    grid_search.fit(X_train, y_train)

    best_model = grid_search.best_estimator_
    best_models[name] = best_model

    # Test predictions
    y_pred = best_model.predict(X_test)

    # Performance metrics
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

    cv_accuracy = grid_search.cv_results_[
        "mean_test_accuracy"
    ][grid_search.best_index_]

    cv_macro_f1 = grid_search.best_score_

    results.append({
        "Algorithm": name,
        "Accuracy (%)": accuracy * 100,
        "Precision (%)": precision * 100,
        "Recall (%)": recall * 100,
        "Weighted F1 (%)": weighted_f1 * 100,
        "Macro F1 (%)": macro_f1 * 100,
        "Balanced Accuracy (%)": balanced_acc * 100,
        "CV Accuracy (%)": cv_accuracy * 100,
        "CV Macro F1 (%)": cv_macro_f1 * 100
    })

    print("\nBest Parameters:")
    print(grid_search.best_params_)

    print(f"\nTest Accuracy: {accuracy * 100:.2f}%")
    print(f"CV Accuracy: {cv_accuracy * 100:.2f}%")
    print(f"Test Macro F1: {macro_f1 * 100:.2f}%")

    # Save confusion matrix
    cm = confusion_matrix(
        y_test,
        y_pred,
        labels=range(len(label_encoder.classes_))
    )

    cm_df = pd.DataFrame(
        cm,
        index=label_encoder.classes_,
        columns=label_encoder.classes_
    )

    safe_name = name.lower().replace(" ", "_")

    cm_df.to_csv(
        OUTPUT_DIR / f"{safe_name}_confusion_matrix.csv"
    )

    # Save class-wise report
    report = classification_report(
        y_test,
        y_pred,
        labels=range(len(label_encoder.classes_)),
        target_names=label_encoder.classes_,
        output_dict=True,
        zero_division=0
    )

    pd.DataFrame(report).transpose().to_csv(
        OUTPUT_DIR / f"{safe_name}_classwise_report.csv"
    )

# =====================================================
# 10. FINAL COMPARISON
# =====================================================

results_df = pd.DataFrame(results)

results_df = results_df.sort_values(
    by="Accuracy (%)",
    ascending=False
)

print("\n" + "=" * 85)
print("FINAL MODEL COMPARISON - WITHOUT CVD RISK SCORE")
print("=" * 85)

print(results_df.round(2).to_string(index=False))

results_df.to_csv(
    OUTPUT_DIR / "model_comparison_no_cvd_score.csv",
    index=False
)

# =====================================================
# 11. BEST MODEL BY TEST ACCURACY
# =====================================================

best_result = results_df.iloc[0]

best_name = best_result["Algorithm"]

print("\n" + "=" * 65)
print("BEST MODEL BY TEST ACCURACY")
print("=" * 65)

print("Algorithm:", best_name)
print(f"Accuracy: {best_result['Accuracy (%)']:.2f}%")

# Save the highest-accuracy model
joblib.dump(
    best_models[best_name],
    OUTPUT_DIR / "best_cvd_model_no_score.pkl"
)

joblib.dump(
    label_encoder,
    OUTPUT_DIR / "label_encoder_no_score.pkl"
)

print("\nBest model saved successfully.")

# =====================================================
# 12. FINAL CLASSIFICATION REPORT
# =====================================================

best_model = best_models[best_name]

final_predictions = best_model.predict(X_test)

print("\nFinal Classification Report:")
print(
    classification_report(
        y_test,
        final_predictions,
        labels=range(len(label_encoder.classes_)),
        target_names=label_encoder.classes_,
        zero_division=0
    )
)

print("\nAll results saved in:", OUTPUT_DIR)
