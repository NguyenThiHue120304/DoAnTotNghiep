import { Navigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'

function RedirectAdminAway({ children }) {
    const { user } = useAuth()
    if (user?.role === 'admin') return <Navigate to="/admin" replace />
    return children
}

export default RedirectAdminAway