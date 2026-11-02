import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser } from './api'

function Register() {
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState(null)
    const [submitting, setSubmitting] = useState(false)

    const navigate = useNavigate()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError(null)
        setSubmitting(true)
        try {
            await registerUser({ full_name: fullName, email, password })
            navigate('/login', { state: { registered: true, prefillEmail: email } })
        } catch (err) {
            if (err.response?.status === 400) {
                setError('Email này đã được đăng ký.')
            } else {
                setError('Có lỗi xảy ra, vui lòng thử lại.')
            }
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="max-w-md mx-auto px-6 py-20">
            <h1 className="font-display text-3xl font-bold mb-2">Tạo tài khoản</h1>
            <p className="text-ink/60 mb-8">Tham gia LUMÉ để mua sắm dễ dàng hơn.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="text-sm font-medium block mb-1.5">Họ và tên</label>
                    <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand"
                    />
                </div>
                <div>
                    <label className="text-sm font-medium block mb-1.5">Email</label>
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand"
                    />
                </div>
                <div>
                    <label className="text-sm font-medium block mb-1.5">Mật khẩu</label>
                    <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand"
                    />
                </div>

                {error && <p className="text-sm text-red-500 font-medium">{error}</p>}

                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-ink text-white py-3.5 rounded-full font-medium hover:bg-brand-dark transition-colors disabled:opacity-50"
                >
                    {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
                </button>
            </form>

            <p className="text-sm text-ink/60 mt-6 text-center">
                Đã có tài khoản?{' '}
                <Link to="/login" className="text-brand-dark font-medium hover:underline">
                    Đăng nhập
                </Link>
            </p>
        </div>
    )
}

export default Register