import { Bell, Search, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

function Topbar({ title = 'Dashboard' }) {
  const { user } = useAuth()
  const displayName = user?.name || 'Guest'
  const initial = displayName.charAt(0).toUpperCase()

  return (
    <header className="flex h-20 items-center justify-between border-b border-slate-100 bg-white px-8">
      <div>
        <h2 className="text-xl font-bold text-slate-800">{title}</h2>
        <p className="mt-1 text-xs text-slate-400">
          Welcome to NIVORIX Health Intelligence
        </p>
      </div>

      <div className="flex items-center gap-5">
        <Link
          to="/history"
          aria-label="Search assessments"
          className="rounded-xl bg-slate-50 p-3 text-slate-500 hover:bg-teal-50 hover:text-teal-600"
        >
          <Search size={19} />
        </Link>

        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-xl bg-slate-50 p-3 text-slate-500 hover:bg-teal-50 hover:text-teal-600"
        >
          <Bell size={19} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500" />
        </button>

        <Link
          to="/profile"
          className="flex items-center gap-3 border-l border-slate-100 pl-5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 font-bold text-teal-700">
            {initial}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-bold text-slate-700">{displayName}</p>
            <p className="text-xs text-slate-400">
              {user ? user.email : 'Sign in on Profile'}
            </p>
          </div>

          <ChevronDown size={16} className="text-slate-400" />
        </Link>
      </div>
    </header>
  )
}

export default Topbar
