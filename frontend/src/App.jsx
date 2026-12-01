
import { Routes, Route, Link } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Diabetes from './pages/Diabetes'
import HeartDisease from './pages/HeartDisease'
import History from './pages/History'
import Assistant from './pages/Assistant'
import Profile from './pages/Profile'

function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="rounded-2xl bg-white p-10 shadow-lg text-center">
        <h1 className="text-4xl font-bold text-teal-700">NIVORIX</h1>
        <p className="mt-3 text-slate-600">
          Welcome to your health risk assessment platform.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/dashboard"
            className="rounded-lg bg-teal-700 px-6 py-3 text-white"
          >
            Open Dashboard
          </Link>

          <Link
            to="/diabetes"
            className="rounded-lg border border-teal-700 px-6 py-3 text-teal-700"
          >
            Diabetes Assessment
          </Link>

          <Link
            to="/heart-disease"
            className="rounded-lg border border-rose-600 px-6 py-3 text-rose-600"
          >
            Heart Disease Assessment
          </Link>
        </div>
      </div>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/diabetes" element={<Diabetes />} />
      <Route path="/heart-disease" element={<HeartDisease />} />
       <Route path="/history" element={<History />} />
       <Route path="/assistant" element={<Assistant />} />
       <Route path="/profile" element={<Profile />} />
       <Route path="/settings" element={<Profile />} />
    </Routes>
  )
}

export default App
