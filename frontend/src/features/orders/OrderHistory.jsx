import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getMyOrders } from './api'

const statusLabels = {
    pending: 'Chờ xử lý',
    paid: 'Đã thanh toán',
    shipped: 'Đang giao hàng',
    completed: 'Hoàn tất',
    cancelled: 'Đã hủy',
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

    if (authLoading || loading) return <p className="px-6 md:px-12 py-16 text-ink/50">Đang tải...</p>

    return (
        <div className="px-6 md:px-12 py-12 max-w-3xl mx-auto">
            <h1 className="font-display text-3xl font-bold mb-8">Đơn hàng của tôi</h1>

            {orders.length === 0 ? (
                <p className="text-ink/60">Bạn chưa có đơn hàng nào.</p>
            ) : (
                <div className="space-y-4">
                    {orders.map((order) => (
                        <Link
                            key={order.id}
                            to={`/orders/${order.id}`}
                            className="flex items-center justify-between border border-base-alt rounded-2xl p-5 hover:border-brand transition-colors"
                        >
                            <div>
                                <p className="font-medium">Đơn hàng #{order.id}</p>
                                <p className="text-sm text-ink/50">
                                    {new Date(order.order_date).toLocaleDateString('vi-VN')} · {order.items.length} sản phẩm
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="font-semibold text-brand-dark">
                                    {(order.total + order.shipping_fee).toLocaleString('vi-VN')}đ
                                </p>
                                <span className="text-xs bg-base-alt px-2.5 py-1 rounded-full">
                                    {statusLabels[order.status] || order.status}
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    )
}

export default OrderHistory