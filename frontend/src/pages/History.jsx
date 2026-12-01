import { useEffect, useState } from 'react'
import {
  Search,
  CalendarDays,
  FileText,
  Eye,
  X,
  ClipboardList,
  Activity,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'
import PageLayout from '../components/layout/PageLayout'
import { useAuth } from '../context/useAuth'
import { getAssessmentHistory, getErrorMessage } from '../api/client'

function formatDiseaseLabel(disease) {
  if (disease === 'diabetes') return 'Diabetes'
  if (disease === 'heart_disease') return 'Heart Disease'
  return disease || 'Unknown'
}

function formatStatusLabel(status) {
  if (status === 'awaiting_model') return 'Awaiting Model'
  if (status === 'completed') return 'Completed'
  if (!status) return 'Pending'
  return status.replace(/_/g, ' ')
}

function formatFieldLabel(key) {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function formatDate(isoString) {
  if (!isoString) return 'N/A'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return String(isoString)
  return date.toLocaleString()
}

function normalizeHistory(history = []) {
  return history.map((item) => ({
    id: item.assessment_id,
    disease: formatDiseaseLabel(item.disease),
    rawDisease: item.disease,
    date: formatDate(item.created_at),
    status: formatStatusLabel(item.status),
    predictionAvailable: Boolean(item.prediction_available),
    details: item.input_data || {},
  }))
}

function History() {
  const { user } = useAuth()
  const [assessments, setAssessments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [diseaseFilter, setDiseaseFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedAssessment, setSelectedAssessment] = useState(null)

  useEffect(() => {
    let active = true

    getAssessmentHistory(user?.id)
      .then((response) => {
        if (!active) return
        setAssessments(normalizeHistory(response.history))
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(getErrorMessage(err, 'Failed to load assessment history.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [user?.id])

  const loadHistory = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await getAssessmentHistory(user?.id)
      setAssessments(normalizeHistory(response.history))
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load assessment history.'))
    } finally {
      setLoading(false)
    }
  }

  const filteredAssessments = assessments.filter((item) => {
    const matchesSearch =
      item.id.toLowerCase().includes(search.toLowerCase()) ||
      item.disease.toLowerCase().includes(search.toLowerCase())

    const matchesDisease =
      diseaseFilter === 'All' || item.disease === diseaseFilter

    const matchesStatus =
      statusFilter === 'All' || item.status === statusFilter

    return matchesSearch && matchesDisease && matchesStatus
  })

  return (
    <PageLayout title="Assessment History">
      <div className="space-y-7">
        {/* Page Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-teal-700">HEALTH RECORDS</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-800">
              Assessment History
            </h1>
            <p className="mt-2 text-slate-500">
              View your saved health assessments from MongoDB.
            </p>
          </div>

          <button
            type="button"
            onClick={loadHistory}
            disabled={loading}
            className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle className="shrink-0" size={19} />
            <span>{error}</span>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            title="Total Assessments"
            value={loading ? '...' : assessments.length}
            icon={<ClipboardList size={22} />}
          />
          <SummaryCard
            title="Diabetes Assessments"
            value={
              loading
                ? '...'
                : assessments.filter((item) => item.disease === 'Diabetes')
                    .length
            }
            icon={<Activity size={22} />}
          />
          <SummaryCard
            title="Heart Disease Assessments"
            value={
              loading
                ? '...'
                : assessments.filter((item) => item.disease === 'Heart Disease')
                    .length
            }
            icon={<FileText size={22} />}
          />
        </div>

        {/* Search and Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search by assessment ID or disease..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none focus:border-teal-600"
              />
            </div>

            <select
              value={diseaseFilter}
              onChange={(e) => setDiseaseFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-teal-600"
            >
              <option value="All">All Diseases</option>
              <option value="Diabetes">Diabetes</option>
              <option value="Heart Disease">Heart Disease</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-teal-600"
            >
              <option value="All">All Statuses</option>
              <option value="Awaiting Model">Awaiting Model</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        {/* Assessment Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <h2 className="text-lg font-bold text-slate-800">
              Previous Assessments
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {loading
                ? 'Loading assessments...'
                : `${filteredAssessments.length} assessment(s) found`}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Assessment ID</th>
                  <th className="px-6 py-4">Disease</th>
                  <th className="px-6 py-4">Created At</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {!loading &&
                  filteredAssessments.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-6 py-5 font-mono text-xs font-medium text-slate-700">
                        {item.id}
                      </td>

                      <td className="whitespace-nowrap px-6 py-5 text-slate-600">
                        {item.disease}
                      </td>

                      <td className="whitespace-nowrap px-6 py-5 text-slate-600">
                        <span className="flex items-center gap-2">
                          <CalendarDays size={16} />
                          {item.date}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <button
                          onClick={() => setSelectedAssessment(item)}
                          className="flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2 text-sm font-medium text-teal-700 hover:bg-teal-100"
                        >
                          <Eye size={16} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}

                {!loading && filteredAssessments.length === 0 && (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-6 py-12 text-center text-slate-500"
                    >
                      No assessments found. Submit a Diabetes or Heart Disease
                      assessment to see it here.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Details Panel */}
        {selectedAssessment && (
          <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-sm text-teal-700">ASSESSMENT DETAILS</p>
                <h2 className="mt-1 text-xl font-bold text-slate-800">
                  {selectedAssessment.disease}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedAssessment.id} · {selectedAssessment.date}
                </p>
              </div>

              <button
                onClick={() => setSelectedAssessment(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close assessment details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Object.entries(selectedAssessment.details).map(
                ([key, value]) => (
                  <div key={key} className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">
                      {formatFieldLabel(key)}
                    </p>
                    <p className="mt-1 font-semibold text-slate-800">
                      {value === null || value === undefined
                        ? 'Not provided'
                        : String(value)}
                    </p>
                  </div>
                )
              )}
            </div>

            <p className="mt-5 text-xs text-slate-500">
              Prediction available:{' '}
              {selectedAssessment.predictionAvailable ? 'Yes' : 'No (awaiting ML model integration)'}
            </p>
          </div>
        )}
      </div>
    </PageLayout>
  )
}

function SummaryCard({ title, value, icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <h3 className="mt-2 text-3xl font-bold text-slate-800">{value}</h3>
        </div>
        <div className="rounded-xl bg-teal-50 p-3 text-teal-700">{icon}</div>
      </div>
    </div>
  )
}

export default History
