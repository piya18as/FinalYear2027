import { useState } from 'react'
import { loginUser, registerUser } from '../api/client'
import { AuthContext } from './authContextInstance'

const STORAGE_KEY = 'nivorix_user'

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser())

  const persistUser = (nextUser) => {
    setUser(nextUser)
    if (nextUser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  const login = async (credentials) => {
    const response = await loginUser(credentials)
    const authenticatedUser = {
      id: response.user_id,
      name: response.name,
      email: response.email,
    }
    persistUser(authenticatedUser)
    return response
  }

  const register = async (payload) => {
    const created = await registerUser(payload)
    const authenticatedUser = {
      id: created.id,
      name: created.name,
      email: created.email,
      created_at: created.created_at,
    }
    persistUser(authenticatedUser)
    return created
  }

  const logout = () => {
    persistUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
