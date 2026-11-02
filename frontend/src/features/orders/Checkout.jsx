import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCart } from '../cart/api'
import { useCart } from '../cart/CartContext'
import { getProductById } from '../products/api'
import { createOrder } from './api'

function Checkout() {
    const { user, loading: authLoading } = useAuth()
    const { refreshCartCount } = useCart()
    const navigate = useNavigate()
    const location = useLocation()
    const requestedItemIds = location.state?.itemIds

    const [items, setItems] = useState([])
    const [loading, setLoading] = useState(true)
    const [placing, setPlacing] = useState(false)
    const [error, setError] = useState(null)

    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/login')
            return
        }
        if (user) loadCart()
    }, [user, authLoading])

    const loadCart = async () => {
        setLoading(true)
        try {
            const cartRes = await getCart()
            const detailedItems = await Promise.all(
                cartRes.data.items.map(async (item) => {
                    const productRes = await getProductById(item.product_id)
                    return { ...item, product: productRes.data }
                })
            )
            const filtered = requestedItemIds
                ? detailedItems.filter((item) => requestedItemIds.includes(item.id))
                : detailedItems
            setItems(filtered)
        } finally {
            setLoading(false)
        }
    }

    const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
    const shippingFee = total >= 500000 ? 0 : 30000
    const grandTotal = total + shippingFee

    const handlePlaceOrder = async () => {
        setError(null)
        setPlacing(true)
        try {
            const res = await createOrder(items.map((item) => item.id))
            await refreshCartCount()
            navigate(`/orders/${res.data.id}`, { state: { justPlaced: true } })
        } catch {
            setError('Không thể đặt hàng, vui lòng thử lại.')
            setPlacing(false)
        }
    }

    return (
        <div className="px-6 md:px-12 py-12 max-w-2xl mx-auto">
            <h1 className="font-display text-3xl font-bold mb-8">Xác nhận đơn hàng</h1>

            <div className="bg-base-alt rounded-2xl p-6 mb-6">
                <h2 className="font-semibold mb-4">Sản phẩm ({items.length})</h2>
                <div className="space-y-3">
                    {items.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                            <span className="text-ink/70">
                                {item.product.name} <span className="text-ink/40">× {item.quantity}</span>
                            </span>
                            <span className="font-medium">
                                {(item.product.price * item.quantity).toLocaleString('vi-VN')}đ
                            </span>
                        </div>
                    ))}
                </div>

                <div className="border-t border-ink/10 mt-4 pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-ink/60">Tạm tính</span>
                        <span>{total.toLocaleString('vi-VN')}đ</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-ink/60">Phí vận chuyển</span>
                        <span>{shippingFee === 0 ? 'Miễn phí' : `${shippingFee.toLocaleString('vi-VN')}đ`}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                        <span className="font-semibold">Tổng thanh toán</span>
                        <span className="font-display text-xl font-bold text-brand-dark">
                            {grandTotal.toLocaleString('vi-VN')}đ
                        </span>
                    </div>
                </div>
            </div>

            <div className="bg-base-alt rounded-2xl p-6 mb-6">
                <h2 className="font-semibold mb-2">Phương thức thanh toán</h2>
                <p className="text-sm text-ink/60">Thanh toán khi nhận hàng (COD)</p>
            </div>

            {error && <p className="text-sm text-red-500 font-medium mb-4">{error}</p>}

            <button
                onClick={handlePlaceOrder}
                disabled={placing}
                className="w-full bg-ink text-white py-4 rounded-full font-medium hover:bg-brand-dark transition-colors disabled:opacity-50"
            >
                {placing ? 'Đang xử lý...' : `Đặt hàng · ${grandTotal.toLocaleString('vi-VN')}đ`}
            </button>
        </div>
    )
}

export default Checkout