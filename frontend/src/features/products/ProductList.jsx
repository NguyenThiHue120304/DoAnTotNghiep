import { useEffect, useState } from 'react'
import { getCategories, getProducts } from './api'
import ProductCard from './ProductCard'

function ProductList() {
    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState([])
    const [selectedCategory, setSelectedCategory] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        Promise.all([getProducts(), getCategories()])
            .then(([productsRes, categoriesRes]) => {
                setProducts(productsRes.data)
                setCategories(categoriesRes.data)
            })
            .catch((err) => console.error('Lỗi tải dữ liệu:', err))
            .finally(() => setLoading(false))
    }, [])

    const filteredProducts = selectedCategory
        ? products.filter((p) => p.category_id === selectedCategory)
        : products

    return (
        <div className="px-6 md:px-12 py-12">
            <h1 className="font-display text-3xl font-bold mb-2">Tất cả sản phẩm</h1>
            <p className="text-ink/60 mb-8">{filteredProducts.length} sản phẩm</p>

            {/* Bộ lọc danh mục */}
            <div className="flex flex-wrap gap-3 mb-10">
                <button
                    onClick={() => setSelectedCategory(null)}
                    className={`px-5 py-2.5 rounded-full text-sm font-medium transition-colors ${selectedCategory === null ? 'bg-ink text-white' : 'bg-base-alt hover:bg-brand'
                        }`}
                >
                    Tất cả
                </button>
                {categories.map((cat) => (
                    <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-5 py-2.5 rounded-full text-sm font-medium transition-colors ${selectedCategory === cat.id ? 'bg-ink text-white' : 'bg-base-alt hover:bg-brand'
                            }`}
                    >
                        {cat.name}
                    </button>
                ))}
            </div>

            {loading ? (
                <p className="text-ink/50">Đang tải sản phẩm...</p>
            ) : filteredProducts.length === 0 ? (
                <p className="text-ink/50">Không có sản phẩm nào trong danh mục này.</p>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {filteredProducts.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            )}
        </div>
    )
}

export default ProductList