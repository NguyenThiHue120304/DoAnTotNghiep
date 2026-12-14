import { 
    AlertTriangle, 
    ArrowUpDown, 
    CheckCircle2, 
    ChevronLeft, 
    ChevronRight, 
    Filter, 
    Package, 
    PackageCheck, 
    PackageX, 
    Pencil, 
    Plus, 
    Search, 
    Trash2, 
    TrendingUp, 
    X 
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import { getCategories, getProducts } from '../products/api'
import { deleteProduct } from './api'

const ITEMS_PER_PAGE = 8

function AdminProducts() {
    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)

    // Filter & Search states
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedCategory, setSelectedCategory] = useState('')
    const [stockFilter, setStockFilter] = useState('all') // all | in_stock | low_stock | out_of_stock
    const [sortBy, setSortBy] = useState('default') // default | price_asc | price_desc | stock_desc | stock_asc
    const [currentPage, setCurrentPage] = useState(1)

    const loadData = async () => {
        setLoading(true)
        try {
            const [prodsRes, catsRes] = await Promise.all([
                getProducts(),
                getCategories()
            ])
            setProducts(prodsRes.data || [])
            setCategories(catsRes.data || [])
        } catch (err) {
            console.error('Error loading products or categories:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadData()
    }, [])

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Xóa sản phẩm "${name}"? Hành động này không thể hoàn tác.`)) return
        try {
            await deleteProduct(id)
            loadData()
        } catch (err) {
            alert('Không thể xóa sản phẩm. Có thể sản phẩm đang tồn tại trong đơn hàng.')
        }
    }

    // Category mapping lookup
    const categoryMap = useMemo(() => {
        const map = {}
        categories.forEach(c => { map[c.id] = c.name })
        return map
    }, [categories])

    // Summary metrics calculation
    const metrics = useMemo(() => {
        const total = products.length
        let inStock = 0
        let lowStock = 0
        let outOfStock = 0
        let totalValue = 0

        products.forEach(p => {
            const stock = p.stock || 0
            const price = p.price || 0
            totalValue += price * stock

            if (stock === 0) outOfStock++
            else if (stock < 15) lowStock++
            else inStock++
        })

        return { total, inStock, lowStock, outOfStock, totalValue }
    }, [products])

    // Filtered & Sorted products
    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            // Search name
            if (searchTerm.trim()) {
                const term = searchTerm.toLowerCase()
                const matchName = p.name?.toLowerCase().includes(term)
                const matchDesc = p.description?.toLowerCase().includes(term)
                if (!matchName && !matchDesc) return false
            }

            // Category filter
            if (selectedCategory) {
                if (String(p.category_id) !== String(selectedCategory)) return false
            }

            // Stock filter
            if (stockFilter === 'in_stock' && (p.stock || 0) < 15) return false
            if (stockFilter === 'low_stock' && ((p.stock || 0) >= 15 || (p.stock || 0) === 0)) return false
            if (stockFilter === 'out_of_stock' && (p.stock || 0) > 0) return false

            return true
        }).sort((a, b) => {
            if (sortBy === 'price_asc') return (a.price || 0) - (b.price || 0)
            if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0)
            if (sortBy === 'stock_desc') return (b.stock || 0) - (a.stock || 0)
            if (sortBy === 'stock_asc') return (a.stock || 0) - (b.stock || 0)
            return (b.id || 0) - (a.id || 0) // default newest
        })
    }, [products, searchTerm, selectedCategory, stockFilter, sortBy])

    // Pagination calculations
    const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE) || 1
    const paginatedProducts = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE
        return filteredProducts.slice(start, start + ITEMS_PER_PAGE)
    }, [filteredProducts, currentPage])

    // Reset pagination on filter change
    useEffect(() => {
        setCurrentPage(1)
    }, [searchTerm, selectedCategory, stockFilter, sortBy])

    const resetFilters = () => {
        setSearchTerm('')
        setSelectedCategory('')
        setStockFilter('all')
        setSortBy('default')
        setCurrentPage(1)
    }

    return (
        <div className="space-y-6 pb-12">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                        Quản lý sản phẩm
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Xem, tìm kiếm, lọc và quản lý kho hàng thương mại điện tử LUMÉ
                    </p>
                </div>
                <Link
                    to="/admin/products/new"
                    className="inline-flex items-center justify-center gap-2 bg-ink text-brand font-semibold px-5 py-2.5 rounded-xl text-sm hover:bg-slate-800 transition-all shadow-sm hover:shadow active:scale-95 shrink-0"
                >
                    <Plus size={18} className="text-brand" /> 
                    <span>Thêm sản phẩm</span>
                </Link>
            </div>

            {/* 1. Summary Cards (Thẻ chỉ số nhanh) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {/* Tổng sản phẩm */}
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:shadow-sm transition-all flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tổng sản phẩm</p>
                        <p className="text-2xl font-bold text-ink mt-1.5">{metrics.total}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">SKU trong kho</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <Package size={22} />
                    </div>
                </div>

                {/* Còn hàng */}
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:shadow-sm transition-all flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Còn hàng</p>
                        <p className="text-2xl font-bold text-emerald-700 mt-1.5">{metrics.inStock}</p>
                        <p className="text-[11px] text-emerald-600/70 mt-0.5">Tồn kho &ge; 15</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <PackageCheck size={22} />
                    </div>
                </div>

                {/* Sắp hết hàng */}
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:shadow-sm transition-all flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Sắp hết hàng</p>
                        <p className="text-2xl font-bold text-amber-600 mt-1.5">{metrics.lowStock}</p>
                        <p className="text-[11px] text-amber-600/70 mt-0.5">Tồn kho &lt; 15</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <AlertTriangle size={22} />
                    </div>
                </div>

                {/* Tổng giá trị kho */}
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs hover:shadow-sm transition-all flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-cyan-600 uppercase tracking-wider">Giá trị kho hàng</p>
                        <p className="text-xl sm:text-2xl font-bold text-ink mt-1.5 truncate">
                            {metrics.totalValue.toLocaleString('vi-VN')}đ
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Tính theo giá niêm yết</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center shrink-0">
                        <TrendingUp size={22} />
                    </div>
                </div>
            </div>

            {/* 2. Toolbar: Search, Filters & Sorting */}
            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs">
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                    {/* Search Input */}
                    <div className="relative flex-1">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Tìm kiếm theo tên sản phẩm hoặc mô tả..."
                            className="w-full pl-10 pr-9 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:border-brand-dark focus:bg-white focus:ring-2 focus:ring-brand/20 transition-all"
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                <X size={15} />
                            </button>
                        )}
                    </div>

                    {/* Dropdowns */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        {/* Category Dropdown */}
                        <div className="relative">
                            <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                className="appearance-none px-3.5 py-2 pr-8 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm text-slate-700 font-medium focus:outline-none focus:border-brand-dark focus:bg-white transition-all cursor-pointer"
                            >
                                <option value="">Tất cả danh mục</option>
                                {categories.map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                            <Filter size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>

                        {/* Stock Filter */}
                        <div className="relative">
                            <select
                                value={stockFilter}
                                onChange={(e) => setStockFilter(e.target.value)}
                                className="appearance-none px-3.5 py-2 pr-8 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm text-slate-700 font-medium focus:outline-none focus:border-brand-dark focus:bg-white transition-all cursor-pointer"
                            >
                                <option value="all">Tất cả tồn kho</option>
                                <option value="in_stock">Còn hàng (&ge; 15)</option>
                                <option value="low_stock">Sắp hết (&lt; 15)</option>
                                <option value="out_of_stock">Hết hàng (0)</option>
                            </select>
                            <Filter size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>

                        {/* Sort Dropdown */}
                        <div className="relative">
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="appearance-none px-3.5 py-2 pr-8 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm text-slate-700 font-medium focus:outline-none focus:border-brand-dark focus:bg-white transition-all cursor-pointer"
                            >
                                <option value="default">Mới nhất</option>
                                <option value="price_asc">Giá tăng dần</option>
                                <option value="price_desc">Giá giảm dần</option>
                                <option value="stock_desc">Tồn kho nhiều nhất</option>
                                <option value="stock_asc">Tồn kho ít nhất</option>
                            </select>
                            <ArrowUpDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>

                        {/* Reset Filters button if any active */}
                        {(searchTerm || selectedCategory || stockFilter !== 'all' || sortBy !== 'default') && (
                            <button
                                onClick={resetFilters}
                                className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
                            >
                                Xóa lọc
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* 3. Products Table */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead>
                            <tr className="bg-slate-50/80 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                                <th className="px-5 py-3.5 w-16">Ảnh</th>
                                <th className="px-5 py-3.5">Thông tin sản phẩm</th>
                                <th className="px-5 py-3.5">Danh mục</th>
                                <th className="px-5 py-3.5">Giá bán</th>
                                <th className="px-5 py-3.5">Tồn kho</th>
                                <th className="px-5 py-3.5 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                                        <div className="inline-block w-6 h-6 border-2 border-slate-300 border-t-brand-dark rounded-full animate-spin mb-2" />
                                        <p className="text-xs">Đang tải danh sách sản phẩm...</p>
                                    </td>
                                </tr>
                            ) : paginatedProducts.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-12 text-center">
                                        <div className="max-w-xs mx-auto flex flex-col items-center">
                                            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                                                <PackageX size={24} />
                                            </div>
                                            <p className="font-semibold text-sm text-slate-700">Không tìm thấy sản phẩm nào</p>
                                            <p className="text-xs text-slate-400 mt-1">
                                                Thử đổi từ khóa tìm kiếm hoặc bỏ bớt các bộ lọc hiện tại.
                                            </p>
                                            <button
                                                onClick={resetFilters}
                                                className="mt-3 px-4 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition-colors"
                                            >
                                                Đặt lại bộ lọc
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                paginatedProducts.map((p) => {
                                    const stock = p.stock || 0
                                    const categoryName = categoryMap[p.category_id] || 'Chưa phân loại'

                                    return (
                                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors group">
                                            {/* Ảnh */}
                                            <td className="px-5 py-3.5">
                                                {p.images?.[0] ? (
                                                    <img 
                                                        src={getImageUrl(p.images[0].image_url)} 
                                                        alt={p.name} 
                                                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-2xs group-hover:border-slate-300 transition-all"
                                                        onError={(e) => {
                                                            e.target.style.display = 'none'
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                                                        <Package size={20} />
                                                    </div>
                                                )}
                                            </td>

                                            {/* Tên sản phẩm */}
                                            <td className="px-5 py-3.5">
                                                <p className="font-semibold text-slate-900 group-hover:text-brand-dark transition-colors line-clamp-1">
                                                    {p.name}
                                                </p>
                                                <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                                                    {p.description || 'Chưa có mô tả ngắn'}
                                                </p>
                                            </td>

                                            {/* Danh mục */}
                                            <td className="px-5 py-3.5">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                                                    {categoryName}
                                                </span>
                                            </td>

                                            {/* Giá */}
                                            <td className="px-5 py-3.5 font-bold text-slate-900">
                                                {p.price.toLocaleString('vi-VN')}đ
                                            </td>

                                            {/* Tồn kho có Badge màu sắc */}
                                            <td className="px-5 py-3.5">
                                                {stock === 0 ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                                        Hết hàng (0)
                                                    </span>
                                                ) : stock < 15 ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                                        Sắp hết ({stock})
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                        Còn hàng ({stock})
                                                    </span>
                                                )}
                                            </td>

                                            {/* Thao tác */}
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Link 
                                                        to={`/admin/products/${p.id}/edit`} 
                                                        className="p-2 rounded-xl text-slate-500 hover:text-cyan-700 hover:bg-cyan-50 border border-transparent hover:border-cyan-200 transition-all cursor-pointer"
                                                        title="Chỉnh sửa sản phẩm"
                                                    >
                                                        <Pencil size={15} />
                                                    </Link>
                                                    <button 
                                                        onClick={() => handleDelete(p.id, p.name)} 
                                                        className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
                                                        title="Xóa sản phẩm"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* 4. Pagination Bar */}
                {filteredProducts.length > 0 && (
                    <div className="px-5 py-3.5 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                        <div>
                            Hiển thị <span className="font-bold text-slate-700">{Math.min(filteredProducts.length, (currentPage - 1) * ITEMS_PER_PAGE + 1)}</span> - <span className="font-bold text-slate-700">{Math.min(filteredProducts.length, currentPage * ITEMS_PER_PAGE)}</span> trên tổng số <span className="font-bold text-slate-700">{filteredProducts.length}</span> sản phẩm
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                title="Trang trước"
                            >
                                <ChevronLeft size={16} />
                            </button>

                            {Array.from({ length: totalPages }).map((_, idx) => {
                                const pageNum = idx + 1
                                if (
                                    pageNum === 1 || 
                                    pageNum === totalPages || 
                                    (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                                ) {
                                    return (
                                        <button
                                            key={pageNum}
                                            onClick={() => setCurrentPage(pageNum)}
                                            className={`min-w-[28px] h-7 px-2 rounded-lg font-bold text-xs transition-colors ${
                                                currentPage === pageNum
                                                    ? 'bg-ink text-brand shadow-2xs'
                                                    : 'text-slate-600 hover:bg-white border border-transparent hover:border-slate-200'
                                            }`}
                                        >
                                            {pageNum}
                                        </button>
                                    )
                                } else if (
                                    pageNum === currentPage - 2 || 
                                    pageNum === currentPage + 2
                                ) {
                                    return <span key={pageNum} className="px-1 text-slate-400">...</span>
                                }
                                return null
                            })}

                            <button
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                title="Trang sau"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default AdminProducts
