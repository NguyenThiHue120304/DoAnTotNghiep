import { GoogleLogin } from '@react-oauth/google'
import {
    AlertCircle,
    Eye,
    EyeOff,
    Loader2,
    Lock,
    LogIn,
    Mail,
    ShieldAlert
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { googleLogin, loginUser } from './api'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

function Login() {
    const location = useLocation()
    const navigate = useNavigate()

    const [email, setEmail] = useState(location.state?.prefillEmail || '')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState(null)
    const [submitting, setSubmitting] = useState(false)
    const [facebookSubmitting, setFacebookSubmitting] = useState(false)
    const [lockInfo, setLockInfo] = useState(null)

    const { login } = useAuth()

    useEffect(() => {
        const params = new URLSearchParams(location.search)
        const facebookToken = params.get('facebook_token')
        const facebookError = params.get('facebook_error')

        if (facebookError) {
            setError(facebookError)
            window.history.replaceState({}, document.title, '/login')
            setFacebookSubmitting(false)
            return
        }

        if (!facebookToken) return

        let cancelled = false

        const completeFacebookLogin = async () => {
            setError(null)
            setFacebookSubmitting(true)

            try {
                const loggedInUser = await login(facebookToken)

                window.history.replaceState({}, document.title, '/login')

                if (!cancelled) {
                    navigate(loggedInUser?.role === 'admin' ? '/admin' : '/', {
                        replace: true,
                    })
                }
            } catch (err) {
                console.error('Facebook JWT login error:', err)
                if (!cancelled) {
                    setError('Đăng nhập Facebook thất bại khi tạo phiên đăng nhập.')
                    window.history.replaceState({}, document.title, '/login')
                }
            } finally {
                if (!cancelled) {
                    setFacebookSubmitting(false)
                }
            }
        }

        completeFacebookLogin()

        return () => {
            cancelled = true
        }
    }, [location.search, login, navigate])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError(null)
        setLockInfo(null)
        setSubmitting(true)

        try {
            const res = await loginUser({ email, password })
            const loggedInUser = await login(res.data.access_token)
            navigate(loggedInUser?.role === 'admin' ? '/admin' : '/')
        } catch (err) {
            if (err.response?.status === 403) {
                setLockInfo(err.response.data.detail)
            } else {
                setError('Email hoặc mật khẩu không chính xác.')
            }
        } finally {
            setSubmitting(false)
        }
    }

    const handleGoogleSuccess = async (credentialResponse) => {
        setError(null)

        try {
            const res = await googleLogin({ token: credentialResponse.credential })
            const loggedInUser = await login(res.data.access_token)
            navigate(loggedInUser?.role === 'admin' ? '/admin' : '/')
        } catch (err) {
            console.error('Google login error:', err)
            setError('Đăng nhập Google thất bại.')
        }
    }

    const handleFacebookLogin = () => {
        if (facebookSubmitting) return

        setError(null)
        setFacebookSubmitting(true)

        const frontendOrigin = encodeURIComponent(window.location.origin)
        window.location.assign(`${API_BASE_URL}/auth/facebook/start?frontend_origin=${frontendOrigin}`)
    }

    if (lockInfo) {
        return (
            <div className="max-w-md mx-auto px-6 py-16">
                <div className="bg-red-50/90 border border-red-200 text-red-900 p-8 rounded-3xl shadow-lg text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-xs">
                        <ShieldAlert size={36} />
                    </div>
                    <h2 className="font-display text-2xl font-bold text-red-900">Tài khoản bị tạm khóa</h2>
                    <p className="text-sm text-red-700 leading-relaxed">{lockInfo.message}</p>
                    <div className="text-xs bg-white/80 border border-red-200 p-4 rounded-2xl text-left">
                        <strong className="text-red-900 block mb-1">Lý do từ quản trị viên:</strong>
                        <p className="text-slate-700">{lockInfo.reason || 'Vi phạm điều khoản sử dụng'}</p>
                    </div>
                    <div className="pt-2 space-y-2">
                        <button
                            onClick={() => navigate('/appeal', { state: { email: lockInfo.email } })}
                            className="w-full bg-red-600 text-white py-3.5 rounded-full font-bold text-sm hover:bg-red-700 transition-colors shadow-md"
                        >
                            Gửi yêu cầu kháng nghị
                        </button>
                        <button
                            onClick={() => setLockInfo(null)}
                            className="w-full text-slate-600 text-xs font-semibold py-2.5 hover:text-ink transition-colors"
                        >
                            Quay lại đăng nhập
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-md mx-auto px-6 py-12 sm:py-16">
            <div className="text-center mb-8">
                <Link to="/" className="inline-flex items-center gap-1 mb-3">
                    <span className="font-display text-3xl font-extrabold text-ink tracking-tight">LUMÉ</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-dark" />
                </Link>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">Đăng nhập tài khoản</h1>
                <p className="text-slate-500 text-sm mt-1">Chào mừng bạn quay lại với thế giới thời trang LUMÉ</p>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/40 space-y-6">
                {location.state?.registered && (
                    <div className="bg-emerald-50 text-emerald-800 text-xs font-semibold px-4 py-3 rounded-2xl border border-emerald-200">
                        Đăng ký tài khoản thành công! Bạn có thể đăng nhập ngay.
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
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

                    <div>
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                            Mật khẩu
                        </label>
                        <div className="relative">
                            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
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
                        disabled={submitting || facebookSubmitting}
                        className="w-full inline-flex items-center justify-center gap-2 bg-ink text-white py-4 rounded-full font-bold text-sm hover:bg-slate-800 transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                        {submitting ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                <span>Đang đăng nhập...</span>
                            </>
                        ) : (
                            <>
                                <LogIn size={18} />
                                <span>Đăng nhập</span>
                            </>
                        )}
                    </button>
                </form>

                <div className="flex items-center">
                    <div className="flex-1 border-t border-slate-200" />
                    <span className="px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Hoặc tiếp tục với
                    </span>
                    <div className="flex-1 border-t border-slate-200" />
                </div>

                <div className="space-y-3">
                    <div className="w-full flex justify-center">
                        <GoogleLogin
                            onSuccess={handleGoogleSuccess}
                            onError={() => setError('Đăng nhập Google thất bại.')}
                            theme="outline"
                            size="large"
                            shape="pill"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={handleFacebookLogin}
                        disabled={facebookSubmitting || submitting}
                        className="w-full bg-[#1877F2] text-white py-3 rounded-full flex justify-center items-center gap-2 text-xs font-bold hover:brightness-105 active:scale-98 disabled:opacity-50 transition shadow-xs"
                    >
                        <span className="font-extrabold text-sm">f</span>
                        <span>
                            {facebookSubmitting ? 'Đang chuyển hướng...' : 'Đăng nhập bằng Facebook'}
                        </span>
                    </button>
                </div>
            </div>

            <p className="text-center text-xs text-slate-500 mt-6 font-medium">
                Bạn chưa có tài khoản?{' '}
                <Link to="/register" className="text-brand-dark font-bold hover:underline">
                    Đăng ký ngay
                </Link>
            </p>
        </div>
    )
}

export default Login
