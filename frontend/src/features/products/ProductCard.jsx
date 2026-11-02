import { Link } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'

const swatchColors = ['bg-brand', 'bg-violet', 'bg-accent', 'bg-ink']
const textOnSwatch = ['text-ink', 'text-white', 'text-ink', 'text-white']

function ProductCard({ product }) {
    const colorIndex = product.id % swatchColors.length
    const firstImage = product.images?.[0]

    return (
        <Link to={`/products/${product.id}`} className="group block">
            <div className={`relative aspect-[4/5] rounded-2xl overflow-hidden transition-transform group-hover:-translate-y-1 ${firstImage ? 'bg-base-alt' : swatchColors[colorIndex]} flex items-end p-5`}>
                {firstImage ? (
                    <img src={getImageUrl(firstImage.image_url)} alt={product.name} className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                    <p className={`relative z-10 font-display text-xl font-semibold leading-snug ${textOnSwatch[colorIndex]}`}>
                        {product.name}
                    </p>
                )}
            </div>
            <div className="mt-3 flex items-center justify-between">
                <p className="text-sm text-ink/70 line-clamp-1">{product.name}</p>
            </div>
            <p className="font-semibold text-ink">
                {product.price.toLocaleString('vi-VN')}đ
            </p>
        </Link>
    )
}

export default ProductCard