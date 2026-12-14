import { createContext, useContext, useEffect, useState } from 'react'
import axiosClient from '../../api/axiosClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    const fetchCurrentUser = async () => {
        const token = localStorage.getItem('access_token')
        if (!token) {
            setUser(null)
            setLoading(false)
            return null
        }
        try {
            const res = await axiosClient.get('/me')
            setUser(res.data)
            return res.data
        } catch {
            localStorage.removeItem('access_token')
            setUser(null)
            return null
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchCurrentUser()
    }, [])

    const login = async (token) => {
        localStorage.setItem('access_token', token)
        return await fetchCurrentUser()
    }

    const logout = () => {
        localStorage.removeItem('access_token')
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, setUser, loading, login, logout, refreshUser: fetchCurrentUser }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    return useContext(AuthContext)
}