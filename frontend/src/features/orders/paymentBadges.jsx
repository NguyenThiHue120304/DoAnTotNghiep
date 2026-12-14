import { AlertTriangle, CheckCircle2, Clock, CreditCard, QrCode, Truck } from 'lucide-react'

export const PAYMENT_METHOD_CONFIG = {
    COD: {
        label: 'COD',
        fullLabel: 'Thanh toán khi nhận hàng (COD)',
        icon: Truck,
        className: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    VNPAY: {
        label: 'VNPay',
        fullLabel: 'Cổng thanh toán VNPay',
        icon: CreditCard,
        className: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    VIETQR: {
        label: 'VietQR',
        fullLabel: 'Chuyển khoản VietQR',
        icon: QrCode,
        className: 'bg-teal-50 text-teal-700 border-teal-200',
    },
}

export const PAYMENT_STATUS_CONFIG = {
    PAID: {
        label: 'Đã thanh toán',
        icon: CheckCircle2,
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
    },
    UNPAID: {
        label: 'Chưa thanh toán',
        icon: Clock,
        className: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500',
    },
    FAILED: {
        label: 'Thất bại',
        icon: AlertTriangle,
        className: 'bg-rose-50 text-rose-700 border-rose-200',
        dot: 'bg-rose-500',
    },
}

export function PaymentMethodBadge({ method = 'COD' }) {
    const key = (method || 'COD').toUpperCase()
    const cfg = PAYMENT_METHOD_CONFIG[key] || PAYMENT_METHOD_CONFIG.COD
    const Icon = cfg.icon

    return (
        <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cfg.className}`}
        >
            <Icon size={11} />
            <span>{cfg.label}</span>
        </span>
    )
}

export function PaymentStatusBadge({ status = 'UNPAID' }) {
    const key = (status || 'UNPAID').toUpperCase()
    const cfg = PAYMENT_STATUS_CONFIG[key] || PAYMENT_STATUS_CONFIG.UNPAID
    const Icon = cfg.icon

    return (
        <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cfg.className}`}
        >
            <Icon size={11} />
            <span>{cfg.label}</span>
        </span>
    )
}

