import {
    AlertCircle,
    ArrowLeft,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Lock,
    MessageSquare,
    Minus,
    Plus,
    RotateCcw,
    Send,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Star,
    Truck
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import { useAuth } from '../auth/AuthContext'
import { addToCart } from '../cart/api'
import { useCart } from '../cart/CartContext'
import {
    createProductReview,
    getProductById,
    getProductReviews,
    getReviewEligibility
} from './api'

const swatchGradients = [
    'from-teal-500/15 via-cyan-500/10 to-slate-900/10 text-[#111827]',
    'from-slate-900/10 via-teal-600/10 to-cyan-400/15 text-[#111827]',
    'from-cyan-500/15 via-emerald-500/10 to-slate-100 text-[#111827]',
    'from-slate-800/10 via-slate-600/10 to-teal-500/15 text-[#111827]',
]

const RATING_LABELS = {
    1: 'Rất tệ',
    2: 'Chưa hài lòng',
    3: 'Bình thường',
    4: 'Hài lòng',
    5: 'Tuyệt vời',
}

function StarRow({ rating, size = 16 }) {
    const rounded = Math.round(rating)
    return (
        <div className="inline-flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    size={size}
                    className={
                        star <= rounded
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-slate-200 text-slate-200'
                    }
                />
            ))}
        </div>
    )
}

function ProductDetail() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { user } = useAuth()
    const { refreshCartCount } = useCart()

    const [product, setProduct] = useState(null)
    const [loading, setLoading] = useState(true)
    const [quantity, setQuantity] = useState(1)
    const [message, setMessage] = useState(null)

    // Image Gallery states
    const [selectedThumbIndex, setSelectedThumbIndex] = useState(null)
    const [showVariantImage, setShowVariantImage] = useState(false)
    const [selectedVariantId, setSelectedVariantId] = useState(null)
    const [adding, setAdding] = useState(false)

    // Reviews states
    const [reviewsData, setReviewsData] = useState({
        average_rating: 0,
        total_reviews: 0,
        rating_breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        reviews: [],
    })
    const [reviewsLoading, setReviewsLoading] = useState(true)
    const [eligibility, setEligibility] = useState({
        can_review: false,
        has_purchased_completed: false,
        already_reviewed: false,
        reason: 'unauthenticated',
    })
    const [reviewRating, setReviewRating] = useState(5)
    const [hoverRating, setHoverRating] = useState(0)
    const [reviewComment, setReviewComment] = useState('')
    const [submittingReview, setSubmittingReview] = useState(false)
    const [reviewFeedback, setReviewFeedback] = useState(null)

    const loadReviews = useCallback(async () => {
        setReviewsLoading(true)
        try {
            const res = await getProductReviews(id)
            setReviewsData(res.data)
        } catch (err) {
            console.error('Lỗi tải đánh giá:', err)
        } finally {
            setReviewsLoading(false)
        }
    }, [id])

    const loadEligibility = useCallback(async () => {
        try {
            const res = await getReviewEligibility(id)
            setEligibility(res.data)
        } catch {
            setEligibility({
                can_review: false,
                has_purchased_completed: false,
                already_reviewed: false,
                reason: 'unauthenticated',
            })
        }
    }, [id])

    useEffect(() => {
        setLoading(true)
        setSelectedThumbIndex(null)
        setShowVariantImage(false)
        setSelectedVariantId(null)
        setMessage(null)
        setReviewFeedback(null)
        setReviewRating(5)
        setReviewComment('')

        getProductById(id)
            .then((res) => setProduct(res.data))
            .catch(() => setProduct(null))
            .finally(() => setLoading(false))

        loadReviews()
    }, [id, loadReviews])

    useEffect(() => {
        loadEligibility()
    }, [loadEligibility, user])

    const hasVariants = (product?.variants?.length || 0) > 0
    const selectedVariant = product?.variants?.find((v) => v.id === selectedVariantId)

    const images = product?.images || []
    const hasImages = images.length > 0
    const mainFlagIndex = images.findIndex((img) => img.is_main)
    const defaultImageIndex = mainFlagIndex >= 0 ? mainFlagIndex : 0
    const defaultImageUrl = hasImages ? getImageUrl(images[defaultImageIndex].image_url) : null

    const currentGalleryIndex =
        selectedThumbIndex !== null ? selectedThumbIndex : defaultImageIndex

    const mainImageUrl =
        showVariantImage && selectedVariant?.image_url
            ? getImageUrl(selectedVariant.image_url)
            : selectedThumbIndex !== null && images[selectedThumbIndex]
                ? getImageUrl(images[selectedThumbIndex].image_url)
                : defaultImageUrl

    const handleSelectThumbnail = (index) => {
        setShowVariantImage(false)
        // Clicking the already active thumbnail reverts main frame to defaultImage and clears active highlight
        if (selectedThumbIndex === index) {
            setSelectedThumbIndex(null)
        } else {
            setSelectedThumbIndex(index)
        }
    }

    const handlePrevImage = () => {
        if (images.length <= 1) return
        setShowVariantImage(false)
        const nextIndex = (currentGalleryIndex - 1 + images.length) % images.length
        setSelectedThumbIndex(nextIndex)
    }

    const handleNextImage = () => {
        if (images.length <= 1) return
        setShowVariantImage(false)
        const nextIndex = (currentGalleryIndex + 1) % images.length
        setSelectedThumbIndex(nextIndex)
    }

    const handleSelectVariant = (variant) => {
        setSelectedVariantId(variant.id)
        if (variant.image_url) {
            setShowVariantImage(true)
            setSelectedThumbIndex(null)
        } else {
            setShowVariantImage(false)
        }
    }

    const handleAddToCart = async () => {
        setMessage(null)
        if (hasVariants && !selectedVariantId) {
            setMessage({ type: 'error', text: 'Vui lòng chọn màu sắc trước khi thêm vào giỏ hàng.' })
            return
        }
        setAdding(true)
        try {
            await addToCart(product.id, quantity, selectedVariantId)
            refreshCartCount()
            setMessage({ type: 'success', text: 'Đã thêm sản phẩm vào giỏ hàng thành công!' })
        } catch (err) {
            if (err.response?.status === 401) {
                setMessage({ type: 'error', text: 'Vui lòng đăng nhập để thêm vào giỏ hàng.' })
            } else {
                setMessage({ type: 'error', text: err.response?.data?.detail || 'Có lỗi xảy ra, vui lòng thử lại.' })
            }
        } finally {
            setAdding(false)
        }
    }

    const handleSubmitReview = async (e) => {
        e.preventDefault()
        setReviewFeedback(null)
        setSubmittingReview(true)
        try {
            await createProductReview(product.id, {
                rating: reviewRating,
                comment: reviewComment.trim() || null,
            })
            setReviewComment('')
            setReviewRating(5)
            setReviewFeedback({
                type: 'success',
                text: 'Cảm ơn bạn! Đánh giá của bạn đã được ghi nhận.',
            })
            await Promise.all([loadReviews(), loadEligibility()])
        } catch (err) {
            setReviewFeedback({
                type: 'error',
                text: err.response?.data?.detail || 'Không thể gửi đánh giá. Vui lòng thử lại.',
            })
        } finally {
            setSubmittingReview(false)
        }
    }

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12 animate-pulse space-y-8">
                <div className="h-4 bg-slate-200 rounded w-48" />
                <div className="grid lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-6 aspect-square bg-slate-200 rounded-3xl" />
                    <div className="lg:col-span-6 space-y-6">
                        <div className="h-8 bg-slate-200 rounded w-3/4" />
                        <div className="h-6 bg-slate-200 rounded w-1/3" />
                        <div className="h-24 bg-slate-200 rounded" />
                        <div className="h-12 bg-slate-200 rounded w-1/2" />
                    </div>
                </div>
            </div>
        )
    }

    if (!product) {
        return (
            <div className="max-w-lg mx-auto px-6 py-24 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                    <AlertCircle size={32} />
                </div>
                <h2 className="font-display text-2xl font-bold text-ink">Không tìm thấy sản phẩm</h2>
                <p className="text-slate-500 text-sm mt-2 mb-6">
                    Sản phẩm bạn đang tìm kiếm có thể đã ngừng kinh doanh hoặc đường dẫn không đúng.
                </p>
                <button
                    onClick={() => navigate('/products')}
                    className="inline-flex items-center gap-2 bg-ink text-white px-6 py-3 rounded-full text-sm font-semibold hover:bg-slate-800 transition-colors"
                >
                    <ArrowLeft size={16} />
                    <span>Quay lại cửa hàng</span>
                </button>
            </div>
        )
    }

    const gradientIndex = product.id % swatchGradients.length
    const displayStock = selectedVariant ? selectedVariant.stock : product.stock
    const isOutOfStock = displayStock === 0
    const activeStarValue = hoverRating || reviewRating

    return (
        <div className="bg-[#F8FAFC] min-h-screen py-8 sm:py-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
                {/* Breadcrumb Navigation */}
                <nav className="flex items-center gap-2 text-xs text-slate-500 font-medium overflow-x-auto whitespace-nowrap">
                    <Link to="/" className="hover:text-[#111827] transition-colors">Trang chủ</Link>
                    <ChevronRight size={14} className="text-slate-400 shrink-0" />
                    <Link to="/products" className="hover:text-[#111827] transition-colors">Sản phẩm</Link>
                    <ChevronRight size={14} className="text-slate-400 shrink-0" />
                    <span className="text-[#111827] font-semibold truncate max-w-xs">{product.name}</span>
                </nav>

                {/* Product Main Display Card */}
                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-8 lg:p-10">
                    <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                        {/* Left Column: Upgraded Image Gallery */}
                        <div className="lg:col-span-6 space-y-4">
                            <div className="relative aspect-square rounded-3xl overflow-hidden bg-slate-50 border border-slate-200/80 shadow-sm flex items-center justify-center group">
                                {mainImageUrl ? (
                                    <img
                                        src={mainImageUrl}
                                        alt={product.name}
                                        className="w-full h-full object-cover transition-all duration-300"
                                    />
                                ) : (
                                    <div className={`w-full h-full bg-gradient-to-br ${swatchGradients[gradientIndex]} p-8 flex flex-col justify-end relative overflow-hidden`}>
                                        <div className="absolute top-8 right-8 opacity-15">
                                            <Sparkles size={120} className="text-[#0E9AA0]" />
                                        </div>
                                        <p className="font-display text-3xl font-extrabold leading-snug text-[#111827]">
                                            {product.name}
                                        </p>
                                    </div>
                                )}

                                {/* Floating Status Badge */}
                                <div className="absolute top-4 left-4 flex flex-col gap-2 z-10 pointer-events-none">
                                    {isOutOfStock ? (
                                        <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-rose-500 text-white shadow-xs">
                                            Tạm hết hàng
                                        </span>
                                    ) : (
                                        <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#111827]/85 text-[#2DD4BF] shadow-xs backdrop-blur-xs border border-white/15">
                                            Chính hãng
                                        </span>
                                    )}
                                </div>

                                {/* Left / Right Circular Navigation Arrows */}
                                {images.length > 1 && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={handlePrevImage}
                                            aria-label="Ảnh trước"
                                            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/75 hover:bg-white text-[#111827] shadow-md backdrop-blur-md flex items-center justify-center transition-all opacity-80 sm:opacity-65 group-hover:opacity-100 hover:scale-105 cursor-pointer z-10 border border-slate-200/70"
                                        >
                                            <ChevronLeft size={20} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleNextImage}
                                            aria-label="Ảnh tiếp theo"
                                            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/75 hover:bg-white text-[#111827] shadow-md backdrop-blur-md flex items-center justify-center transition-all opacity-80 sm:opacity-65 group-hover:opacity-100 hover:scale-105 cursor-pointer z-10 border border-slate-200/70"
                                        >
                                            <ChevronRight size={20} />
                                        </button>

                                        {/* Image Indicator Pill */}
                                        {!showVariantImage && (
                                            <span className="absolute bottom-3.5 right-3.5 px-2.5 py-1 rounded-full bg-[#111827]/70 text-white text-[11px] font-bold backdrop-blur-xs z-10">
                                                {currentGalleryIndex + 1} / {images.length}
                                            </span>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* Interactive Thumbnail Selector with Toggle-to-Default */}
                            {images.length > 1 && (
                                <div className="space-y-1.5">
                                    <div className="flex gap-3 overflow-x-auto pb-1.5">
                                        {images.map((img, i) => {
                                            const isActive = !showVariantImage && selectedThumbIndex === i
                                            return (
                                                <button
                                                    key={img.id}
                                                    type="button"
                                                    onClick={() => handleSelectThumbnail(i)}
                                                    title={
                                                        isActive
                                                            ? 'Nhấn lần nữa để quay về ảnh mặc định'
                                                            : `Xem ảnh ${i + 1}`
                                                    }
                                                    className={`relative w-20 h-20 rounded-2xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                                                        isActive
                                                            ? 'border-[#14B8A6] ring-3 ring-[#14B8A6]/25 scale-[1.03] opacity-100 shadow-sm'
                                                            : 'border-slate-200 hover:border-slate-400 opacity-75 hover:opacity-100'
                                                    }`}
                                                >
                                                    <img
                                                        src={getImageUrl(img.image_url)}
                                                        alt={`Thumbnail ${i + 1}`}
                                                        className="w-full h-full object-cover"
                                                    />
                                                </button>
                                            )
                                        })}
                                    </div>
                                    {!showVariantImage && selectedThumbIndex !== null && (
                                        <p className="text-[11px] text-slate-400">
                                            Mẹo: Nhấn thêm lần nữa vào ảnh đang chọn để quay lại ảnh gốc ban đầu.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Right Column: Product Info & Purchase Options */}
                        <div className="lg:col-span-6 space-y-6">
                            <div>
                                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                                    <span className="px-2.5 py-0.5 rounded-md bg-teal-50 text-[#0E9AA0] border border-teal-100 text-xs font-bold">
                                        LUMÉ STUDIO
                                    </span>
                                    <span className="text-xs text-slate-400">Mã: #{product.id}</span>
                                    {reviewsData.total_reviews > 0 && (
                                        <a
                                            href="#product-reviews"
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0E9AA0] transition-colors ml-auto sm:ml-2"
                                        >
                                            <Star size={14} className="fill-amber-400 text-amber-400" />
                                            <span>{reviewsData.average_rating.toFixed(1)}</span>
                                            <span className="text-slate-400">({reviewsData.total_reviews} đánh giá)</span>
                                        </a>
                                    )}
                                </div>

                                <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
                                    {product.name}
                                </h1>

                                <div className="mt-4 flex items-baseline gap-3">
                                    <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#0E9AA0]">
                                        {Number(product.price || 0).toLocaleString('vi-VN')}
                                        <span className="text-xl font-bold ml-1">đ</span>
                                    </span>
                                    <span className="text-xs text-slate-500 font-medium">Đã bao gồm VAT</span>
                                </div>
                            </div>

                            {/* Description */}
                            <div className="border-t border-slate-100 pt-5">
                                <p className="text-sm font-semibold text-slate-800 mb-2">Mô tả sản phẩm</p>
                                <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
                                    {product.description || 'Sản phẩm được thiết kế theo phom dáng hiện đại, chất liệu bền đẹp, thông thoáng, thích hợp mặc hàng ngày hoặc đi dạo phố.'}
                                </p>
                            </div>

                            {/* Variant (Color) Selection */}
                            {hasVariants && (
                                <div className="border-t border-slate-100 pt-5 space-y-3">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="font-semibold text-slate-800">
                                            Chọn màu sắc:
                                        </span>
                                        {selectedVariant && (
                                            <span className="text-[#0E9AA0] font-semibold text-xs">
                                                {selectedVariant.color_name} ({selectedVariant.stock} sản phẩm)
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-2.5">
                                        {product.variants.map((v) => {
                                            const isSelected = selectedVariantId === v.id
                                            const isSoldOut = v.stock === 0
                                            return (
                                                <button
                                                    key={v.id}
                                                    type="button"
                                                    onClick={() => handleSelectVariant(v)}
                                                    disabled={isSoldOut}
                                                    className={`group relative px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold border transition-all flex items-center gap-2 cursor-pointer ${
                                                        isSelected
                                                            ? 'bg-[#111827] text-white border-[#111827] shadow-md ring-2 ring-[#2DD4BF]/40'
                                                            : isSoldOut
                                                                ? 'border-slate-200 text-slate-300 cursor-not-allowed line-through bg-slate-50'
                                                                : 'border-slate-200 text-slate-700 hover:border-[#14B8A6] bg-white hover:bg-teal-50/40'
                                                    }`}
                                                >
                                                    {isSelected && <Check size={14} className="text-[#2DD4BF] shrink-0" />}
                                                    <span>{v.color_name}</span>
                                                    {isSoldOut && <span className="text-[10px] text-rose-400">(Hết)</span>}
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Stock Status & Quantity Stepper */}
                            <div className="border-t border-slate-100 pt-5 space-y-4">
                                <div className="flex items-center gap-2">
                                    <span className={`w-2.5 h-2.5 rounded-full ${displayStock > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                                    <span className="text-xs font-semibold text-slate-700">
                                        {displayStock > 0 ? `Còn ${displayStock} sản phẩm sẵn sàng giao` : 'Sản phẩm tạm hết hàng'}
                                    </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-4">
                                    <div className="flex items-center border border-slate-200 rounded-full bg-slate-50 p-1">
                                        <button
                                            type="button"
                                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                            disabled={quantity <= 1 || isOutOfStock}
                                            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:bg-white hover:text-[#111827] disabled:opacity-40 transition-colors cursor-pointer"
                                            aria-label="Giảm số lượng"
                                        >
                                            <Minus size={15} />
                                        </button>
                                        <span className="w-10 text-center font-bold text-sm text-[#111827]">{quantity}</span>
                                        <button
                                            type="button"
                                            onClick={() => setQuantity((q) => Math.min(displayStock, q + 1))}
                                            disabled={quantity >= displayStock || isOutOfStock}
                                            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-600 hover:bg-white hover:text-[#111827] disabled:opacity-40 transition-colors cursor-pointer"
                                            aria-label="Tăng số lượng"
                                        >
                                            <Plus size={15} />
                                        </button>
                                    </div>

                                    {/* Add to Cart CTA */}
                                    <button
                                        type="button"
                                        onClick={handleAddToCart}
                                        disabled={isOutOfStock || adding}
                                        className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2.5 bg-[#111827] text-white py-3.5 px-6 rounded-full font-bold text-sm hover:bg-slate-800 transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none cursor-pointer"
                                    >
                                        <ShoppingBag size={18} className="text-[#2DD4BF]" />
                                        <span>{adding ? 'Đang thêm...' : 'Thêm vào giỏ hàng'}</span>
                                    </button>
                                </div>

                                {/* Status Feedback Message */}
                                {message && (
                                    <div
                                        className={`flex items-center gap-2.5 p-4 rounded-2xl text-xs sm:text-sm font-medium ${
                                            message.type === 'success'
                                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                                : 'bg-rose-50 text-rose-800 border border-rose-200'
                                        }`}
                                    >
                                        {message.type === 'success' ? (
                                            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                                        ) : (
                                            <AlertCircle size={18} className="text-rose-500 shrink-0" />
                                        )}
                                        <span>{message.text}</span>
                                    </div>
                                )}
                            </div>

                            {/* Benefits Card */}
                            <div className="bg-slate-50 border border-slate-200/70 rounded-2xl p-5 space-y-3">
                                <div className="flex items-center gap-3 text-xs text-slate-700">
                                    <Truck size={17} className="text-[#0E9AA0] shrink-0" />
                                    <span>Giao hàng toàn quốc - Miễn phí đơn từ 500.000đ</span>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-slate-700">
                                    <RotateCcw size={17} className="text-[#0E9AA0] shrink-0" />
                                    <span>Đổi trả thuận tiện trong vòng 30 ngày</span>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-slate-700">
                                    <ShieldCheck size={17} className="text-[#0E9AA0] shrink-0" />
                                    <span>Kiểm tra hàng trước khi thanh toán (COD)</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Product Reviews Section */}
                <section
                    id="product-reviews"
                    className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-8 lg:p-10 space-y-8"
                >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="w-1.5 h-6 rounded-full bg-[#14B8A6]" />
                                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
                                    Đánh giá từ khách hàng
                                </h2>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-500 mt-1 pl-3.5">
                                Phản hồi thực tế từ khách hàng đã mua và nhận hàng thành công tại LUMÉ.
                            </p>
                        </div>

                        <span className="self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                            {reviewsData.total_reviews} lượt đánh giá
                        </span>
                    </div>

                    {/* Overview Summary + Breakdown Bars */}
                    <div className="grid md:grid-cols-12 gap-6 items-center bg-slate-50/80 border border-slate-200/70 rounded-2xl p-5 sm:p-6">
                        <div className="md:col-span-4 text-center md:border-r md:border-slate-200 md:pr-6 space-y-2">
                            <div className="inline-flex items-baseline gap-1">
                                <span className="font-display text-4xl sm:text-5xl font-black text-[#111827]">
                                    {reviewsData.total_reviews > 0 ? reviewsData.average_rating.toFixed(1) : '0.0'}
                                </span>
                                <span className="text-lg font-bold text-slate-400">/ 5</span>
                            </div>
                            <div>
                                <StarRow rating={reviewsData.average_rating} size={20} />
                            </div>
                            <p className="text-xs text-slate-500 font-medium">
                                Dựa trên {reviewsData.total_reviews} đánh giá đã xác thực
                            </p>
                        </div>

                        <div className="md:col-span-8 space-y-2.5">
                            {[5, 4, 3, 2, 1].map((star) => {
                                const count = reviewsData.rating_breakdown?.[star] || 0
                                const percent =
                                    reviewsData.total_reviews > 0
                                        ? Math.round((count / reviewsData.total_reviews) * 100)
                                        : 0
                                return (
                                    <div key={star} className="flex items-center gap-3 text-xs">
                                        <span className="w-12 font-semibold text-slate-700 flex items-center gap-1 shrink-0">
                                            <span>{star}</span>
                                            <Star size={12} className="fill-amber-400 text-amber-400" />
                                        </span>
                                        <div className="flex-1 h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-gradient-to-r from-[#0E9AA0] to-[#2DD4BF] rounded-full transition-all duration-500"
                                                style={{ width: `${percent}%` }}
                                            />
                                        </div>
                                        <span className="w-16 text-right text-slate-500 font-medium shrink-0">
                                            {percent}% ({count})
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Conditional Review Form or Eligibility Notice */}
                    {reviewFeedback && (
                        <div
                            className={`flex items-center gap-2.5 p-4 rounded-2xl text-xs sm:text-sm font-medium ${
                                reviewFeedback.type === 'success'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                            }`}
                        >
                            {reviewFeedback.type === 'success' ? (
                                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                            ) : (
                                <AlertCircle size={18} className="text-rose-500 shrink-0" />
                            )}
                            <span>{reviewFeedback.text}</span>
                        </div>
                    )}

                    {eligibility.can_review ? (
                        <form
                            onSubmit={handleSubmitReview}
                            className="bg-teal-50/40 border border-teal-200/80 rounded-2xl p-5 sm:p-6 space-y-4"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                    <h3 className="font-display text-base font-extrabold text-[#111827]">
                                        Viết đánh giá của bạn
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Đơn hàng #{eligibility.eligible_order_id} đã giao thành công — chia sẻ cảm nhận cùng mọi người nhé!
                                    </p>
                                </div>
                                <span className="self-start sm:self-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                                    <CheckCircle2 size={12} />
                                    Đủ điều kiện đánh giá
                                </span>
                            </div>

                            {/* Interactive Star Picker */}
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="text-xs font-semibold text-slate-700">Đánh giá của bạn:</span>
                                <div className="inline-flex items-center gap-1">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            onMouseEnter={() => setHoverRating(star)}
                                            onMouseLeave={() => setHoverRating(0)}
                                            onClick={() => setReviewRating(star)}
                                            aria-label={`Chọn ${star} sao`}
                                            className="p-1 transition-transform hover:scale-115 cursor-pointer"
                                        >
                                            <Star
                                                size={26}
                                                className={
                                                    star <= activeStarValue
                                                        ? 'fill-amber-400 text-amber-400 drop-shadow-2xs'
                                                        : 'fill-white text-slate-300'
                                                }
                                            />
                                        </button>
                                    ))}
                                </div>
                                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                                    {RATING_LABELS[activeStarValue]}
                                </span>
                            </div>

                            {/* Comment Textarea */}
                            <div>
                                <textarea
                                    rows={3}
                                    value={reviewComment}
                                    onChange={(e) => setReviewComment(e.target.value)}
                                    placeholder="Chia sẻ trải nghiệm về chất liệu vải, đường may, phom dáng hoặc màu sắc sản phẩm..."
                                    className="w-full rounded-xl bg-white border border-slate-200 px-4 py-3 text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20 transition-all"
                                />
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={submittingReview}
                                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                                >
                                    <Send size={15} className="text-[#2DD4BF]" />
                                    <span>{submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}</span>
                                </button>
                            </div>
                        </form>
                    ) : eligibility.already_reviewed ? (
                        <div className="flex items-center gap-3 p-4 rounded-2xl bg-teal-50/70 border border-teal-200 text-xs sm:text-sm text-teal-900 font-medium">
                            <CheckCircle2 size={18} className="text-[#0E9AA0] shrink-0" />
                            <span>Bạn đã gửi đánh giá cho sản phẩm này. Cảm ơn bạn đã tin tưởng LUMÉ!</span>
                        </div>
                    ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs sm:text-sm text-slate-600">
                            <div className="flex items-center gap-2.5">
                                <Lock size={16} className="text-slate-400 shrink-0" />
                                <span>
                                    Chỉ khách hàng đã mua và nhận hàng thành công mới có thể để lại đánh giá cho sản phẩm này.
                                </span>
                            </div>
                            {!user && (
                                <Link
                                    to="/login"
                                    className="self-start sm:self-auto px-4 py-1.5 rounded-xl bg-[#111827] text-white text-xs font-bold hover:bg-slate-800 transition-colors shrink-0"
                                >
                                    Đăng nhập
                                </Link>
                            )}
                        </div>
                    )}

                    {/* Reviews List */}
                    <div className="space-y-4">
                        {reviewsLoading ? (
                            <div className="space-y-4 animate-pulse">
                                {[1, 2].map((i) => (
                                    <div key={i} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-2">
                                        <div className="h-4 bg-slate-200 rounded w-1/4" />
                                        <div className="h-3 bg-slate-200 rounded w-3/4" />
                                    </div>
                                ))}
                            </div>
                        ) : reviewsData.reviews.length === 0 ? (
                            <div className="py-12 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 px-6">
                                <MessageSquare size={34} className="mx-auto text-slate-300 mb-2.5" />
                                <p className="font-semibold text-[#111827] text-sm">Chưa có đánh giá nào</p>
                                <p className="text-xs text-slate-500 mt-1">
                                    Hãy là khách hàng đầu tiên chia sẻ cảm nhận sau khi nhận được sản phẩm này!
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {reviewsData.reviews.map((rev) => (
                                    <article key={rev.id} className="py-5 first:pt-1 last:pb-1 space-y-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-[#111827] text-[#2DD4BF] font-bold text-sm flex items-center justify-center uppercase overflow-hidden shrink-0">
                                                    {rev.user_avatar ? (
                                                        <img
                                                            src={getImageUrl(rev.user_avatar)}
                                                            alt={rev.user_name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <span>{rev.user_name ? rev.user_name.charAt(0) : 'K'}</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-bold text-sm text-[#111827]">
                                                            {rev.user_name}
                                                        </span>
                                                        {rev.verified_purchase && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                                                <CheckCircle2 size={10} />
                                                                Đã mua hàng
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <StarRow rating={rev.rating} size={13} />
                                                        <span className="text-[11px] text-slate-400">
                                                            {new Date(rev.created_at).toLocaleDateString('vi-VN')}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {rev.comment && (
                                            <p className="text-sm text-slate-700 leading-relaxed pl-13 whitespace-pre-line">
                                                {rev.comment}
                                            </p>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    )
}

export default ProductDetail
