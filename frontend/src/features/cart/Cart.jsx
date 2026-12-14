import {
    ArrowRight,
    CheckCircle2,
    Minus,
    Plus,
    RotateCcw,
    ShieldCheck,
    ShoppingBag,
    Trash2,
    Truck
} from 'lucide-react'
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

    const toggleSelectAll = () => {
        if (selectedIds.length === items.length) {
            setSelectedIds([])
        } else {
            setSelectedIds(items.map((i) => i.id))
        }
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
    const freeShippingThreshold = 500000
    const remainingForFreeShipping = Math.max(0, freeShippingThreshold - total)
    const freeShippingProgress = Math.min(100, Math.round((total / freeShippingThreshold) * 100))
    const shippingFee = total >= freeShippingThreshold || total === 0 ? 0 : 30000
    const grandTotal = total + shippingFee

    const handleCheckout = () => {
        navigate('/checkout', { state: { itemIds: selectedIds } })
    }

    if (authLoading || loading) {
        return (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12 animate-pulse space-y-6">
                <div className="h-8 bg-slate-200 rounded w-48" />
                <div className="grid lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-8 space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-28 bg-slate-100 rounded-2xl" />
                        ))}
                    </div>
                    <div className="lg:col-span-4 h-64 bg-slate-100 rounded-2xl" />
                </div>
            </div>
        )
    }

    if (items.length === 0) {
        return (
            <div className="max-w-lg mx-auto px-6 py-20 text-center">
                <div className="w-20 h-20 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-5 shadow-2xs">
                    <ShoppingBag size={36} />
                </div>
                <h1 className="font-display text-2xl font-bold text-ink">Giỏ hàng của bạn đang trống</h1>
                <p className="text-slate-500 text-sm mt-2 mb-8 leading-relaxed">
                    Bạn chưa thêm sản phẩm nào vào giỏ. Hãy dạo quanh cửa hàng để chọn cho mình những món đồ ưng ý nhất!
                </p>
                <Link
                    to="/products"
                    className="inline-flex items-center gap-2 bg-ink text-white px-8 py-3.5 rounded-full text-sm font-semibold hover:bg-slate-800 transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5"
                >
                    <span>Khám phá sản phẩm ngay</span>
                    <ArrowRight size={16} />
                </Link>
            </div>
        )
    }

    const isAllSelected = items.length > 0 && selectedIds.length === items.length

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-12 space-y-8">
            {/* Checkout Process Stepper */}
            <div className="flex items-center justify-center gap-4 sm:gap-8 pb-4">
                <div className="flex items-center gap-2 text-sm font-bold text-ink">
                    <span className="w-7 h-7 rounded-full bg-ink text-brand flex items-center justify-center text-xs">
                        1
                    </span>
                    <span>Giỏ hàng</span>
                </div>
                <span className="w-8 sm:w-16 h-0.5 bg-slate-200" />
                <div className="flex items-center gap-2 text-sm font-medium text-slate-400">
                    <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xs">
                        2
                    </span>
                    <span>Thanh toán</span>
                </div>
                <span className="w-8 sm:w-16 h-0.5 bg-slate-200" />
                <div className="flex items-center gap-2 text-sm font-medium text-slate-400">
                    <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xs">
                        3
                    </span>
                    <span>Hoàn tất</span>
                </div>
            </div>

            {/* Main Cart Grid */}
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                {/* Left: Item List */}
                <div className="lg:col-span-8 space-y-4">
                    {/* Select All Bar */}
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 flex items-center justify-between">
                        <label className="flex items-center gap-3 cursor-pointer select-none text-xs sm:text-sm font-semibold text-slate-700">
                            <input
                                type="checkbox"
                                checked={isAllSelected}
                                onChange={toggleSelectAll}
                                className="w-4 h-4 rounded text-ink accent-brand-dark cursor-pointer"
                            />
                            <span>Chọn tất cả ({items.length} sản phẩm)</span>
                        </label>

                        <span className="text-xs text-slate-500">
                            Đã chọn: <strong className="text-ink">{selectedIds.length}</strong>
                        </span>
                    </div>

                    {/* Cart Items Cards */}
                    <div className="space-y-3">
                        {items.map((item) => {
                            const isSelected = selectedIds.includes(item.id)
                            const variant = item.product.variants?.find((v) => v.id === item.variant_id)

                            return (
                                <div
                                    key={item.id}
                                    className={`bg-white rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 transition-all ${
                                        isSelected
                                            ? 'border-slate-300 shadow-2xs'
                                            : 'border-slate-150 opacity-80'
                                    }`}
                                >
                                    {/* Checkbox */}
                                    <div className="flex items-center self-start sm:self-center">
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => toggleSelect(item.id)}
                                            className="w-4 h-4 rounded text-ink accent-brand-dark cursor-pointer"
                                            aria-label={`Chọn ${item.product.name}`}
                                        />
                                    </div>

                                    {/* Thumbnail */}
                                    <Link
                                        to={`/products/${item.product.id}`}
                                        className="w-20 h-24 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-150 shrink-0 self-start sm:self-center"
                                    >
                                        {item.product.images && item.product.images.length > 0 ? (
                                            <img
                                                src={getImageUrl(item.product.images[0].image_url)}
                                                alt={item.product.name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                                                No image
                                            </div>
                                        )}
                                    </Link>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0 space-y-1">
                                        <Link
                                            to={`/products/${item.product.id}`}
                                            className="font-semibold text-sm sm:text-base text-ink hover:text-brand-dark transition-colors line-clamp-1"
                                        >
                                            {item.product.name}
                                        </Link>

                                        {variant && (
                                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                                                <span>Màu: {variant.color_name}</span>
                                            </div>
                                        )}

                                        <p className="text-xs text-slate-500 font-medium">
                                            Đơn giá: {item.product.price.toLocaleString('vi-VN')}đ
                                        </p>
                                    </div>

                                    {/* Quantity Stepper */}
                                    <div className="flex items-center border border-slate-200 rounded-full bg-slate-50 p-0.5 self-end sm:self-center">
                                        <button
                                            onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                                            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-600 hover:bg-white hover:text-ink transition-colors"
                                            aria-label="Giảm"
                                        >
                                            <Minus size={13} />
                                        </button>
                                        <span className="w-7 text-center text-xs font-bold text-ink">
                                            {item.quantity}
                                        </span>
                                        <button
                                            onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                                            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-600 hover:bg-white hover:text-ink transition-colors"
                                            aria-label="Tăng"
                                        >
                                            <Plus size={13} />
                                        </button>
                                    </div>

                                    {/* Item Subtotal */}
                                    <div className="w-24 sm:w-28 text-right self-end sm:self-center">
                                        <span className="font-display font-bold text-sm sm:text-base text-ink">
                                            {(item.product.price * item.quantity).toLocaleString('vi-VN')}đ
                                        </span>
                                    </div>

                                    {/* Delete Button */}
                                    <button
                                        onClick={() => handleRemove(item.id)}
                                        aria-label="Xóa sản phẩm"
                                        title="Xóa khỏi giỏ hàng"
                                        className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors self-end sm:self-center"
                                    >
                                        <Trash2 size={17} />
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Right: Order Summary Sidebar */}
                <div className="lg:col-span-4 sticky top-24 space-y-4">
                    <div className="bg-slate-50 border border-slate-200/90 rounded-3xl p-6 space-y-6 shadow-xs">
                        <h2 className="font-display text-xl font-extrabold text-ink">
                            Tóm tắt đơn hàng
                        </h2>

                        {/* Free Shipping Progress Indicator */}
                        <div className="bg-white rounded-2xl p-4 border border-slate-150 space-y-2">
                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                <Truck size={16} className="text-brand-dark shrink-0" />
                                {remainingForFreeShipping === 0 ? (
                                    <span className="text-emerald-600 font-bold">
                                        Bạn được Miễn phí giao hàng toàn quốc!
                                    </span>
                                ) : (
                                    <span>
                                        Mua thêm <strong className="text-brand-dark">{remainingForFreeShipping.toLocaleString('vi-VN')}đ</strong> để được freeship
                                    </span>
                                )}
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                    className="h-full bg-brand-dark rounded-full transition-all duration-500 ease-out"
                                    style={{ width: `${freeShippingProgress}%` }}
                                />
                            </div>
                        </div>

                        {/* Cost Breakdown */}
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between text-slate-600">
                                <span>Tạm tính ({selectedItems.length} sản phẩm)</span>
                                <span className="font-semibold text-slate-800">
                                    {total.toLocaleString('vi-VN')}đ
                                </span>
                            </div>

                            <div className="flex justify-between text-slate-600">
                                <span>Phí vận chuyển</span>
                                <span className="font-semibold text-slate-800">
                                    {shippingFee === 0 ? (
                                        <span className="text-emerald-600 font-bold">Miễn phí</span>
                                    ) : (
                                        `${shippingFee.toLocaleString('vi-VN')}đ`
                                    )}
                                </span>
                            </div>

                            <div className="border-t border-slate-200 pt-4 flex justify-between items-baseline">
                                <span className="font-bold text-slate-800">Tổng thanh toán</span>
                                <span className="font-display text-2xl font-extrabold text-brand-dark">
                                    {grandTotal.toLocaleString('vi-VN')}đ
                                </span>
                            </div>
                        </div>

                        {/* Checkout CTA */}
                        <button
                            onClick={handleCheckout}
                            disabled={selectedItems.length === 0}
                            className="w-full inline-flex items-center justify-center gap-2 bg-ink text-white py-4 rounded-full font-bold text-sm hover:bg-slate-800 transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
                        >
                            <span>Tiến hành đặt hàng ({selectedItems.length})</span>
                            <ArrowRight size={17} />
                        </button>

                        {/* Safe Shopping Guarantees */}
                        <div className="space-y-2 pt-2 border-t border-slate-200/80 text-xs text-slate-500">
                            <div className="flex items-center gap-2">
                                <ShieldCheck size={14} className="text-emerald-500" />
                                <span>Bảo mật thông tin đơn hàng 100%</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <RotateCcw size={14} className="text-amber-500" />
                                <span>Hỗ trợ đổi size linh hoạt trong 30 ngày</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Cart
