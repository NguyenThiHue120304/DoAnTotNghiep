import {
    AlertCircle,
    ArrowLeft,
    Banknote,
    Check,
    CreditCard,
    Loader2,
    Lock,
    MapPin,
    QrCode,
    Truck,
    User
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import { useAuth } from '../auth/AuthContext'
import { getCart } from '../cart/api'
import { useCart } from '../cart/CartContext'
import { getProductById } from '../products/api'
import { createOrder } from './api'

const PAYMENT_OPTIONS = [
    {
        id: 'COD',
        title: 'Thanh toán khi nhận hàng (COD)',
        description: 'Thanh toán tiền mặt trực tiếp cho nhân viên giao hàng khi kiểm tra hàng.',
        icon: Truck,
        badge: 'Phổ biến',
        badgeClass: 'bg-slate-100 text-slate-700',
        accentRing: 'border-[#0E9AA0] bg-teal-50/40',
        iconBox: 'bg-teal-100 text-[#0E9AA0]',
    },
    {
        id: 'VNPAY',
        title: 'Thanh toán qua VNPay',
        description: 'Quét mã VNPAY-QR hoặc thanh toán qua thẻ ATM / Visa nội địa.',
        icon: CreditCard,
        badge: 'VNPAY-QR',
        badgeClass: 'bg-[#005BAA] text-white',
        accentRing: 'border-[#005BAA] bg-blue-50/50',
        iconBox: 'bg-blue-100 text-[#005BAA]',
    },
    {
        id: 'VIETQR',
        title: 'Chuyển khoản ngân hàng (VietQR)',
        description: 'Quét mã VietQR bằng ứng dụng ngân hàng bất kỳ, tự động điền số tiền.',
        icon: QrCode,
        badge: 'Napas 247',
        badgeClass: 'bg-[#14B8A6] text-white',
        accentRing: 'border-[#14B8A6] bg-teal-50/50',
        iconBox: 'bg-teal-100 text-[#0D9488]',
    },
]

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
    const [paymentMethod, setPaymentMethod] = useState('COD')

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
            const res = await createOrder(
                items.map((item) => item.id),
                paymentMethod
            )
            if (paymentMethod === 'COD') {
                await refreshCartCount()
                navigate(`/orders/${res.data.id}`, { state: { justPlaced: true } })
            } else {
                navigate(`/payment/${res.data.id}`)
            }
        } catch (err) {
            setError(err.response?.data?.detail || 'Không thể đặt hàng, vui lòng thử lại sau.')
            setPlacing(false)
        }
    }

    if (authLoading || loading) {
        return (
            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-6">
                <div className="h-8 bg-slate-200 rounded w-48 mx-auto" />
                <div className="grid md:grid-cols-2 gap-8">
                    <div className="h-64 bg-slate-100 rounded-3xl" />
                    <div className="h-64 bg-slate-100 rounded-3xl" />
                </div>
            </div>
        )
    }

    if (items.length === 0) {
        return (
            <div className="max-w-md mx-auto px-6 py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                    <AlertCircle size={32} />
                </div>
                <h2 className="font-display text-2xl font-bold text-ink">Không có sản phẩm để thanh toán</h2>
                <p className="text-sm text-slate-500 mt-2 mb-6">
                    Vui lòng quay lại giỏ hàng và chọn ít nhất một sản phẩm.
                </p>
                <Link
                    to="/cart"
                    className="inline-flex items-center gap-2 bg-ink text-white px-6 py-3 rounded-full text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                    <ArrowLeft size={16} />
                    <span>Quay lại giỏ hàng</span>
                </Link>
            </div>
        )
    }

    return (
        <div className="bg-[#F8FAFC] min-h-screen py-8 sm:py-10">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
                {/* Stepper Navigation */}
                <div className="flex items-center justify-center gap-4 sm:gap-8 pb-2">
                    <Link to="/cart" className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-[#111827]">
                        <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs">
                            <Check size={14} />
                        </span>
                        <span>Giỏ hàng</span>
                    </Link>
                    <span className="w-8 sm:w-16 h-0.5 bg-emerald-300" />
                    <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                        <span className="w-7 h-7 rounded-full bg-[#111827] text-[#2DD4BF] flex items-center justify-center text-xs">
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

                <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                    {/* Left: Customer & Payment Method info */}
                    <div className="lg:col-span-7 space-y-6">
                        {/* Customer Info Card */}
                        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 space-y-4 shadow-xs">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                <div className="flex items-center gap-2 text-slate-800 font-bold text-base">
                                    <User size={18} className="text-[#0E9AA0]" />
                                    <span>Thông tin người nhận</span>
                                </div>
                                <Link to="/profile" className="text-xs font-semibold text-[#0E9AA0] hover:underline">
                                    Cập nhật hồ sơ
                                </Link>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-3.5 text-sm">
                                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                                    <span className="text-xs text-slate-400 font-medium block">Họ và tên khách hàng</span>
                                    <span className="font-semibold text-[#111827] mt-0.5 block">{user?.full_name || 'Khách hàng'}</span>
                                </div>
                                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                                    <span className="text-xs text-slate-400 font-medium block">Số điện thoại / Email</span>
                                    <span className="font-semibold text-[#111827] mt-0.5 block truncate">
                                        {user?.phone || user?.email || 'N/A'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-start gap-2.5 bg-teal-50/70 text-slate-700 text-xs p-3.5 rounded-xl border border-teal-200/70">
                                <MapPin size={16} className="text-[#0E9AA0] shrink-0 mt-0.5" />
                                <span>
                                    {user?.address ? (
                                        <>
                                            <strong className="text-[#111827]">Địa chỉ giao hàng:</strong> {user.address}
                                        </>
                                    ) : (
                                        'Đơn hàng sẽ được nhân viên liên hệ xác nhận số điện thoại và địa chỉ nhận hàng trước khi chuyển phát nhanh.'
                                    )}
                                </span>
                            </div>
                        </div>

                        {/* Payment Method Radio Cards (COD / VNPay / VietQR) */}
                        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 space-y-4 shadow-xs">
                            <div className="flex items-center gap-2 text-slate-800 font-bold text-base pb-3 border-b border-slate-100">
                                <Banknote size={18} className="text-[#0E9AA0]" />
                                <span>Chọn phương thức thanh toán</span>
                            </div>

                            <div className="space-y-3" role="radiogroup" aria-label="Phương thức thanh toán">
                                {PAYMENT_OPTIONS.map((option) => {
                                    const Icon = option.icon
                                    const isSelected = paymentMethod === option.id
                                    return (
                                        <button
                                            key={option.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={isSelected}
                                            onClick={() => setPaymentMethod(option.id)}
                                            className={`w-full text-left border-2 rounded-2xl p-4 flex items-center justify-between gap-4 transition-all cursor-pointer ${
                                                isSelected
                                                    ? `${option.accentRing} shadow-sm`
                                                    : 'border-slate-200 hover:border-slate-300 bg-white'
                                            }`}
                                        >
                                            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${option.iconBox}`}>
                                                    <Icon size={21} />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p className="font-bold text-sm text-[#111827]">{option.title}</p>
                                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide ${option.badgeClass}`}>
                                                            {option.badge}
                                                        </span>
                                                    </div>
                                                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                                        {option.description}
                                                    </p>
                                                </div>
                                            </div>

                                            <span
                                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                                    isSelected
                                                        ? 'border-[#111827] bg-[#111827] text-[#2DD4BF]'
                                                        : 'border-slate-300 bg-white'
                                                }`}
                                            >
                                                {isSelected && <Check size={12} strokeWidth={3} />}
                                            </span>
                                        </button>
                                    )
                                })}
                            </div>

                            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                                <Lock size={13} className="text-slate-400" />
                                <span>Giao dịch được bảo mật & đồng bộ trạng thái tức thì</span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Order Items & Summary */}
                    <div className="lg:col-span-5 space-y-6">
                        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 space-y-6 shadow-xs sticky top-24">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                <h2 className="font-display text-lg font-extrabold text-[#111827]">
                                    Đơn hàng của bạn
                                </h2>
                                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                                    {items.length} món
                                </span>
                            </div>

                            {/* Items Preview List */}
                            <div className="max-h-60 overflow-y-auto space-y-3 pr-1">
                                {items.map((item) => (
                                    <div key={item.id} className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                                        <div className="w-12 h-14 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                                            {item.product.images?.[0] ? (
                                                <img
                                                    src={getImageUrl(item.product.images[0].image_url)}
                                                    alt={item.product.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                                                    No img
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold text-[#111827] truncate">{item.product.name}</p>
                                            <p className="text-[11px] text-slate-500">
                                                {item.product.price.toLocaleString('vi-VN')}đ × {item.quantity}
                                            </p>
                                        </div>

                                        <span className="text-xs font-bold text-[#111827] whitespace-nowrap">
                                            {(item.product.price * item.quantity).toLocaleString('vi-VN')}đ
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {/* Price Breakdown */}
                            <div className="space-y-3 pt-4 border-t border-slate-100 text-sm">
                                <div className="flex justify-between text-slate-600">
                                    <span>Tạm tính</span>
                                    <span className="font-semibold text-slate-800">{total.toLocaleString('vi-VN')}đ</span>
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
                                <div className="flex justify-between items-baseline pt-3 border-t border-slate-100">
                                    <span className="font-bold text-slate-800">Tổng thanh toán</span>
                                    <span className="font-display text-2xl font-extrabold text-[#0E9AA0]">
                                        {grandTotal.toLocaleString('vi-VN')}đ
                                    </span>
                                </div>
                            </div>

                            {error && (
                                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {/* Place Order CTA */}
                            <button
                                onClick={handlePlaceOrder}
                                disabled={placing}
                                className="w-full inline-flex items-center justify-center gap-2 bg-[#111827] text-white py-4 rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none cursor-pointer"
                            >
                                {placing ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin text-[#2DD4BF]" />
                                        <span>Đang khởi tạo đơn hàng...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>
                                            {paymentMethod === 'COD'
                                                ? 'Xác nhận đặt hàng'
                                                : paymentMethod === 'VNPAY'
                                                    ? 'Tiếp tục thanh toán VNPay'
                                                    : 'Tiếp tục chuyển khoản VietQR'}
                                        </span>
                                        <span>·</span>
                                        <span className="text-[#2DD4BF]">{grandTotal.toLocaleString('vi-VN')}đ</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Checkout
