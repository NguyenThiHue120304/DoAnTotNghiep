import { Minus, Plus, ShoppingBag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import { addToCart } from '../cart/api'
import { useCart } from '../cart/CartContext'
import { getProductById } from './api'

const swatchColors = ['bg-brand', 'bg-violet', 'bg-accent', 'bg-ink']
const textOnSwatch = ['text-ink', 'text-white', 'text-ink', 'text-white']

function ProductDetail() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { refreshCartCount } = useCart()

    const [product, setProduct] = useState(null)
    const [loading, setLoading] = useState(true)
    const [quantity, setQuantity] = useState(1)
    const [message, setMessage] = useState(null)
    const [activeImageIndex, setActiveImageIndex] = useState(0)
    const [selectedVariantId, setSelectedVariantId] = useState(null)

    useEffect(() => {
        setLoading(true)
        setActiveImageIndex(0)
        setSelectedVariantId(null)
        getProductById(id)
            .then((res) => setProduct(res.data))
            .catch(() => setProduct(null))
            .finally(() => setLoading(false))
    }, [id])

    const hasVariants = (product?.variants?.length || 0) > 0
    const selectedVariant = product?.variants?.find((v) => v.id === selectedVariantId)

    const handleAddToCart = async () => {
        setMessage(null)
        if (hasVariants && !selectedVariantId) {
            setMessage({ type: 'error', text: 'Vui lòng chọn màu sắc trước khi thêm vào giỏ hàng.' })
            return
        }
        try {
            await addToCart(product.id, quantity, selectedVariantId)
            refreshCartCount()
            setMessage({ type: 'success', text: 'Đã thêm vào giỏ hàng!' })
        } catch (err) {
            if (err.response?.status === 401) {
                setMessage({ type: 'error', text: 'Vui lòng đăng nhập để thêm vào giỏ hàng.' })
            } else {
                setMessage({ type: 'error', text: err.response?.data?.detail || 'Có lỗi xảy ra, vui lòng thử lại.' })
            }
        }
    }

    if (loading) return <p className="px-6 md:px-12 py-16 text-ink/50">Đang tải...</p>

    if (!product) {
        return (
            <div className="px-6 md:px-12 py-16 text-center">
                <p className="text-ink/60 mb-4">Không tìm thấy sản phẩm này.</p>
                <button onClick={() => navigate('/products')} className="text-brand-dark font-medium hover:underline">
                    Quay lại danh sách sản phẩm
                </button>
            </div>
        )
    }

    const colorIndex = product.id % swatchColors.length
    const images = product.images || []
    const hasImages = images.length > 0
    const mainImageUrl = selectedVariant?.image_url
        ? getImageUrl(selectedVariant.image_url)
        : hasImages
            ? getImageUrl(images[activeImageIndex].image_url)
            : null
    const displayStock = selectedVariant ? selectedVariant.stock : product.stock

    return (
        <div className="px-6 md:px-12 py-12 grid md:grid-cols-2 gap-12">
            <div>
                <div className={`aspect-square rounded-2xl overflow-hidden ${mainImageUrl ? 'bg-base-alt' : swatchColors[colorIndex]} flex items-end p-8`}>
                    {mainImageUrl ? (
                        <img src={mainImageUrl} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                        <p className={`font-display text-3xl font-bold leading-snug ${textOnSwatch[colorIndex]}`}>
                            {product.name}
                        </p>
                    )}
                </div>

                {images.length > 1 && !selectedVariant?.image_url && (
                    <div className="flex gap-2 mt-3 overflow-x-auto">
                        {images.map((img, i) => (
                            <button key={img.id} onClick={() => setActiveImageIndex(i)}
                                className={`w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 border-2 ${i === activeImageIndex ? 'border-brand-dark' : 'border-transparent'}`}>
                                <img src={getImageUrl(img.image_url)} alt="" className="w-full h-full object-cover" />
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div>
                <h1 className="font-display text-3xl font-bold mb-3">{product.name}</h1>
                <p className="text-2xl font-semibold text-brand-dark mb-6">
                    {product.price.toLocaleString('vi-VN')}đ
                </p>
                <p className="text-ink/70 leading-relaxed mb-8">
                    {product.description || 'Chưa có mô tả cho sản phẩm này.'}
                </p>

                {hasVariants && (
                    <div className="mb-6">
                        <p className="text-sm font-medium mb-2">
                            Màu sắc {selectedVariant ? `- ${selectedVariant.color_name}` : ''}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {product.variants.map((v) => (
                                <button key={v.id} onClick={() => setSelectedVariantId(v.id)} disabled={v.stock === 0}
                                    className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${selectedVariantId === v.id
                                            ? 'bg-ink text-white border-ink'
                                            : v.stock === 0
                                                ? 'border-base-alt text-ink/30 cursor-not-allowed line-through'
                                                : 'border-base-alt hover:border-brand-dark'
                                        }`}>
                                    {v.color_name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <p className="text-sm text-ink/50 mb-6">
                    {displayStock > 0 ? `Còn ${displayStock} sản phẩm trong kho` : 'Tạm hết hàng'}
                </p>

                <div className="flex items-center gap-4 mb-6">
                    <span className="text-sm font-medium">Số lượng</span>
                    <div className="flex items-center border border-base-alt rounded-full">
                        <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="p-3 hover:text-brand-dark" aria-label="Giảm số lượng">
                            <Minus size={16} />
                        </button>
                        <span className="w-8 text-center font-medium">{quantity}</span>
                        <button onClick={() => setQuantity((q) => Math.min(displayStock, q + 1))} className="p-3 hover:text-brand-dark" aria-label="Tăng số lượng">
                            <Plus size={16} />
                        </button>
                    </div>
                </div>

                <button onClick={handleAddToCart} disabled={displayStock === 0}
                    className="inline-flex items-center gap-2 bg-ink text-white px-8 py-3.5 rounded-full font-medium hover:bg-brand-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                    <ShoppingBag size={18} /> Thêm vào giỏ hàng
                </button>

                {message && (
                    <p className={`mt-4 text-sm font-medium ${message.type === 'success' ? 'text-emerald-600' : 'text-red-500'}`}>
                        {message.text}
                    </p>
                )}
            </div>
        </div>
    )
}

export default ProductDetail