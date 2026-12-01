import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageLayout from '../components/layout/PageLayout'
import StatCard from '../components/dashboard/StatCard'
import { useAuth } from '../context/useAuth'
import {
  getAssessmentHistory,
  getConversations,
  getDatabaseStatus,
  getErrorMessage,
} from '../api/client'
import {
  Activity,
  Heart,
  Droplets,
  MessageSquare,
  Database,
  AlertCircle,
} from 'lucide-react'

function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    total: 0,
    diabetes: 0,
    heart: 0,
    conversations: 0,
  })
  const [dbStatus, setDbStatus] = useState({ status: 'checking', database_name: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      setLoading(true)
      setError('')

      try {
        const [historyRes, convRes, dbRes] = await Promise.all([
          getAssessmentHistory(user?.id),
          getConversations(user?.id),
          getDatabaseStatus(),
        ])

        if (!active) return

        const items = historyRes.history || []
        const diabetesCount = items.filter(
          (item) => item.disease === 'diabetes'
        ).length
        const heartCount = items.filter(
          (item) => item.disease === 'heart_disease'
        ).length

        setStats({
          total: historyRes.total_assessments ?? items.length,
          diabetes: diabetesCount,
          heart: heartCount,
          conversations: convRes.total_conversations ?? (convRes.conversations || []).length,
        })
        setDbStatus(dbRes)
      } catch (err) {
        if (!active) return
        setError(getErrorMessage(err, 'Unable to reach NIVORIX backend.'))
        setDbStatus({ status: 'disconnected', database_name: '' })
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [user?.id])

  const formatCount = (count) =>
    loading ? '...' : String(count).padStart(2, '0')

  return (
    <PageLayout title="Dashboard">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Welcome to NIVORIX{user?.name ? `, ${user.name}` : ''}
          </h1>
          <p className="mt-2 text-slate-500">
            Your explainable health risk assessment dashboard.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 self-start rounded-full px-4 py-2 text-xs font-semibold ${
            dbStatus.status === 'connected'
              ? 'bg-emerald-50 text-emerald-700'
              : dbStatus.status === 'checking'
                ? 'bg-slate-100 text-slate-600'
                : 'bg-rose-50 text-rose-700'
          }`}
        >
          <Database size={14} />
          {dbStatus.status === 'connected'
            ? `MongoDB Connected (${dbStatus.database_name || 'nivorix'})`
            : dbStatus.status === 'checking'
              ? 'Checking backend...'
              : 'Backend / DB Disconnected'}
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="shrink-0" size={19} />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Assessments"
          value={formatCount(stats.total)}
          description="Saved in MongoDB"
          icon={Activity}
          color="blue"
        />

        <StatCard
          title="Diabetes Checks"
          value={formatCount(stats.diabetes)}
          description="Submitted diabetes records"
          icon={Droplets}
          color="purple"
        />

        <StatCard
          title="Heart Health Checks"
          value={formatCount(stats.heart)}
          description="Submitted heart records"
          icon={Heart}
          color="rose"
        />

        <StatCard
          title="Saved Conversations"
          value={formatCount(stats.conversations)}
          description="AI Assistant threads"
          icon={MessageSquare}
          color="teal"
        />
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8">
        <h2 className="text-xl font-semibold text-slate-800">
          Health Assessment Center
        </h2>

        <p className="mt-2 text-slate-500">
          Choose an assessment module to submit measurements to the NIVORIX
          backend. Assessments are persisted in MongoDB (awaiting ML model
          integration).
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          <Link
            to="/diabetes"
            className="block rounded-xl border border-slate-200 p-6 transition hover:border-teal-300 hover:bg-teal-50/30"
          >
            <Droplets className="mb-3 text-purple-600" size={30} />
            <h3 className="text-lg font-semibold text-slate-800">
              Diabetes Assessment
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Submit clinical measurements for diabetes risk assessment.
            </p>
          </Link>

          <Link
            to="/heart-disease"
            className="block rounded-xl border border-slate-200 p-6 transition hover:border-rose-300 hover:bg-rose-50/30"
          >
            <Heart className="mb-3 text-rose-500" size={30} />
            <h3 className="text-lg font-semibold text-slate-800">
              Heart Disease Assessment
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Submit cardiovascular measurements for heart disease assessment.
            </p>
          </Link>
        </div>
      </div>
    </PageLayout>
  )
}

export default Dashboard
