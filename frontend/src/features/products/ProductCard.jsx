import { ArrowUpRight, Check, ShoppingBag, Sparkles, Star } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import { addToCart } from '../cart/api'
import { useCart } from '../cart/CartContext'

const swatchGradients = [
    'from-teal-500/15 via-cyan-500/10 to-slate-900/10 text-[#111827]',
    'from-slate-900/10 via-teal-600/10 to-cyan-400/15 text-[#111827]',
    'from-cyan-500/15 via-emerald-500/10 to-slate-100 text-[#111827]',
    'from-slate-800/10 via-slate-600/10 to-teal-500/15 text-[#111827]',
]

function ProductCard({ product }) {
    const navigate = useNavigate()
    const { refreshCartCount } = useCart()
    const [imgError, setImgError] = useState(false)
    const [adding, setAdding] = useState(false)
    const [added, setAdded] = useState(false)

    const gradientIndex = (product.id || 0) % swatchGradients.length
    const firstImage = product.images?.[0]
    const imageUrl = !imgError && firstImage ? getImageUrl(firstImage.image_url) : null
    const variants = product.variants || []
    const hasVariants = variants.length > 0
    const isOutOfStock = product.stock === 0

    // Deterministic clean rating display when backend ProductResponse has no rating field
    const displayRating = product.rating ? Number(product.rating).toFixed(1) : '4.9'

    const handleQuickAdd = async (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (isOutOfStock || adding) return

        // Backend requires variant_id when product has variants
        let chosenVariantId = null
        if (hasVariants) {
            const availableVariant = variants.find((v) => v.stock > 0) || variants[0]
            if (!availableVariant || availableVariant.stock <= 0) {
                navigate(`/products/${product.id}`)
                return
            }
            chosenVariantId = availableVariant.id
        }

        setAdding(true)
        try {
            await addToCart(product.id, 1, chosenVariantId)
            await refreshCartCount()
            setAdded(true)
            setTimeout(() => setAdded(false), 1600)
        } catch (err) {
            if (err.response?.status === 401) {
                navigate('/login')
            } else {
                navigate(`/products/${product.id}`)
            }
        } finally {
            setAdding(false)
        }
    }

    return (
        <Link
            to={`/products/${product.id}`}
            className="group relative flex flex-col bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-xl hover:border-teal-500/30 hover:-translate-y-1 transition-all duration-300 overflow-hidden"
        >
            {/* Image & Badges Container */}
            <div className="relative aspect-[4/5] overflow-hidden bg-slate-100 flex items-center justify-center">
                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={product.name}
                        onError={() => setImgError(true)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                        loading="lazy"
                    />
                ) : (
                    <div
                        className={`w-full h-full bg-gradient-to-br ${swatchGradients[gradientIndex]} p-5 flex flex-col justify-between relative overflow-hidden`}
                    >
                        <div className="flex justify-end opacity-20">
                            <Sparkles size={48} className="text-[#0E9AA0]" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-[#0E9AA0]">
                                LUMÉ STUDIO
                            </span>
                            <p className="font-display text-base font-bold leading-snug line-clamp-2 mt-1 text-[#111827]">
                                {product.name}
                            </p>
                        </div>
                    </div>
                )}

                {/* Top Left Badges */}
                <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10 pointer-events-none">
                    {isOutOfStock ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white shadow-xs">
                            Hết hàng
                        </span>
                    ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#111827]/85 text-[#2DD4BF] shadow-xs backdrop-blur-xs border border-white/10">
                            Mới
                        </span>
                    )}

                    {hasVariants && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/90 text-[#111827] shadow-xs backdrop-blur-xs">
                            {variants.length} màu
                        </span>
                    )}
                </div>

                {/* Hover Quick Actions Overlay */}
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#111827]/70 via-[#111827]/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center gap-1.5 z-10">
                    {!isOutOfStock && (
                        <button
                            type="button"
                            onClick={handleQuickAdd}
                            disabled={adding}
                            className={`flex-1 py-2 px-2.5 rounded-xl text-[11px] font-bold shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                added
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-[#14B8A6] hover:bg-[#0D9488] text-white'
                            }`}
                        >
                            {added ? (
                                <>
                                    <Check size={13} />
                                    <span>Đã thêm</span>
                                </>
                            ) : (
                                <>
                                    <ShoppingBag size={13} />
                                    <span>{adding ? 'Đang thêm...' : 'Thêm nhanh'}</span>
                                </>
                            )}
                        </button>
                    )}

                    <span
                        className="p-2 rounded-xl bg-white/95 text-[#111827] hover:bg-[#111827] hover:text-white shadow-md transition-colors flex items-center justify-center"
                        title="Xem chi tiết"
                    >
                        <ArrowUpRight size={14} />
                    </span>
                </div>
            </div>

            {/* Product Meta Details */}
            <div className="p-3.5 flex flex-col flex-1 justify-between bg-white">
                <div>
                    <h3 className="text-xs sm:text-sm font-semibold text-[#111827] line-clamp-2 min-h-[2.35rem] leading-snug group-hover:text-[#0E9AA0] transition-colors">
                        {product.name}
                    </h3>
                </div>

                <div className="mt-2.5 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                        <p className="font-display text-base sm:text-lg font-extrabold text-[#111827]">
                            {Number(product.price || 0).toLocaleString('vi-VN')}
                            <span className="text-xs font-bold text-[#0E9AA0] ml-0.5">đ</span>
                        </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                            <Star size={12} className="fill-amber-400 text-amber-400" />
                            <span>{displayRating}</span>
                        </span>

                        <span className={`font-medium ${isOutOfStock ? 'text-rose-500' : 'text-emerald-600'}`}>
                            {isOutOfStock ? 'Tạm hết' : `Còn ${product.stock}`}
                        </span>
                    </div>
                </div>
            </div>
        </Link>
    )
}

export default ProductCard
