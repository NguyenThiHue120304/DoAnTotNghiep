import {
    AlertCircle,
    ArrowLeft,
    Building2,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    CreditCard,
    Loader2,
    QrCode,
    RefreshCw,
    ShieldCheck,
    ShoppingBag,
    Truck,
    XCircle
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import { getOrderById, processMockPayment } from './api'

const BANK_INFO = {
    bankId: 'MB',
    bankName: 'MB Bank (Ngân hàng TMCP Quân Đội)',
    accountName: 'LUME STORE',
    accountNumber: '0987654321',
}

function QrSvgFallback({ label }) {
    return (
        <div className="w-52 h-52 mx-auto rounded-2xl border-2 border-slate-200 bg-white p-3 flex flex-col items-center justify-center gap-2">
            <svg viewBox="0 0 100 100" className="w-36 h-36 text-[#111827]" aria-label={label}>
                <rect x="4" y="4" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
                <rect x="12" y="12" width="12" height="12" fill="currentColor" />
                <rect x="68" y="4" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
                <rect x="76" y="12" width="12" height="12" fill="currentColor" />
                <rect x="4" y="68" width="28" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
                <rect x="12" y="76" width="12" height="12" fill="currentColor" />
                <rect x="42" y="8" width="8" height="8" fill="currentColor" />
                <rect x="52" y="18" width="8" height="8" fill="currentColor" />
                <rect x="40" y="38" width="20" height="20" rx="3" fill="#0E9AA0" />
                <rect x="8" y="44" width="12" height="8" fill="currentColor" />
                <rect x="72" y="44" width="16" height="8" fill="currentColor" />
                <rect x="44" y="68" width="10" height="10" fill="currentColor" />
                <rect x="64" y="64" width="12" height="12" fill="currentColor" />
                <rect x="82" y="78" width="12" height="12" fill="currentColor" />
                <rect x="44" y="84" width="16" height="8" fill="currentColor" />
            </svg>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</span>
        </div>
    )
}

function formatCountdown(seconds) {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function MockPayment() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { user, loading: authLoading } = useAuth()
    const { refreshCartCount } = useCart()

    const [order, setOrder] = useState(null)
    const [loading, setLoading] = useState(true)
    const [viewState, setViewState] = useState('gateway') // gateway | success | failed
    const [processingAction, setProcessingAction] = useState(null) // 'success' | 'failed' | 'cod' | null
    const [secondsLeft, setSecondsLeft] = useState(15 * 60)
    const [qrImgError, setQrImgError] = useState(false)
    const [copiedField, setCopiedField] = useState('')
    const [actionError, setActionError] = useState('')

    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/login')
            return
        }
        if (user) {
            setLoading(true)
            getOrderById(id)
                .then((res) => {
                    const data = res.data
                    setOrder(data)
                    if (data.payment_status === 'PAID') {
                        setViewState('success')
                    } else if (data.payment_status === 'FAILED') {
                        setViewState('failed')
                    } else {
                        setViewState('gateway')
                    }
                })
                .catch(() => setOrder(null))
                .finally(() => setLoading(false))
        }
    }, [id, user, authLoading, navigate])

    // 15:00 countdown timer while in gateway state
    useEffect(() => {
        if (viewState !== 'gateway' || !order) return
        const timer = setInterval(() => {
            setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
        }, 1000)
        return () => clearInterval(timer)
    }, [viewState, order])

    const handleCopy = (fieldKey, value) => {
        navigator.clipboard?.writeText(String(value)).catch(() => {})
        setCopiedField(fieldKey)
        setTimeout(() => setCopiedField(''), 1800)
    }

    const handleSimulateSuccess = async () => {
        if (!order || processingAction) return
        setActionError('')
        setProcessingAction('success')

        // Simulate realistic 1.5s bank/gateway transaction verification
        await new Promise((resolve) => setTimeout(resolve, 1500))

        const prefix = order.payment_method === 'VNPAY' ? 'VNP' : 'VQR'
        const generatedTxCode = `${prefix}${new Date().getFullYear()}${String(order.id).padStart(4, '0')}${Math.floor(1000 + Math.random() * 9000)}`

        try {
            const res = await processMockPayment(order.id, 'SUCCESS', generatedTxCode)
            setOrder(res.data)
            await refreshCartCount()
            setViewState('success')
        } catch (err) {
            setActionError(err.response?.data?.detail || 'Không thể xác nhận giao dịch, vui lòng thử lại.')
        } finally {
            setProcessingAction(null)
        }
    }

    const handleSimulateFailure = async () => {
        if (!order || processingAction) return
        setActionError('')
        setProcessingAction('failed')
        try {
            const res = await processMockPayment(order.id, 'FAILED')
            setOrder(res.data)
            setViewState('failed')
        } catch (err) {
            setActionError(err.response?.data?.detail || 'Không thể cập nhật trạng thái giao dịch.')
        } finally {
            setProcessingAction(null)
        }
    }

    const handleRetryPayment = () => {
        setActionError('')
        setQrImgError(false)
        setSecondsLeft(15 * 60)
        setViewState('gateway')
    }

    const handleSwitchToCod = async () => {
        if (!order || processingAction) return
        setActionError('')
        setProcessingAction('cod')
        try {
            const res = await processMockPayment(order.id, 'SWITCH_COD')
            await refreshCartCount()
            navigate(`/orders/${res.data.id}`, { state: { justPlaced: true } })
        } catch (err) {
            setActionError(err.response?.data?.detail || 'Không thể chuyển sang COD.')
            setProcessingAction(null)
        }
    }

    if (authLoading || loading) {
        return (
            <div className="min-h-[70vh] bg-[#F8FAFC] flex flex-col items-center justify-center p-6 gap-4">
                <Loader2 size={34} className="animate-spin text-[#0E9AA0]" />
                <p className="text-sm font-semibold text-slate-600">Đang kết nối cổng thanh toán...</p>
            </div>
        )
    }

    if (!order) {
        return (
            <div className="max-w-md mx-auto px-6 py-20 text-center">
                <AlertCircle size={40} className="mx-auto text-rose-500 mb-3" />
                <h2 className="font-display text-xl font-bold text-[#111827]">Không tìm thấy đơn hàng</h2>
                <p className="text-sm text-slate-500 mt-1 mb-6">Đơn hàng #{id} không tồn tại hoặc không thuộc tài khoản này.</p>
                <Link
                    to="/orders"
                    className="inline-flex items-center gap-2 bg-[#111827] text-white px-5 py-2.5 rounded-xl text-xs font-bold"
                >
                    <ArrowLeft size={14} />
                    <span>Về lịch sử đơn hàng</span>
                </Link>
            </div>
        )
    }

    const payableAmount = Number(order.grand_total || (order.total + (order.shipping_fee || 0)))
    const isVnpay = order.payment_method === 'VNPAY'
    const vnpayContent = `LUME THANH TOAN DON #${order.id}`
    const vietqrContent = `LUME DH${order.id}`

    const qrImageUrl = isVnpay
        ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(`VNPAY|LUME|ORDER_${order.id}|${payableAmount}|${vnpayContent}`)}`
        : `https://img.vietqr.io/image/${BANK_INFO.bankId}-${BANK_INFO.accountNumber}-compact2.png?amount=${Math.round(payableAmount)}&addInfo=${encodeURIComponent(vietqrContent)}&accountName=${encodeURIComponent(BANK_INFO.accountName)}`

    // 1. Success Result Screen
    if (viewState === 'success') {
        return (
            <div className="bg-[#F8FAFC] min-h-[80vh] py-10 px-4">
                <div className="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-lg p-6 sm:p-8 text-center space-y-6">
                    <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-50">
                        <CheckCircle2 size={44} />
                    </div>

                    <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold mb-2">
                            <ShieldCheck size={13} />
                            Giao dịch đã được xác nhận
                        </span>
                        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827]">
                            Thanh toán thành công!
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Đơn hàng <strong className="text-[#111827]">#{order.id}</strong> của bạn đã được thanh toán và chuyển sang bước chuẩn bị hàng.
                        </p>
                    </div>

                    {/* Transaction Summary Box */}
                    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 text-sm space-y-3 text-left">
                        <div className="flex items-center justify-between">
                            <span className="text-slate-500">Mã giao dịch</span>
                            <span className="font-mono font-bold text-[#111827] bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-xs">
                                {order.transaction_code || `${isVnpay ? 'VNP' : 'VQR'}${order.id}`}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-slate-500">Phương thức</span>
                            <span className="font-bold text-[#0E9AA0]">
                                {isVnpay ? 'Cổng thanh toán VNPay' : 'Chuyển khoản VietQR'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-slate-500">Số sản phẩm</span>
                            <span className="font-semibold text-[#111827]">{order.items?.length || 0} món</span>
                        </div>
                        <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
                            <span className="font-bold text-[#111827]">Số tiền đã thanh toán</span>
                            <span className="font-display text-xl font-extrabold text-emerald-600">
                                {payableAmount.toLocaleString('vi-VN')}đ
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        <Link
                            to={`/orders/${order.id}`}
                            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#111827] hover:bg-slate-800 text-white text-sm font-bold shadow-sm transition-all"
                        >
                            <span>Xem đơn hàng #{order.id}</span>
                        </Link>
                        <Link
                            to="/products"
                            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-teal-50 hover:bg-teal-100 text-[#0E9AA0] border border-teal-200 text-sm font-bold transition-all"
                        >
                            <ShoppingBag size={16} />
                            <span>Tiếp tục mua sắm</span>
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    // 2. Failed / Cancelled Result Screen
    if (viewState === 'failed') {
        return (
            <div className="bg-[#F8FAFC] min-h-[80vh] py-10 px-4">
                <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200/90 shadow-lg p-6 sm:p-8 text-center space-y-6">
                    <div className="w-20 h-20 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto ring-8 ring-rose-50">
                        <XCircle size={44} />
                    </div>

                    <div>
                        <h1 className="font-display text-2xl font-extrabold text-[#111827]">
                            Giao dịch chưa hoàn tất
                        </h1>
                        <p className="text-sm text-slate-500 mt-1.5">
                            Thanh toán cho đơn hàng <strong className="text-[#111827]">#{order.id}</strong> đã bị hủy hoặc chưa thành công. Bạn có thể thử thanh toán lại hoặc đổi sang thanh toán khi nhận hàng (COD).
                        </p>
                    </div>

                    <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-4 text-xs text-rose-800 flex items-center justify-between">
                        <span>Số tiền cần thanh toán</span>
                        <span className="font-display text-base font-extrabold">{payableAmount.toLocaleString('vi-VN')}đ</span>
                    </div>

                    {actionError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                            {actionError}
                        </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            type="button"
                            onClick={handleRetryPayment}
                            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#111827] hover:bg-slate-800 text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
                        >
                            <RefreshCw size={16} className="text-[#2DD4BF]" />
                            <span>Thử thanh toán lại</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleSwitchToCod}
                            disabled={processingAction === 'cod'}
                            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-[#111827] text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
                        >
                            {processingAction === 'cod' ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Truck size={16} />
                            )}
                            <span>Đổi sang COD</span>
                        </button>
                    </div>

                    <Link
                        to={`/orders/${order.id}`}
                        className="inline-block text-xs font-semibold text-slate-500 hover:text-[#111827] underline"
                    >
                        Xem chi tiết đơn hàng #{order.id}
                    </Link>
                </div>
            </div>
        )
    }

    // 3. Active Gateway View (VNPay or VietQR)
    return (
        <div className="bg-[#F8FAFC] min-h-screen py-8 px-4 sm:px-6">
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                    <Link
                        to={`/orders/${order.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#111827] transition-colors"
                    >
                        <ArrowLeft size={14} />
                        <span>Chi tiết đơn hàng #{order.id}</span>
                    </Link>

                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                        <Clock size={14} className="text-amber-600" />
                        <span>Hết hạn sau: {formatCountdown(secondsLeft)}</span>
                    </div>
                </div>

                {isVnpay ? (
                    /* VNPAY Blue-White Gateway */
                    <div className="bg-white rounded-3xl border border-blue-200 shadow-lg overflow-hidden">
                        {/* VNPay Header */}
                        <div className="bg-[#005BAA] text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="bg-white px-3 py-1.5 rounded-xl font-black text-base tracking-tight shadow-xs">
                                    <span className="text-[#E11B22]">VN</span>
                                    <span className="text-[#005BAA]">PAY</span>
                                    <span className="text-slate-400 font-semibold text-xs ml-1">QR</span>
                                </div>
                                <div>
                                    <h1 className="font-bold text-base">Cổng thanh toán VNPAY-QR</h1>
                                    <p className="text-xs text-blue-100">Hỗ trợ hơn 40 ngân hàng & ví điện tử tại Việt Nam</p>
                                </div>
                            </div>
                            <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                                Môi trường giả lập
                            </span>
                        </div>

                        <div className="p-6 sm:p-8 grid md:grid-cols-12 gap-8 items-center">
                            {/* Left: QR Code */}
                            <div className="md:col-span-5 text-center space-y-3">
                                <div className="inline-block p-4 rounded-3xl border-2 border-blue-100 bg-blue-50/30 shadow-xs">
                                    {!qrImgError ? (
                                        <img
                                            src={qrImageUrl}
                                            alt="VNPAY-QR"
                                            onError={() => setQrImgError(true)}
                                            className="w-52 h-52 mx-auto rounded-xl bg-white p-2 object-contain"
                                        />
                                    ) : (
                                        <QrSvgFallback label="VNPAY-QR" />
                                    )}
                                </div>
                                <p className="text-xs font-semibold text-slate-600">
                                    Mở ứng dụng Ngân hàng hoặc Ví VNPAY để quét mã
                                </p>
                            </div>

                            {/* Right: VNPay Order Info */}
                            <div className="md:col-span-7 space-y-4">
                                <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-5 space-y-3.5 text-sm">
                                    <div className="flex items-center justify-between border-b border-blue-100 pb-3">
                                        <span className="text-slate-500">Đơn vị thụ hưởng</span>
                                        <span className="font-bold text-[#111827]">LUMÉ FASHION STORE</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-500">Mã đơn hàng</span>
                                        <span className="font-mono font-bold text-[#005BAA]">#{order.id}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-slate-500 shrink-0">Nội dung</span>
                                        <span className="font-mono font-semibold text-xs text-[#111827] bg-white px-2.5 py-1 rounded-lg border border-blue-100">
                                            {vnpayContent}
                                        </span>
                                    </div>
                                    <div className="pt-3 border-t border-blue-100 flex items-baseline justify-between">
                                        <span className="font-bold text-slate-700">Số tiền thanh toán</span>
                                        <span className="font-display text-2xl sm:text-3xl font-black text-[#005BAA]">
                                            {payableAmount.toLocaleString('vi-VN')}đ
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                    <CreditCard size={14} className="text-[#005BAA] shrink-0" />
                                    <span>Giao dịch an toàn chuẩn bảo mật PCI-DSS quốc tế.</span>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* VIETQR 2-Column Bank Transfer Gateway */
                    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-lg overflow-hidden">
                        {/* VietQR Header */}
                        <div className="bg-gradient-to-r from-[#111827] via-[#134E4A] to-[#0D9488] text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="bg-white px-3 py-1.5 rounded-xl font-black text-sm tracking-tight flex items-center gap-1.5 shadow-xs">
                                    <QrCode size={16} className="text-[#0D9488]" />
                                    <span className="text-[#111827]">Viet</span>
                                    <span className="text-[#0D9488]">QR</span>
                                </div>
                                <div>
                                    <h1 className="font-bold text-base">Chuyển khoản nhanh VietQR 24/7</h1>
                                    <p className="text-xs text-teal-100">Tự động điền sẵn số tiền và nội dung chuyển khoản</p>
                                </div>
                            </div>
                            <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                                Napas 247
                            </span>
                        </div>

                        <div className="p-6 sm:p-8 grid md:grid-cols-12 gap-8 items-start">
                            {/* Left Column: VietQR Code + Countdown */}
                            <div className="md:col-span-5 text-center space-y-3 bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
                                {!qrImgError ? (
                                    <img
                                        src={qrImageUrl}
                                        alt="VietQR chuyển khoản"
                                        onError={() => setQrImgError(true)}
                                        className="w-56 h-56 mx-auto rounded-2xl bg-white p-2 border border-slate-200 object-contain shadow-xs"
                                    />
                                ) : (
                                    <QrSvgFallback label="VietQR Napas 247" />
                                )}

                                <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-slate-600">
                                    <span className="px-2 py-0.5 rounded bg-teal-100 text-[#0D9488]">VietQR</span>
                                    <span>•</span>
                                    <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700">Napas 247</span>
                                </div>
                                <p className="text-xs text-slate-500">
                                    Quét mã bằng App Ngân hàng bất kỳ để thanh toán tức thì
                                </p>
                            </div>

                            {/* Right Column: Bank Transfer Details with Copy Buttons */}
                            <div className="md:col-span-7 space-y-3">
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                                    <Building2 size={14} className="text-[#14B8A6]" />
                                    <span>Thông tin chuyển khoản thủ công</span>
                                </div>

                                {[
                                    { key: 'bank', label: 'Ngân hàng', value: BANK_INFO.bankName },
                                    { key: 'holder', label: 'Chủ tài khoản', value: BANK_INFO.accountName },
                                    { key: 'acc', label: 'Số tài khoản', value: BANK_INFO.accountNumber, mono: true },
                                    {
                                        key: 'amount',
                                        label: 'Số tiền chính xác',
                                        value: `${payableAmount.toLocaleString('vi-VN')}đ`,
                                        copyRaw: Math.round(payableAmount),
                                        highlight: true,
                                    },
                                    { key: 'content', label: 'Nội dung chuyển khoản', value: vietqrContent, mono: true, highlight: true },
                                ].map((row) => (
                                    <div
                                        key={row.key}
                                        className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80"
                                    >
                                        <div className="min-w-0">
                                            <span className="text-[11px] font-medium text-slate-400 block">{row.label}</span>
                                            <span
                                                className={`text-sm font-bold block truncate mt-0.5 ${
                                                    row.mono ? 'font-mono' : ''
                                                } ${row.highlight ? 'text-[#0E9AA0]' : 'text-[#111827]'}`}
                                            >
                                                {row.value}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleCopy(row.key, row.copyRaw ?? row.value)}
                                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all shrink-0 cursor-pointer ${
                                                copiedField === row.key
                                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#14B8A6] hover:text-[#0E9AA0]'
                                            }`}
                                        >
                                            {copiedField === row.key ? (
                                                <>
                                                    <Check size={13} />
                                                    <span>Đã chép</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy size={13} />
                                                    <span>Sao chép</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Mock Payment Demo Control Panel */}
                <div className="bg-white rounded-3xl border-2 border-dashed border-teal-300/80 p-5 sm:p-6 space-y-4 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0E9AA0]">
                                Khu vực điều khiển giả lập (Demo đồ án)
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Mô phỏng phản hồi từ cổng thanh toán hoặc ngân hàng cho đơn hàng #{order.id}.
                            </p>
                        </div>
                    </div>

                    {actionError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                            <AlertCircle size={15} />
                            <span>{actionError}</span>
                        </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            type="button"
                            onClick={handleSimulateSuccess}
                            disabled={Boolean(processingAction)}
                            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md transition-all disabled:opacity-60 cursor-pointer"
                        >
                            {processingAction === 'success' ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    <span>Đang kiểm tra giao dịch (1.5s)...</span>
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 size={18} />
                                    <span>Xác nhận đã thanh toán thành công (Giả lập)</span>
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleSimulateFailure}
                            disabled={Boolean(processingAction)}
                            className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-sm font-bold transition-all disabled:opacity-60 cursor-pointer"
                        >
                            {processingAction === 'failed' ? (
                                <Loader2 size={17} className="animate-spin" />
                            ) : (
                                <XCircle size={17} />
                            )}
                            <span>Giả lập thanh toán thất bại / Hủy</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default MockPayment

