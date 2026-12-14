import {
    AlertCircle,
    Eye,
    EyeOff,
    Loader2,
    Lock,
    Mail,
    User,
    UserPlus
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser } from './api'

function Register() {
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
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
                setError('Email này đã được đăng ký tài khoản.')
            } else {
                setError('Có lỗi xảy ra khi tạo tài khoản, vui lòng thử lại.')
            }
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="max-w-md mx-auto px-6 py-12 sm:py-16">
            {/* Header Brand */}
            <div className="text-center mb-8">
                <Link to="/" className="inline-flex items-center gap-1 mb-3">
                    <span className="font-display text-3xl font-extrabold text-ink tracking-tight">LUMÉ</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-dark" />
                </Link>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">Tạo tài khoản mới</h1>
                <p className="text-slate-500 text-sm mt-1">Gia nhập cộng đồng LUMÉ để tận hưởng nhiều ưu đãi độc quyền</p>
            </div>

            {/* Main Form Card */}
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/40 space-y-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Full Name */}
                    <div>
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                            Họ và tên
                        </label>
                        <div className="relative">
                            <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                required
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Nguyễn Văn A"
                                className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand-dark focus:ring-4 focus:ring-brand-dark/10 transition-all"
                            />
                        </div>
                    </div>

                    {/* Email */}
                    <div>
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                            Email
                        </label>
                        <div className="relative">
                            <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@example.com"
                                className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand-dark focus:ring-4 focus:ring-brand-dark/10 transition-all"
                            />
                        </div>
                    </div>

                    {/* Password */}
                    <div>
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                            Mật khẩu
                        </label>
                        <div className="relative">
                            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Tối thiểu 6 ký tự"
                                className="w-full pl-11 pr-11 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand-dark focus:ring-4 focus:ring-brand-dark/10 transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                                aria-label="Ẩn hiện mật khẩu"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                            <AlertCircle size={15} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full inline-flex items-center justify-center gap-2 bg-ink text-white py-4 rounded-full font-bold text-sm hover:bg-slate-800 transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                        {submitting ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                <span>Đang tạo tài khoản...</span>
                            </>
                        ) : (
                            <>
                                <UserPlus size={18} />
                                <span>Đăng ký tài khoản</span>
                            </>
                        )}
                    </button>
                </form>
            </div>

            {/* Footer Login Link */}
            <p className="text-center text-xs text-slate-500 mt-6 font-medium">
                Đã có tài khoản LUMÉ?{' '}
                <Link to="/login" className="text-brand-dark font-bold hover:underline">
                    Đăng nhập ngay
                </Link>
            </p>
        </div>
    )
}

export default Register
