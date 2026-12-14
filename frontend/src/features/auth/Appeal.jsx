import {
    ArrowLeft,
    CheckCircle2,
    FileText,
    Loader2,
    Mail,
    Send,
    ShieldAlert
} from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import axiosClient from '../../api/axiosClient'

function Appeal() {
    const location = useLocation()
    const navigate = useNavigate()
    const email = location.state?.email || ''

    const [reason, setReason] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [submitted, setSubmitted] = useState(false)
    const [error, setError] = useState(null)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError(null)
        setSubmitting(true)
        try {
            await axiosClient.post('/appeals', { email, reason })
            setSubmitted(true)
        } catch (err) {
            setError('Có lỗi xảy ra khi gửi kháng nghị. Vui lòng thử lại sau.')
        } finally {
            setSubmitting(false)
        }
    }

    if (submitted) {
        return (
            <div className="max-w-md mx-auto px-6 py-20 text-center">
                <div className="bg-white border border-slate-200/90 rounded-3xl p-8 shadow-xl space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-2xs">
                        <CheckCircle2 size={36} />
                    </div>
                    <h2 className="font-display text-2xl font-bold text-ink">Gửi kháng nghị thành công!</h2>
                    <p className="text-slate-600 text-sm leading-relaxed">
                        Quản trị viên LUMÉ đã tiếp nhận thông tin và sẽ tiến hành rà soát tài khoản của bạn trong thời gian sớm nhất.
                    </p>
                    <div className="pt-4">
                        <button
                            onClick={() => navigate('/login')}
                            className="w-full bg-ink text-white py-3.5 rounded-full font-bold text-sm hover:bg-slate-800 transition-colors shadow-md"
                        >
                            Quay lại đăng nhập
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-lg mx-auto px-6 py-12 sm:py-16">
            <div className="text-center mb-8">
                <Link to="/" className="inline-flex items-center gap-1 mb-3">
                    <span className="font-display text-3xl font-extrabold text-ink tracking-tight">LUMÉ</span>
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-dark" />
                </Link>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">Gửi yêu cầu kháng nghị</h1>
                <p className="text-slate-500 text-sm mt-1">Hỗ trợ rà soát và mở lại tài khoản khách hàng</p>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/40 space-y-6">
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                    <ShieldAlert size={20} className="shrink-0 text-amber-600" />
                    <span>
                        Tài khoản liên kết với email <strong>{email || 'của bạn'}</strong> hiện đang trong trạng thái hạn chế.
                    </span>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                            Lý do bạn cho rằng quyết định này chưa chính xác:
                        </label>
                        <textarea
                            required
                            rows={5}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Mô tả chi tiết tình huống hoặc sự nhầm lẫn (tối thiểu 10 ký tự)..."
                            className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-brand-dark focus:ring-4 focus:ring-brand-dark/10 transition-all resize-none"
                        />
                    </div>

                    {error && (
                        <p className="text-xs text-red-500 font-semibold">{error}</p>
                    )}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full inline-flex items-center justify-center gap-2 bg-ink text-white py-4 rounded-full font-bold text-sm hover:bg-slate-800 transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {submitting ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                <span>Đang gửi thông tin...</span>
                            </>
                        ) : (
                            <>
                                <Send size={16} />
                                <span>Gửi kháng nghị tới Quản trị viên</span>
                            </>
                        )}
                    </button>
                </form>
            </div>

            <p className="text-center text-xs text-slate-500 mt-6 font-medium">
                <Link to="/login" className="inline-flex items-center gap-1.5 text-slate-600 hover:text-ink">
                    <ArrowLeft size={14} />
                    <span>Quay lại trang đăng nhập</span>
                </Link>
            </p>
        </div>
    )
}

export default Appeal
