import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import { useAuth } from '../auth/AuthContext'
import { getProductById } from '../products/api'
import { getCart, removeCartItem, updateCartItem } from './api'
import { useCart } from './CartContext'

function Cart() {
    const { user, loading: authLoading } = useAuth()
    const { refreshCartCount } = useCart()
    const navigate = useNavigate()

    const [items, setItems] = useState([])
    const [selectedIds, setSelectedIds] = useState([])
    const [loading, setLoading] = useState(true)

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
            setItems(detailedItems)
            setSelectedIds((prev) => {
                const existingIds = detailedItems.map((i) => i.id)
                // Lần đầu tải: mặc định chọn hết. Các lần sau: giữ lựa chọn cũ, bỏ id đã bị xóa
                return prev.length === 0 ? existingIds : prev.filter((id) => existingIds.includes(id))
            })
        } catch (err) {
            console.error('Lỗi tải giỏ hàng:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/login')
            return
        }
        if (user) loadCart()
    }, [user, authLoading])

    const toggleSelect = (itemId) => {
        setSelectedIds((prev) =>
            prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
        )
    }

    const handleQuantityChange = async (itemId, newQuantity) => {
        if (newQuantity < 1) return
        await updateCartItem(itemId, newQuantity)
        loadCart()
    }

    const handleRemove = async (itemId) => {
        await removeCartItem(itemId)
        setSelectedIds((prev) => prev.filter((id) => id !== itemId))
        loadCart()
        refreshCartCount()
    }

    const selectedItems = items.filter((item) => selectedIds.includes(item.id))
    const total = selectedItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0)

    const handleCheckout = () => {
        navigate('/checkout', { state: { itemIds: selectedIds } })
    }

    if (authLoading || loading) {
        return <p className="px-6 md:px-12 py-16 text-ink/50">Đang tải giỏ hàng...</p>
    }

    if (items.length === 0) {
        return (
            <div className="px-6 md:px-12 py-24 text-center">
                <ShoppingBag size={40} className="mx-auto mb-4 text-ink/30" />
                <p className="text-ink/60 mb-6">Giỏ hàng của bạn đang trống.</p>
                <Link to="/products" className="inline-block bg-ink text-white px-7 py-3 rounded-full font-medium hover:bg-brand-dark transition-colors">
                    Khám phá sản phẩm
                </Link>
            </div>
        )
    }

    return (
        <div className="px-6 md:px-12 py-12 grid lg:grid-cols-3 gap-12">
            <div className="lg:col-span-2 space-y-4">
                <h1 className="font-display text-3xl font-bold mb-6">Giỏ hàng của bạn</h1>

                {items.map((item) => (
                    <div key={item.id} className="flex items-center gap-4 border-b border-base-alt pb-4">

                        <input
                            type="checkbox"
                            checked={selectedIds.includes(item.id)}
                            onChange={() => toggleSelect(item.id)}
                            className="w-4.5 h-4.5 accent-brand-dark flex-shrink-0 cursor-pointer"
                            aria-label={`Chọn ${item.product.name}`}
                        />

                        <div className="w-20 h-20 rounded-xl bg-brand flex-shrink-0 overflow-hidden border border-base-alt">
                            {item.product.images && item.product.images.length > 0 ? (
                                <img
                                    src={getImageUrl(item.product.images[0].image_url)}
                                    alt={item.product.name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-ink/30 text-xs">
                                    No image
                                </div>
                            )}
                        </div>

                        <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{item.product.name}</p>
                            {item.variant_id && (
                                <p className="text-xs text-ink/50">
                                    Màu: {item.product.variants?.find((v) => v.id === item.variant_id)?.color_name || '—'}
                                </p>
                            )}
                            <p className="text-sm text-ink/60">{item.product.price.toLocaleString('vi-VN')}đ</p>
                        </div>

                        <div className="flex items-center border border-base-alt rounded-full">
                            <button onClick={() => handleQuantityChange(item.id, item.quantity - 1)} className="p-2.5 hover:text-brand-dark" aria-label="Giảm số lượng">
                                <Minus size={14} />
                            </button>
                            <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                            <button onClick={() => handleQuantityChange(item.id, item.quantity + 1)} className="p-2.5 hover:text-brand-dark" aria-label="Tăng số lượng">
                                <Plus size={14} />
                            </button>
                        </div>

                        <p className="font-semibold w-28 text-right">
                            {(item.product.price * item.quantity).toLocaleString('vi-VN')}đ
                        </p>

                        <button onClick={() => handleRemove(item.id)} aria-label="Xóa khỏi giỏ hàng" className="text-ink/40 hover:text-red-500 transition-colors">
                            <Trash2 size={18} />
                        </button>
                    </div>
                ))}
            </div>

            <div className="bg-base-alt rounded-2xl p-6 h-fit">
                <h2 className="font-display text-xl font-bold mb-2">Tóm tắt đơn hàng</h2>
                <p className="text-xs text-ink/50 mb-4">Đã chọn {selectedItems.length}/{items.length} sản phẩm</p>
                <div className="flex justify-between text-sm mb-2">
                    <span className="text-ink/60">Tạm tính</span>
                    <span className="font-medium">{total.toLocaleString('vi-VN')}đ</span>
                </div>
                <div className="flex justify-between text-sm mb-4">
                    <span className="text-ink/60">Vận chuyển</span>
                    <span className="font-medium">{total >= 500000 ? 'Miễn phí' : '30.000đ'}</span>
                </div>
                <div className="flex justify-between items-center border-t border-ink/10 pt-4 mb-6">
                    <span className="font-semibold">Tổng cộng</span>
                    <span className="font-display text-xl font-bold text-brand-dark">
                        {(total >= 500000 ? total : total + 30000).toLocaleString('vi-VN')}đ
                    </span>
                </div>
                <button
                    onClick={handleCheckout}
                    disabled={selectedItems.length === 0}
                    className="w-full bg-ink text-white py-3.5 rounded-full font-medium hover:bg-brand-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    Tiến hành đặt hàng
                </button>
            </div>
        </div>
    )
}

export default Cart