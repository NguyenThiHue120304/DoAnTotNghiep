import {
    AlertCircle,
    ArrowLeft,
    Calendar,
    CheckCircle2,
    Clock,
    CreditCard,
    Package,
    ShoppingBag,
    Truck,
    XCircle
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getOrderById } from './api'
import { PAYMENT_METHOD_CONFIG, PaymentMethodBadge, PaymentStatusBadge } from './paymentBadges'

const statusConfig = {
    pending: { label: 'Chờ xử lý', icon: Clock, className: 'bg-amber-50 text-amber-700 border-amber-200' },
    paid: { label: 'Đã thanh toán', icon: CreditCard, className: 'bg-blue-50 text-blue-700 border-blue-200' },
    shipped: { label: 'Đang giao hàng', icon: Truck, className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    completed: { label: 'Hoàn tất', icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    cancelled: { label: 'Đã hủy', icon: XCircle, className: 'bg-red-50 text-red-700 border-red-200' },
}

function OrderStatusBadge({ status }) {
    const config = statusConfig[status] || {
        label: status,
        icon: Clock,
        className: 'bg-slate-100 text-slate-700 border-slate-200',
    }
    const Icon = config.icon

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${config.className}`}
        >
            <Icon size={13} />
            <span>{config.label}</span>
        </span>
    )
}

function OrderDetail() {
    const { id } = useParams()
    const location = useLocation()
    const [order, setOrder] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        getOrderById(id)
            .then((res) => setOrder(res.data))
            .finally(() => setLoading(false))
    }, [id])

    if (loading) {
        return (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-6">
                <div className="h-8 bg-slate-200 rounded w-48" />
                <div className="h-64 bg-slate-100 rounded-3xl" />
            </div>
        )
    }

    if (!order) {
        return (
            <div className="max-w-md mx-auto px-6 py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                    <AlertCircle size={32} />
                </div>
                <h2 className="font-display text-2xl font-bold text-ink">Không tìm thấy đơn hàng</h2>
                <p className="text-sm text-slate-500 mt-2 mb-6">
                    Mã đơn hàng #{id} không tồn tại hoặc bạn không có quyền xem đơn này.
                </p>
                <Link
                    to="/orders"
                    className="inline-flex items-center gap-2 bg-ink text-white px-6 py-3 rounded-full text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                    <ArrowLeft size={16} />
                    <span>Về danh sách đơn hàng</span>
                </Link>
            </div>
        )
    }

    return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
            {/* Just Placed Success Banner */}
            {location.state?.justPlaced && (
                <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-6 rounded-3xl shadow-lg flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={28} className="text-white" />
                    </div>
                    <div>
                        <h2 className="font-display text-lg font-bold">Đặt hàng thành công!</h2>
                        <p className="text-xs text-emerald-50 mt-0.5">
                            Cảm ơn bạn đã lựa chọn LUMÉ. Nhân viên tư vấn sẽ liên hệ bạn sớm để tiến hành giao hàng.
                        </p>
                    </div>
                </div>
            )}

            {/* Back Link */}
            <Link
                to="/orders"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-ink transition-colors"
            >
                <ArrowLeft size={14} />
                <span>Quay lại lịch sử đơn hàng</span>
            </Link>

            {/* Order Info Card */}
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xs">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-150">
                    <div>
                        <span className="text-xs text-slate-400 font-medium">Chi tiết mua sắm</span>
                        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
                            Đơn hàng #{order.id}
                        </h1>
                        {order.order_date && (
                            <p className="flex items-center gap-1.5 text-xs text-slate-500 mt-1 font-medium">
                                <Calendar size={13} />
                                <span>Ngày đặt: {new Date(order.order_date).toLocaleString('vi-VN')}</span>
                            </p>
                        )}
                    </div>

                    <div className="self-start sm:self-auto flex flex-wrap items-center gap-2">
                        <PaymentMethodBadge method={order.payment_method} />
                        <PaymentStatusBadge status={order.payment_status} />
                        <OrderStatusBadge status={order.status} />
                    </div>
                </div>

                {/* Items List */}
                <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Danh sách sản phẩm ({order.items.length})
                    </p>

                    <div className="divide-y divide-slate-100">
                        {order.items.map((item) => (
                            <div key={item.id} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                                        <Package size={18} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-semibold text-ink truncate">
                                            Sản phẩm #{item.product_id}
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            {item.price.toLocaleString('vi-VN')}đ × {item.quantity}
                                        </p>
                                    </div>
                                </div>

                                <span className="font-bold text-ink whitespace-nowrap">
                                    {(item.price * item.quantity).toLocaleString('vi-VN')}đ
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Invoice Totals */}
                <div className="border-t border-slate-150 pt-5 space-y-2.5 text-sm bg-slate-50/70 p-5 rounded-2xl">
                    <div className="flex justify-between text-slate-600">
                        <span>Tạm tính</span>
                        <span className="font-semibold text-slate-800">{order.total.toLocaleString('vi-VN')}đ</span>
                    </div>

                    <div className="flex justify-between text-slate-600">
                        <span>Phí vận chuyển</span>
                        <span className="font-semibold text-slate-800">
                            {order.shipping_fee === 0 ? (
                                <span className="text-emerald-600 font-bold">Miễn phí</span>
                            ) : (
                                `${order.shipping_fee.toLocaleString('vi-VN')}đ`
                            )}
                        </span>
                    </div>

                    <div className="border-t border-slate-200/80 pt-3 flex justify-between items-baseline">
                        <span className="font-bold text-slate-800 text-base">Tổng giá trị đơn hàng</span>
                        <span className="font-display text-2xl font-extrabold text-brand-dark">
                            {(order.total + order.shipping_fee).toLocaleString('vi-VN')}đ
                        </span>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-xs text-slate-500 space-y-1">
                        <p>
                            Phương thức:{' '}
                            <strong className="text-[#111827]">
                                {PAYMENT_METHOD_CONFIG[(order.payment_method || 'COD').toUpperCase()]?.fullLabel || 'Thanh toán khi nhận hàng (COD)'}
                            </strong>
                        </p>
                        {order.transaction_code && (
                            <p>
                                Mã giao dịch:{' '}
                                <span className="font-mono font-bold text-[#0E9AA0]">{order.transaction_code}</span>
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {(order.payment_method === 'VNPAY' || order.payment_method === 'VIETQR') &&
                            order.payment_status !== 'PAID' &&
                            order.status !== 'cancelled' && (
                                <Link
                                    to={`/payment/${order.id}`}
                                    className="inline-flex items-center gap-2 bg-[#14B8A6] hover:bg-[#0D9488] text-white px-5 py-3 rounded-full text-xs font-bold transition-colors shadow-xs"
                                >
                                    <CreditCard size={14} />
                                    <span>
                                        {order.payment_status === 'FAILED' ? 'Thử thanh toán lại' : 'Thanh toán ngay'}
                                    </span>
                                </Link>
                            )}

                        <Link
                            to="/products"
                            className="inline-flex items-center gap-2 bg-ink text-white px-6 py-3 rounded-full text-xs font-semibold hover:bg-slate-800 transition-colors shadow-xs"
                        >
                            <ShoppingBag size={14} />
                            <span>Tiếp tục mua sắm</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default OrderDetail
