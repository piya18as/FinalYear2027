import { useState } from 'react'
import PageLayout from '../layout/PageLayout'
import { useAuth } from '../../context/useAuth'
import { getErrorMessage } from '../../api/client'
import {
  Activity,
  AlertCircle,
  ClipboardCheck,
  Info,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react'

const initialValues = {
  age: '',
  sex: '',
  weight: '',
  height: '',
  bmi: '',
  pregnancyStatus: '',
  abdominalCircumference: '',
  bloodPressure: '',
  totalCholesterol: '',
  hdl: '',
  fastingBloodSugar: '',
  diabetes: '',
  smokingStatus: '',
  physicalActivity: '',
  familyHistoryCvd: '',
}

const YES_NO_OPTIONS = [
  { value: 'N', label: 'No (N)' },
  { value: 'Y', label: 'Yes (Y)' },
]

const ACTIVITY_OPTIONS = [
  { value: 'Low', label: 'Low' },
  { value: 'Moderate', label: 'Moderate' },
  { value: 'High', label: 'High' },
]

function computeBmi(weightValue, heightValue) {
  const weight = Number(weightValue)
  const height = Number(heightValue)
  if (weight > 0 && height > 0) {
    return (weight / (height * height)).toFixed(1)
  }
  return ''
}

function AssessmentForm({
  pageTitle,
  breadcrumb,
  heading,
  subtitle,
  icon: Icon,
  accent = 'teal',
  submitAssessment,
  fallbackError,
}) {
  const { user } = useAuth()
  const [values, setValues] = useState(initialValues)
  const [bmiEditedManually, setBmiEditedManually] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [apiResult, setApiResult] = useState(null)
  const [submittedValues, setSubmittedValues] = useState(null)

  const iconWrapperClass =
    accent === 'rose'
      ? 'bg-rose-100 text-rose-600'
      : 'bg-purple-50 text-purple-700'

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-800 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100'

  const handleChange = (event) => {
    const { name, value } = event.target

    if (name === 'bmi') {
      setBmiEditedManually(value !== '')
    }

    setValues((previous) => {
      const next = {
        ...previous,
        [name]: value,
      }

      if (name === 'sex' && value !== 'F') {
        next.pregnancyStatus = ''
      }

      if ((name === 'weight' || name === 'height') && !bmiEditedManually) {
        const autoBmi = computeBmi(next.weight, next.height)
        if (autoBmi) {
          next.bmi = autoBmi
        }
      }

      return next
    })

    setError('')
    setApiResult(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setApiResult(null)

    const payload = {
      user_id: user?.id || null,
      age: values.age !== '' ? Number(values.age) : null,
      sex: values.sex,
      weight: Number(values.weight),
      height: Number(values.height),
      bmi: Number(values.bmi),
      pregnancy_status: values.sex === 'F' ? values.pregnancyStatus : null,
      abdominal_circumference: Number(values.abdominalCircumference),
      blood_pressure: values.bloodPressure.trim(),
      total_cholesterol:
        values.totalCholesterol !== '' ? Number(values.totalCholesterol) : null,
      hdl: values.hdl !== '' ? Number(values.hdl) : null,
      fasting_blood_sugar:
        values.fastingBloodSugar !== ''
          ? Number(values.fastingBloodSugar)
          : null,
      diabetes: values.diabetes,
      smoking_status: values.smokingStatus,
      physical_activity: values.physicalActivity,
      family_history_cvd: values.familyHistoryCvd,
    }

    try {
      const response = await submitAssessment(payload)
      setSubmittedValues({ ...values })
      setApiResult(response)
    } catch (err) {
      setError(getErrorMessage(err, fallbackError))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(initialValues)
    setBmiEditedManually(false)
    setSubmittedValues(null)
    setApiResult(null)
    setError('')
  }

  const summaryItems = submittedValues
    ? [
        {
          label: 'Sex',
          value: submittedValues.sex === 'F' ? 'Female (F)' : 'Male (M)',
        },
        { label: 'Weight', value: `${submittedValues.weight} kg` },
        { label: 'Height', value: `${submittedValues.height} m` },
        { label: 'BMI', value: `${submittedValues.bmi} kg/m²` },
        ...(submittedValues.sex === 'F'
          ? [
              {
                label: 'Pregnancy Status',
                value:
                  submittedValues.pregnancyStatus === 'Y' ? 'Yes (Y)' : 'No (N)',
              },
            ]
          : []),
        {
          label: 'Abdominal Circumference',
          value: `${submittedValues.abdominalCircumference} cm`,
        },
        {
          label: 'Blood Pressure',
          value: `${submittedValues.bloodPressure.trim()} mmHg`,
        },
        {
          label: 'Diabetes',
          value: submittedValues.diabetes === 'Y' ? 'Yes (Y)' : 'No (N)',
        },
        {
          label: 'Smoking Status',
          value: submittedValues.smokingStatus === 'Y' ? 'Yes (Y)' : 'No (N)',
        },
        {
          label: 'Physical Activity',
          value: submittedValues.physicalActivity,
        },
        {
          label: 'Family History of CVD',
          value:
            submittedValues.familyHistoryCvd === 'Y' ? 'Yes (Y)' : 'No (N)',
        },
      ]
    : []

  return (
    <PageLayout title={pageTitle}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-700">
            {Icon && <Icon size={18} />}
            {breadcrumb}
          </div>

          <h1 className="text-3xl font-bold text-slate-800">{heading}</h1>
          <p className="mt-2 max-w-2xl text-slate-500">{subtitle}</p>
        </div>

        <div className="flex gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
          <Info className="mt-0.5 shrink-0 text-blue-600" size={21} />
          <p className="text-sm leading-6 text-blue-800">
            Enter your measurements below to save an assessment record in
            MongoDB. BMI auto-calculates from weight and height, and can also be
            adjusted manually.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Body & Demographic Measurements */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
              <div className="rounded-xl bg-teal-50 p-3">
                <User className="text-teal-700" size={23} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Body Measurements & Demographics
                </h2>
                <p className="text-sm text-slate-500">
                  Core physical parameters
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label
                  htmlFor="age"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Age (years, optional)
                </label>
                <input
                  id="age"
                  name="age"
                  type="number"
                  min={1}
                  max={120}
                  step="1"
                  value={values.age}
                  onChange={handleChange}
                  placeholder="e.g. 45"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="sex"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Sex
                </label>
                <select
                  id="sex"
                  name="sex"
                  required
                  value={values.sex}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select sex</option>
                  <option value="F">Female (F)</option>
                  <option value="M">Male (M)</option>
                </select>
              </div>

              {values.sex === 'F' && (
                <div>
                  <label
                    htmlFor="pregnancyStatus"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Pregnancy Status
                  </label>
                  <select
                    id="pregnancyStatus"
                    name="pregnancyStatus"
                    required
                    value={values.pregnancyStatus}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">Select pregnancy status</option>
                    {YES_NO_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="weight"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Weight (kg)
                </label>
                <input
                  id="weight"
                  name="weight"
                  type="number"
                  required
                  min={1}
                  max={500}
                  step="0.1"
                  value={values.weight}
                  onChange={handleChange}
                  placeholder="e.g. 69.5"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="height"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Height (m)
                </label>
                <input
                  id="height"
                  name="height"
                  type="number"
                  required
                  min={0.5}
                  max={3}
                  step="0.01"
                  value={values.height}
                  onChange={handleChange}
                  placeholder="e.g. 1.71"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="bmi"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  BMI (kg/m²)
                </label>
                <input
                  id="bmi"
                  name="bmi"
                  type="number"
                  required
                  min={1}
                  max={100}
                  step="0.1"
                  value={values.bmi}
                  onChange={handleChange}
                  placeholder="Auto-calculated or enter manually"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="abdominalCircumference"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Abdominal Circumference (cm)
                </label>
                <input
                  id="abdominalCircumference"
                  name="abdominalCircumference"
                  type="number"
                  required
                  min={1}
                  max={300}
                  step="0.1"
                  value={values.abdominalCircumference}
                  onChange={handleChange}
                  placeholder="e.g. 86.2"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Clinical & Lifestyle Factors */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
              <div className={`rounded-xl p-3 ${iconWrapperClass}`}>
                {Icon && <Icon size={23} />}
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  Clinical & Lifestyle Factors
                </h2>
                <p className="text-sm text-slate-500">
                  Blood pressure, medical history, and lifestyle habits
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label
                  htmlFor="bloodPressure"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Blood Pressure (mmHg)
                </label>
                <input
                  id="bloodPressure"
                  name="bloodPressure"
                  type="text"
                  required
                  pattern="^\s*\d{2,3}\s*/\s*\d{2,3}\s*$"
                  title="Enter blood pressure as systolic/diastolic, e.g. 120/80"
                  value={values.bloodPressure}
                  onChange={handleChange}
                  placeholder="e.g. 120/80"
                  className={inputClass}
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Format: Systolic/Diastolic (e.g. 120/80)
                </p>
              </div>

              <div>
                <label
                  htmlFor="diabetes"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Diabetes (Y/N)
                </label>
                <select
                  id="diabetes"
                  name="diabetes"
                  required
                  value={values.diabetes}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select an option</option>
                  {YES_NO_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="smokingStatus"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Smoking Status (Y/N)
                </label>
                <select
                  id="smokingStatus"
                  name="smokingStatus"
                  required
                  value={values.smokingStatus}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select an option</option>
                  {YES_NO_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="physicalActivity"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Physical Activity
                </label>
                <select
                  id="physicalActivity"
                  name="physicalActivity"
                  required
                  value={values.physicalActivity}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select activity level</option>
                  {ACTIVITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="familyHistoryCvd"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Family History of CVD (Y/N)
                </label>
                <select
                  id="familyHistoryCvd"
                  name="familyHistoryCvd"
                  required
                  value={values.familyHistoryCvd}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select an option</option>
                  {YES_NO_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="totalCholesterol"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Total Cholesterol (mg/dL, optional)
                </label>
                <input
                  id="totalCholesterol"
                  name="totalCholesterol"
                  type="number"
                  min={1}
                  max={1000}
                  step="0.1"
                  value={values.totalCholesterol}
                  onChange={handleChange}
                  placeholder="e.g. 195"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="hdl"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  HDL Cholesterol (mg/dL, optional)
                </label>
                <input
                  id="hdl"
                  name="hdl"
                  type="number"
                  min={1}
                  max={300}
                  step="0.1"
                  value={values.hdl}
                  onChange={handleChange}
                  placeholder="e.g. 52"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="fastingBloodSugar"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Fasting Blood Sugar (mg/dL, optional)
                </label>
                <input
                  id="fastingBloodSugar"
                  name="fastingBloodSugar"
                  type="number"
                  min={1}
                  max={1000}
                  step="0.1"
                  value={values.fastingBloodSugar}
                  onChange={handleChange}
                  placeholder="e.g. 98"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <ShieldCheck className="mt-0.5 shrink-0 text-amber-700" size={21} />
            <p className="text-sm leading-6 text-amber-900">
              Submitting this form saves your assessment to MongoDB via the
              FastAPI backend. Heart disease assessments run the trained ML
              pipeline and SHAP explainability; diabetes ML scoring will be
              activated once a diabetes model is integrated.
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <AlertCircle className="shrink-0" size={19} />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleReset}
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              <RotateCcw size={18} />
              Reset Form
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-7 py-3 font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <ClipboardCheck size={19} />
              )}
              {submitting ? 'Submitting...' : 'Submit Assessment'}
            </button>
          </div>
        </form>

        {apiResult && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50 p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-teal-100 p-3">
                <Activity className="text-teal-700" size={25} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-teal-900">
                  {apiResult.message}
                </h2>
                <p className="text-sm text-teal-800">
                  Assessment ID:{' '}
                  <span className="font-mono font-semibold">
                    {apiResult.assessment_id}
                  </span>{' '}
                  · Status:{' '}
                  <span className="font-semibold">{apiResult.status}</span>
                </p>
              </div>
            </div>

            {apiResult.prediction_available && apiResult.result && (
              <div className="mt-5 space-y-4 rounded-xl border border-teal-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      ML Risk Prediction ({apiResult.result.model_name || 'Model'})
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {apiResult.result.prediction} RISK
                    </p>
                  </div>

                  <div className="rounded-xl bg-teal-50 px-4 py-2 text-right">
                    <p className="text-xs text-teal-700">High-Risk Probability</p>
                    <p className="text-lg font-bold text-teal-900">
                      {(apiResult.result.risk_probability * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>

                {apiResult.result.class_probabilities && (
                  <div className="grid grid-cols-3 gap-3">
                    {Object.entries(apiResult.result.class_probabilities).map(
                      ([label, prob]) => (
                        <div
                          key={label}
                          className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-center"
                        >
                          <p className="text-xs font-medium text-slate-500">
                            {label}
                          </p>
                          <p className="mt-1 text-sm font-bold text-slate-800">
                            {(prob * 100).toFixed(1)}%
                          </p>
                        </div>
                      )
                    )}
                  </div>
                )}

                {apiResult.result.explanation?.top_features?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">
                      Top Contributing Factors ({apiResult.result.explanation.method})
                    </h4>
                    <div className="mt-2 space-y-2">
                      {apiResult.result.explanation.top_features.map((item) => (
                        <div
                          key={item.feature}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                        >
                          <span className="font-medium text-slate-700">
                            {item.feature}
                          </span>
                          <span
                            className={`font-mono font-semibold ${
                              item.impact >= 0 ? 'text-rose-600' : 'text-teal-700'
                            }`}
                          >
                            {item.impact >= 0 ? '+' : ''}
                            {item.impact}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 rounded-xl border border-teal-100 bg-white p-4">
              <h3 className="font-semibold text-slate-800">
                Submission Summary
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {summaryItems.map((item) => (
                  <div key={item.label}>
                    <p className="text-xs text-slate-500">{item.label}</p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {apiResult.note && (
              <p className="mt-4 text-sm leading-6 text-teal-900">
                {apiResult.note}
              </p>
            )}
          </div>
        )}
      </div>
    </PageLayout>
  )
}

export default AssessmentForm
