import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

function RequireAdmin({ children }) {
    const { user, loading } = useAuth()

    if (loading) return <p className="px-6 py-16 text-ink/50">Đang tải...</p>
    if (!user || user.role !== 'admin') return <Navigate to="/" replace />

    return children
}

export default RequireAdmin