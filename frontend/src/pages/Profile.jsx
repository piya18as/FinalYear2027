import { useState } from 'react'
import {
  User,
  Mail,
  ShieldCheck,
  Bell,
  Palette,
  Lock,
  Save,
  Settings,
  LogIn,
  UserPlus,
  LogOut,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react'
import PageLayout from '../components/layout/PageLayout'
import { useAuth } from '../context/useAuth'
import { getErrorMessage } from '../api/client'

const PREFERENCES_KEY = 'nivorix_preferences'

function loadPreferences() {
  try {
    const raw = localStorage.getItem(PREFERENCES_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // Ignore storage errors
  }
  return {
    emailNotifications: true,
    assessmentNotifications: true,
    darkMode: false,
    privacy: true,
  }
}

function Profile() {
  const { user, login, register, logout } = useAuth()
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
  })
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authSuccess, setAuthSuccess] = useState('')

  const [settings, setSettings] = useState(() => loadPreferences())
  const [prefMessage, setPrefMessage] = useState('')

  const handleAuthChange = (e) => {
    const { name, value } = e.target
    setAuthForm((prev) => ({ ...prev, [name]: value }))
    setAuthError('')
    setAuthSuccess('')
  }

  const handleAuthSubmit = async (e) => {
    e.preventDefault()
    setAuthLoading(true)
    setAuthError('')
    setAuthSuccess('')

    try {
      if (authMode === 'login') {
        const res = await login({
          email: authForm.email,
          password: authForm.password,
        })
        setAuthSuccess(res.message || 'Login successful!')
      } else {
        await register({
          name: authForm.name,
          email: authForm.email,
          password: authForm.password,
        })
        setAuthSuccess('Account created and signed in!')
      }
      setAuthForm({ name: '', email: '', password: '' })
    } catch (err) {
      setAuthError(getErrorMessage(err, 'Authentication failed.'))
    } finally {
      setAuthLoading(false)
    }
  }

  const updateSetting = (name) => {
    setSettings((previous) => ({
      ...previous,
      [name]: !previous[name],
    }))
    setPrefMessage('')
  }

  const savePreferences = (e) => {
    e.preventDefault()
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(settings))
    setPrefMessage('Preferences saved locally in your browser.')
  }

  return (
    <PageLayout title="Profile & Settings">
      <div className="space-y-7">
        {/* Heading */}
        <div>
          <p className="text-sm font-medium text-teal-700">
            ACCOUNT MANAGEMENT
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-800">
            Profile & Settings
          </h1>
          <p className="mt-2 text-slate-500">
            Sign in or register an account backed by MongoDB, and manage your
            local preferences.
          </p>
        </div>

        {/* Account Status Card */}
        <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-100 text-2xl font-bold text-teal-700">
            {user?.name ? user.name.charAt(0).toUpperCase() : <User size={38} />}
          </div>

          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-800">
              {user ? user.name : 'Guest Session'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {user
                ? user.email
                : 'Sign in or create an account to associate assessments with your user ID.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                  user
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <ShieldCheck size={14} />
                {user ? 'Authenticated Account' : 'Not Signed In'}
              </span>
              {user?.id && (
                <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs text-slate-600">
                  ID: {user.id}
                </span>
              )}
            </div>
          </div>

          {user && (
            <button
              type="button"
              onClick={() => {
                logout()
                setAuthSuccess('')
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 hover:bg-rose-100"
            >
              <LogOut size={17} />
              Sign Out
            </button>
          )}
        </div>

        {/* Sign In / Register Form (when signed out) */}
        {!user && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </h2>
                <p className="text-sm text-slate-500">
                  {authMode === 'login'
                    ? 'Authenticate against /api/v1/auth/login'
                    : 'Register a new user via /api/v1/users/'}
                </p>
              </div>

              <div className="flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login')
                    setAuthError('')
                  }}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    authMode === 'login'
                      ? 'bg-white text-teal-700 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  <LogIn size={16} />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register')
                    setAuthError('')
                  }}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    authMode === 'register'
                      ? 'bg-white text-teal-700 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  <UserPlus size={16} />
                  Register
                </button>
              </div>
            </div>

            {authError && (
              <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <AlertCircle className="shrink-0" size={19} />
                <span>{authError}</span>
              </div>
            )}

            {authSuccess && (
              <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                {authSuccess}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {authMode === 'register' && (
                  <FormField label="Full Name" icon={<User size={17} />}>
                    <input
                      name="name"
                      required
                      minLength={2}
                      maxLength={100}
                      value={authForm.name}
                      onChange={handleAuthChange}
                      placeholder="Enter your name"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-teal-600"
                    />
                  </FormField>
                )}

                <FormField label="Email Address" icon={<Mail size={17} />}>
                  <input
                    type="email"
                    name="email"
                    required
                    value={authForm.email}
                    onChange={handleAuthChange}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-teal-600"
                  />
                </FormField>

                <FormField label="Password" icon={<Lock size={17} />}>
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={8}
                    maxLength={128}
                    value={authForm.password}
                    onChange={handleAuthChange}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-teal-600"
                  />
                </FormField>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {authLoading ? (
                  <LoaderCircle size={18} className="animate-spin" />
                ) : authMode === 'login' ? (
                  <LogIn size={18} />
                ) : (
                  <UserPlus size={18} />
                )}
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>
          </section>
        )}

        {/* Application Settings */}
        <form onSubmit={savePreferences} className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <Settings size={21} />
              </div>
              <div>
                <h2 className="font-bold text-slate-800">
                  Application Preferences
                </h2>
                <p className="text-sm text-slate-500">
                  Saved locally in your browser.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <SettingRow
                icon={<Bell size={20} />}
                title="Email Notifications"
                description="Receive important account updates."
                checked={settings.emailNotifications}
                onChange={() => updateSetting('emailNotifications')}
              />

              <SettingRow
                icon={<ShieldCheck size={20} />}
                title="Assessment Notifications"
                description="Receive updates about your assessments."
                checked={settings.assessmentNotifications}
                onChange={() => updateSetting('assessmentNotifications')}
              />

              <SettingRow
                icon={<Palette size={20} />}
                title="Dark Mode Preference"
                description="Save your preference for a future dark theme."
                checked={settings.darkMode}
                onChange={() => updateSetting('darkMode')}
              />

              <SettingRow
                icon={<Lock size={20} />}
                title="Privacy Preference"
                description="Keep your health assessment information private."
                checked={settings.privacy}
                onChange={() => updateSetting('privacy')}
              />
            </div>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Account registration and login persist to MongoDB; UI preferences
              are stored in browser localStorage.
            </p>

            <button
              type="submit"
              className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800"
            >
              <Save size={18} />
              Save Preferences
            </button>
          </div>

          {prefMessage && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
            >
              {prefMessage}
            </div>
          )}
        </form>
      </div>
    </PageLayout>
  )
}

function FormField({ label, icon, children }) {
  return (
    <div>
      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
        {icon}
        {label}
      </label>
      {children}
    </div>
  )
}

function SettingRow({ icon, title, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-5 last:border-0 last:pb-0">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-slate-100 p-3 text-slate-600">{icon}</div>
        <div>
          <p className="font-semibold text-slate-800">{title}</p>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? 'bg-teal-700' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            checked ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  )
}

export default Profile
