import { CheckCircle2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getOrderById } from './api'

const statusLabels = {
    pending: 'Chờ xử lý',
    paid: 'Đã thanh toán',
    shipped: 'Đang giao hàng',
    completed: 'Hoàn tất',
    cancelled: 'Đã hủy',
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

    if (loading) return <p className="px-6 md:px-12 py-16 text-ink/50">Đang tải...</p>
    if (!order) return <p className="px-6 md:px-12 py-16 text-ink/50">Không tìm thấy đơn hàng.</p>

    return (
        <div className="px-6 md:px-12 py-12 max-w-2xl mx-auto">
            {location.state?.justPlaced && (
                <div className="flex items-center gap-3 bg-emerald-50 text-emerald-700 px-5 py-4 rounded-2xl mb-8">
                    <CheckCircle2 size={22} />
                    <p className="font-medium text-sm">Đặt hàng thành công! Cảm ơn bạn đã mua sắm tại LUMÉ.</p>
                </div>
            )}

            <div className="flex items-center justify-between mb-6">
                <h1 className="font-display text-2xl font-bold">Đơn hàng #{order.id}</h1>
                <span className="text-xs font-medium bg-base-alt px-3 py-1.5 rounded-full">
                    {statusLabels[order.status] || order.status}
                </span>
            </div>

            <div className="bg-base-alt rounded-2xl p-6 mb-6">
                <div className="space-y-3">
                    {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                            <span className="text-ink/70">
                                Sản phẩm #{item.product_id} <span className="text-ink/40">× {item.quantity}</span>
                            </span>
                            <span className="font-medium">
                                {(item.price * item.quantity).toLocaleString('vi-VN')}đ
                            </span>
                        </div>
                    ))}
                </div>
                <div className="border-t border-ink/10 mt-4 pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-ink/60">Tạm tính</span>
                        <span>{order.total.toLocaleString('vi-VN')}đ</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-ink/60">Phí vận chuyển</span>
                        <span>{order.shipping_fee === 0 ? 'Miễn phí' : `${order.shipping_fee.toLocaleString('vi-VN')}đ`}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                        <span className="font-semibold">Tổng cộng</span>
                        <span className="font-display text-xl font-bold text-brand-dark">
                            {(order.total + order.shipping_fee).toLocaleString('vi-VN')}đ
                        </span>
                    </div>
                </div>
            </div>

            <Link to="/products" className="text-sm font-medium text-brand-dark hover:underline">
                ← Tiếp tục mua sắm
            </Link>
        </div>
    )
}

export default OrderDetail