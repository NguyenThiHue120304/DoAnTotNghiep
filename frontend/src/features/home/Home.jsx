import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getCategories, getProducts, getRecommendations } from '../products/api'
import ProductCard from '../products/ProductCard'

function Home() {
    const { user } = useAuth()
    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState([])
    const [recommendations, setRecommendations] = useState([])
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

    useEffect(() => {
        if (user) {
            getRecommendations()
                .then((res) => setRecommendations(res.data))
                .catch((err) => console.error('Lỗi tải gợi ý:', err))
        } else {
            setRecommendations([])
        }
    }, [user])

    return (
        <div>
            {/* Hero */}
            <section className="grid md:grid-cols-2 min-h-[70vh]">
                <div className="flex flex-col justify-center px-6 md:px-16 py-16 order-2 md:order-1">
                    <p className="text-sm font-medium text-brand-dark mb-4">Bộ sưu tập mùa mới</p>
                    <h1 className="font-display text-5xl md:text-6xl font-bold leading-[1.05] mb-6">
                        Mặc điều
                        <br />
                        bạn muốn nói.
                    </h1>
                    <p className="text-ink/60 max-w-md mb-8 leading-relaxed">
                        Thời trang không chỉ để mặc — đó là cách bạn kể câu chuyện của mình mỗi ngày.
                    </p>
                    <Link
                        to="/products"
                        className="inline-flex items-center gap-2 bg-ink text-white px-7 py-3.5 rounded-full w-fit font-medium hover:bg-brand-dark transition-colors"
                    >
                        Khám phá ngay <ArrowRight size={18} />
                    </Link>
                </div>
                <div className="bg-brand order-1 md:order-2 flex items-center justify-center p-16">
                    <p className="font-display text-ink text-3xl md:text-4xl font-bold text-center leading-tight">
                        LUMÉ<span className="text-white">.</span>
                        <br />
                        <span className="text-lg font-normal text-ink/60">Thời trang mỗi ngày</span>
                    </p>
                </div>
            </section>

            {/* Danh mục */}
            {categories.length > 0 && (
                <section className="px-6 md:px-12 py-16">
                    <h2 className="font-display text-2xl font-bold mb-6">Danh mục</h2>
                    <div className="flex flex-wrap gap-3">
                        {categories.map((cat) => (
                            <span
                                key={cat.id}
                                className="px-5 py-2.5 rounded-full bg-base-alt text-sm font-medium hover:bg-brand hover:text-ink transition-colors cursor-pointer"
                            >
                                {cat.name}
                            </span>
                        ))}
                    </div>
                </section>
            )}

            {user && recommendations.length > 0 && (
                <section className="px-6 md:px-12 pb-4">
                    <div className="flex items-center gap-2 mb-8">
                        <h2 className="font-display text-2xl font-bold">Gợi ý dành riêng cho bạn</h2>
                        <span className="text-xs bg-brand text-ink px-2.5 py-1 rounded-full font-medium">Cá nhân hóa</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        {recommendations.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                </section>
            )}

            {/* Sản phẩm nổi bật */}
            <section className="px-6 md:px-12 pb-24">
                <div className="flex items-center justify-between mb-8">
                    <h2 className="font-display text-2xl font-bold">Sản phẩm nổi bật</h2>
                    <Link to="/products" className="text-sm font-medium text-brand-dark hover:underline">
                        Xem tất cả →
                    </Link>
                </div>

                {loading ? (
                    <p className="text-ink/50">Đang tải sản phẩm...</p>
                ) : products.length === 0 ? (
                    <p className="text-ink/50">Chưa có sản phẩm nào.</p>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        {products.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}

export default Home