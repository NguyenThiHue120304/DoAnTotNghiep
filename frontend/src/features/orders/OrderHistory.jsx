import {
    ArrowRight,
    Calendar,
    CheckCircle2,
    Clock,
    CreditCard,
    Package,
    PackageOpen,
    ShoppingBag,
    Truck,
    XCircle
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getMyOrders } from './api'
import { PaymentMethodBadge, PaymentStatusBadge } from './paymentBadges'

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

function OrderHistory() {
    const { user, loading: authLoading } = useAuth()
    const navigate = useNavigate()
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/login')
            return
        }
        if (user) {
            getMyOrders()
                .then((res) => setOrders(res.data))
                .finally(() => setLoading(false))
        }
    }, [user, authLoading])

    if (authLoading || loading) {
        return (
            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-6">
                <div className="h-8 bg-slate-200 rounded w-48" />
                <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-28 bg-slate-100 rounded-2xl" />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-12 space-y-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-150">
                <div>
                    <h1 className="font-display text-3xl font-extrabold text-ink tracking-tight">
                        Đơn hàng của tôi
                    </h1>
                    <p className="text-slate-500 text-sm mt-1">
                        Theo dõi tình trạng các đơn hàng đã đặt tại LUMÉ.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <span className="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                        {orders.length} đơn hàng
                    </span>
                </div>
            </div>

            {/* Empty State */}
            {orders.length === 0 ? (
                <div className="text-center py-20 px-6 bg-slate-50 rounded-3xl border border-dashed border-slate-200 max-w-md mx-auto">
                    <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                        <PackageOpen size={32} />
                    </div>
                    <h3 className="font-display text-lg font-bold text-ink">Bạn chưa có đơn hàng nào</h3>
                    <p className="text-sm text-slate-500 mt-1 mb-6">
                        Hãy bắt đầu chọn sắm những bộ trang phục thời thượng ngay hôm nay.
                    </p>
                    <Link
                        to="/products"
                        className="inline-flex items-center gap-2 bg-ink text-white px-6 py-3 rounded-full text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                        <ShoppingBag size={15} />
                        <span>Mua sắm ngay</span>
                    </Link>
                </div>
            ) : (
                /* Orders List */
                <div className="space-y-4">
                    {orders.map((order) => (
                        <Link
                            key={order.id}
                            to={`/orders/${order.id}`}
                            className="group block bg-white border border-slate-200/90 hover:border-brand rounded-3xl p-5 sm:p-6 transition-all duration-300 shadow-2xs hover:shadow-lg hover:-translate-y-0.5"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-brand/20 group-hover:text-brand-dark flex items-center justify-center shrink-0 transition-colors">
                                            <Package size={18} />
                                        </div>
                                        <div>
                                            <p className="font-bold text-base text-ink group-hover:text-brand-dark transition-colors">
                                                Đơn hàng #{order.id}
                                            </p>
                                            <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                                                <Calendar size={13} />
                                                <span>{new Date(order.order_date).toLocaleDateString('vi-VN')}</span>
                                                <span>·</span>
                                                <span>{order.items?.length || 0} sản phẩm</span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                                <PaymentMethodBadge method={order.payment_method} />
                                                <PaymentStatusBadge status={order.payment_status} />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                                    <OrderStatusBadge status={order.status} />
                                    <p className="font-display text-lg font-extrabold text-ink">
                                        {(order.total + order.shipping_fee).toLocaleString('vi-VN')}
                                        <span className="text-xs font-semibold text-brand-dark ml-0.5">đ</span>
                                    </p>
                                </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end text-xs font-semibold text-slate-500 group-hover:text-brand-dark transition-colors gap-1">
                                <span>Xem chi tiết</span>
                                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}

export default OrderHistory
