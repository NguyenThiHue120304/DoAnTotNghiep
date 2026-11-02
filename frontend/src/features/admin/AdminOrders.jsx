import { useEffect, useState } from 'react'
import { getAllOrders, updateOrderStatus } from './api'

const statusOptions = ['pending', 'paid', 'shipped', 'completed', 'cancelled']
const statusLabels = {
    pending: 'Chờ xử lý', paid: 'Đã thanh toán', shipped: 'Đang giao hàng',
    completed: 'Hoàn tất', cancelled: 'Đã hủy',
}

function AdminOrders() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [updatingId, setUpdatingId] = useState(null)

    const loadOrders = () => {
        setLoading(true)
        getAllOrders().then((res) => setOrders(res.data)).finally(() => setLoading(false))
    }

    useEffect(() => {
        loadOrders()
    }, [])

    const handleStatusChange = async (orderId, newStatus) => {
        setUpdatingId(orderId)
        try {
            await updateOrderStatus(orderId, newStatus)
            loadOrders()
        } finally {
            setUpdatingId(null)
        }
    }

    return (
        <div>
            <h1 className="font-display text-2xl font-bold mb-6">Quản lý đơn hàng</h1>

            <div className="bg-white rounded-2xl overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-ink/50 border-b border-base-alt">
                            <th className="px-5 py-3 font-medium">Mã đơn</th>
                            <th className="px-5 py-3 font-medium">Ngày đặt</th>
                            <th className="px-5 py-3 font-medium">Số SP</th>
                            <th className="px-5 py-3 font-medium">Tổng tiền</th>
                            <th className="px-5 py-3 font-medium">Trạng thái</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={5} className="px-5 py-6 text-ink/40">Đang tải...</td></tr>
                        ) : orders.length === 0 ? (
                            <tr><td colSpan={5} className="px-5 py-6 text-ink/40">Chưa có đơn hàng nào.</td></tr>
                        ) : (
                            orders.map((order) => (
                                <tr key={order.id} className="border-b border-base-alt last:border-0">
                                    <td className="px-5 py-3 font-medium">#{order.id}</td>
                                    <td className="px-5 py-3 text-ink/60">
                                        {new Date(order.order_date).toLocaleDateString('vi-VN')}
                                    </td>
                                    <td className="px-5 py-3">{order.items.length}</td>
                                    <td className="px-5 py-3 font-medium">
                                        {(order.total + order.shipping_fee).toLocaleString('vi-VN')}đ
                                    </td>
                                    <td className="px-5 py-3">
                                        <select
                                            value={order.status}
                                            disabled={updatingId === order.id}
                                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                            className="px-3 py-1.5 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50"
                                        >
                                            {statusOptions.map((s) => (
                                                <option key={s} value={s}>{statusLabels[s]}</option>
                                            ))}
                                        </select>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export default AdminOrders