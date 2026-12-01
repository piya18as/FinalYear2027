
import {
  LayoutDashboard,
  Activity,
  HeartPulse,
  History,
  Brain,
  UserRound,
  Settings,
  LogOut,
  Stethoscope
} from 'lucide-react'

import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

const menuItems = [
  {
    title: 'Overview',
    path: '/dashboard',
    icon: LayoutDashboard
  },
  {
    title: 'Diabetes Assessment',
    path: '/diabetes',
    icon: Activity
  },
  {
    title: 'Heart Disease',
    path: '/heart-disease',
    icon: HeartPulse
  },
  {
    title: 'Prediction History',
    path: '/history',
    icon: History
  },
  {
    title: 'AI Health Assistant',
    path: '/assistant',
    icon: Brain
  }
]

function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleAuthAction = () => {
    if (user) {
      logout()
    }
    navigate('/profile')
  }

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-72 flex-col border-r border-slate-100 bg-white">

      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-slate-100 px-7 py-6">
        <div className="rounded-xl bg-teal-600 p-2.5 text-white">
          <Stethoscope size={25} />
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">
            NIVORIX
          </h1>
          <p className="text-[10px] font-bold tracking-widest text-teal-600">
            AI HEALTH INTELLIGENCE
          </p>
        </div>
      </div>

      {/* Navigation */}
      <div className="px-5 py-7">
        <p className="mb-4 px-3 text-xs font-bold uppercase tracking-widest text-slate-400">
          Main Menu
        </p>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-700'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-teal-600'
                  }`
                }
              >
                <Icon size={19} />
                {item.title}
              </NavLink>
            )
          })}
        </nav>
      </div>

      {/* Bottom Menu */}
      <div className="mt-auto border-t border-slate-100 px-5 py-6">
        <NavLink
          to="/profile"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-500 hover:bg-slate-50"
        >
          <UserRound size={19} />
          My Profile
        </NavLink>

        <NavLink
          to="/settings"
          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-500 hover:bg-slate-50"
        >
          <Settings size={19} />
          Settings
        </NavLink>

        <button
          type="button"
          onClick={handleAuthAction}
          className="mt-2 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-rose-500 hover:bg-rose-50"
        >
          <LogOut size={19} />
          {user ? 'Logout' : 'Sign In'}
        </button>
      </div>

    </aside>
  )
}

export default Sidebar
