import { ChevronRight, Filter, LayoutGrid, PackageSearch, RotateCcw, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getCategories, getProducts } from './api'
import ProductCard from './ProductCard'

function ProductCardSkeleton() {
    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-3 animate-pulse">
            <div className="aspect-[4/5] bg-slate-200/80 rounded-xl" />
            <div className="space-y-2 pt-1">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-4 bg-slate-200 rounded w-1/2" />
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                <div className="h-5 bg-slate-200 rounded w-1/3" />
                <div className="h-3 bg-slate-200 rounded w-1/4" />
            </div>
        </div>
    )
}

function ProductList() {
    const [searchParams, setSearchParams] = useSearchParams()
    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)

    const categoryParam = searchParams.get('category')
    const selectedCategory = categoryParam ? Number(categoryParam) : null
    const searchQuery = (searchParams.get('q') || '').trim()

    useEffect(() => {
        Promise.all([getProducts(), getCategories()])
            .then(([productsRes, categoriesRes]) => {
                setProducts(productsRes.data)
                setCategories(categoriesRes.data)
            })
            .catch((err) => console.error('Lỗi tải dữ liệu:', err))
            .finally(() => setLoading(false))
    }, [])

    const handleSelectCategory = (catId) => {
        const next = new URLSearchParams(searchParams)
        if (catId === null) {
            next.delete('category')
        } else {
            next.set('category', String(catId))
        }
        setSearchParams(next)
    }

    const handleClearAllFilters = () => {
        setSearchParams({})
    }

    const filteredProducts = products.filter((p) => {
        const matchesCategory = selectedCategory ? p.category_id === selectedCategory : true
        const matchesQuery = searchQuery
            ? (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
              (p.description || '').toLowerCase().includes(searchQuery.toLowerCase())
            : true
        return matchesCategory && matchesQuery
    })

    const currentCategoryName = categories.find((c) => c.id === selectedCategory)?.name

    return (
        <div className="bg-[#F8FAFC] min-h-[70vh]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
                {/* Breadcrumb Navigation */}
                <nav className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                    <Link to="/" className="hover:text-[#111827] transition-colors">Trang chủ</Link>
                    <ChevronRight size={14} className="text-slate-400" />
                    <span className="text-[#111827] font-semibold">Cửa hàng</span>
                    {selectedCategory && currentCategoryName && (
                        <>
                            <ChevronRight size={14} className="text-slate-400" />
                            <span className="text-[#0E9AA0] font-semibold">{currentCategoryName}</span>
                        </>
                    )}
                </nav>

                {/* Page Header */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                            {selectedCategory && currentCategoryName
                                ? currentCategoryName
                                : searchQuery
                                    ? `Kết quả cho "${searchQuery}"`
                                    : 'Tất cả sản phẩm'}
                        </h1>
                        <p className="text-slate-500 text-xs sm:text-sm mt-1">
                            Khám phá phong cách thời trang đương đại với chất lượng hoàn thiện tinh tế.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                        {searchQuery && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-semibold">
                                <Search size={12} />
                                <span>"{searchQuery}"</span>
                            </span>
                        )}
                        <span className="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                            {loading ? 'Đang cập nhật' : `${filteredProducts.length} sản phẩm`}
                        </span>
                    </div>
                </div>

                {/* Category Filter Bar */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        <Filter size={14} className="text-[#14B8A6]" />
                        <span>Bộ lọc danh mục:</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={() => handleSelectCategory(null)}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                                selectedCategory === null
                                    ? 'bg-[#111827] text-white shadow-sm ring-2 ring-[#2DD4BF]/30'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                        >
                            <LayoutGrid size={14} />
                            <span>Tất cả</span>
                        </button>

                        {categories.map((cat) => {
                            const isSelected = selectedCategory === cat.id
                            return (
                                <button
                                    key={cat.id}
                                    onClick={() => handleSelectCategory(cat.id)}
                                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                                        isSelected
                                            ? 'bg-[#111827] text-white shadow-sm ring-2 ring-[#2DD4BF]/30'
                                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            )
                        })}

                        {(selectedCategory !== null || searchQuery !== '') && (
                            <button
                                onClick={handleClearAllFilters}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors ml-auto sm:ml-2"
                            >
                                <RotateCcw size={13} />
                                <span>Xóa bộ lọc</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Products Grid / Loading / Empty State */}
                {loading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {Array.from({ length: 10 }).map((_, i) => (
                            <ProductCardSkeleton key={i} />
                        ))}
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="text-center py-20 px-6 bg-white rounded-3xl border border-dashed border-slate-200 max-w-lg mx-auto shadow-xs">
                        <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                            <PackageSearch size={32} />
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#111827]">Không tìm thấy sản phẩm</h3>
                        <p className="text-sm text-slate-500 mt-1 mb-6">
                            Chưa có sản phẩm nào phù hợp với bộ lọc hiện tại. Hãy thử từ khóa hoặc danh mục khác.
                        </p>
                        <button
                            onClick={handleClearAllFilters}
                            className="inline-flex items-center gap-2 bg-[#111827] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors"
                        >
                            <RotateCcw size={14} />
                            <span>Xem tất cả sản phẩm</span>
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {filteredProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default ProductList
