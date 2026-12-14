import {
    ChevronDown,
    ChevronRight,
    Headphones,
    LayoutGrid,
    LogOut,
    Menu,
    Package,
    RotateCcw,
    Search,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Truck,
    User,
    X
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getImageUrl } from '../api/getImageUrl'
import { useAuth } from '../features/auth/AuthContext'
import { useCart } from '../features/cart/CartContext'
import { getCategories } from '../features/products/api'
import { getCategoryIcon } from '../features/products/categoryIcons'

function Header() {
    const { user, logout } = useAuth()
    const { cartCount } = useCart()
    const navigate = useNavigate()
    const location = useLocation()

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [catDropdownOpen, setCatDropdownOpen] = useState(false)
    const [categories, setCategories] = useState([])
    const [searchQuery, setSearchQuery] = useState('')
    const dropdownRef = useRef(null)

    useEffect(() => {
        getCategories()
            .then((res) => setCategories(Array.isArray(res.data) ? res.data : []))
            .catch(() => setCategories([]))
    }, [])

    useEffect(() => {
        const params = new URLSearchParams(location.search)
        const q = params.get('q') || ''
        setSearchQuery(q)
        setCatDropdownOpen(false)
        setMobileMenuOpen(false)
    }, [location.pathname, location.search])

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setCatDropdownOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handleLogout = () => {
        logout()
        setMobileMenuOpen(false)
        navigate('/')
    }

    const handleSearchSubmit = (e) => {
        e.preventDefault()
        const trimmed = searchQuery.trim()
        if (trimmed) {
            navigate(`/products?q=${encodeURIComponent(trimmed)}`)
        } else {
            navigate('/products')
        }
    }

    const isActive = (path) => {
        if (path === '/') return location.pathname === '/'
        return location.pathname.startsWith(path)
    }

    return (
        <header className="sticky top-0 z-50 shadow-md">
            <div className="bg-[#0B0F19] text-slate-200 text-[11px] py-1.5 px-4 border-b border-white/10">
                <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 md:gap-6 mx-auto md:mx-0 overflow-x-auto whitespace-nowrap no-scrollbar">
                        <span className="flex items-center gap-1.5 font-medium">
                            <Truck size={13} className="text-[#2DD4BF] shrink-0" />
                            <span>
                                Giao nhanh - <strong className="text-[#2DD4BF] font-semibold">Miễn phí</strong> đơn từ 500k
                            </span>
                        </span>
                        <span className="hidden sm:inline text-white/20">•</span>
                        <span className="hidden sm:flex items-center gap-1.5">
                            <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
                            <span>100% Chính hãng</span>
                        </span>
                        <span className="hidden lg:inline text-white/20">•</span>
                        <span className="hidden lg:flex items-center gap-1.5">
                            <RotateCcw size={13} className="text-[#2DD4BF] shrink-0" />
                            <span>Đổi trả 30 ngày</span>
                        </span>
                        <span className="hidden xl:inline text-white/20">•</span>
                        <span className="hidden xl:flex items-center gap-1.5">
                            <Headphones size={13} className="text-amber-300 shrink-0" />
                            <span>Hỗ trợ 24/7</span>
                        </span>
                    </div>

                    <div className="hidden md:flex items-center gap-4 text-slate-300 shrink-0">
                        <Link to="/products" className="hover:text-[#2DD4BF] transition-colors flex items-center gap-1">
                            <Sparkles size={12} className="text-[#2DD4BF]" />
                            <span>Bộ sưu tập mới</span>
                        </Link>
                        <span className="text-white/20">|</span>
                        <Link to={user ? '/orders' : '/login'} className="hover:text-[#2DD4BF] transition-colors flex items-center gap-1">
                            <Package size={12} />
                            <span>Tra cứu đơn hàng</span>
                        </Link>
                    </div>
                </div>
            </div>

            <div className="bg-[#111827] text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 lg:gap-4">
                    <div className="flex items-center gap-2.5 shrink-0">
                        <button
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            className="md:hidden p-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
                            aria-label="Mở menu"
                        >
                            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
                        </button>

                        <Link to="/" className="group flex items-center gap-1 pr-1">
                            <span className="font-display text-2xl sm:text-[28px] font-extrabold tracking-tight text-white group-hover:text-[#2DD4BF] transition-colors">
                                LUMÉ
                            </span>
                            <span className="w-2 h-2 rounded-full bg-[#2DD4BF] group-hover:scale-125 transition-transform" />
                        </Link>
                    </div>

                    <div className="relative hidden md:block shrink-0" ref={dropdownRef}>
                        <button
                            type="button"
                            onClick={() => setCatDropdownOpen((prev) => !prev)}
                            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs lg:text-sm font-semibold border transition-all ${
                                catDropdownOpen
                                    ? 'bg-[#14B8A6] text-white border-[#14B8A6] shadow-sm'
                                    : 'bg-white/10 hover:bg-white/15 text-white border-white/15'
                            }`}
                        >
                            <LayoutGrid size={16} className={catDropdownOpen ? 'text-white' : 'text-[#2DD4BF]'} />
                            <span>Danh mục</span>
                            <ChevronDown
                                size={15}
                                className={`transition-transform duration-200 ${catDropdownOpen ? 'rotate-180' : ''}`}
                            />
                        </button>

                        {catDropdownOpen && (
                            <div className="absolute left-0 mt-2.5 w-72 bg-white text-[#111827] rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 overflow-hidden">
                                <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        Danh mục thời trang
                                    </span>
                                    <Link
                                        to="/products"
                                        onClick={() => setCatDropdownOpen(false)}
                                        className="text-[11px] font-semibold text-[#0E9AA0] hover:underline"
                                    >
                                        Tất cả
                                    </Link>
                                </div>
                                <div className="max-h-80 overflow-y-auto py-1">
                                    {categories.length === 0 ? (
                                        <Link
                                            to="/products"
                                            onClick={() => setCatDropdownOpen(false)}
                                            className="flex items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors"
                                        >
                                            <span>Xem tất cả sản phẩm</span>
                                            <ChevronRight size={15} className="text-slate-400" />
                                        </Link>
                                    ) : (
                                        categories.map((cat) => {
                                            const Icon = getCategoryIcon(cat.name)
                                            return (
                                                <Link
                                                    key={cat.id}
                                                    to={`/products?category=${cat.id}`}
                                                    onClick={() => setCatDropdownOpen(false)}
                                                    className="flex items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors group"
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <span className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-teal-100 text-slate-600 group-hover:text-teal-700 flex items-center justify-center shrink-0 transition-colors">
                                                            <Icon size={15} />
                                                        </span>
                                                        <span className="truncate">{cat.name}</span>
                                                    </div>
                                                    <ChevronRight size={15} className="text-slate-400 group-hover:text-teal-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                                                </Link>
                                            )
                                        })
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <form
                        onSubmit={handleSearchSubmit}
                        className="hidden sm:flex flex-1 max-w-2xl bg-white rounded-xl items-center overflow-hidden shadow-xs ring-2 ring-transparent focus-within:ring-[#2DD4BF] transition-all"
                    >
                        <Search size={17} className="text-slate-400 ml-3.5 shrink-0" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Bạn muốn tìm áo sơ mi, đầm, pijama hôm nay?"
                            className="w-full px-3 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 outline-none bg-transparent"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors"
                                aria-label="Xóa từ khóa"
                            >
                                <X size={15} />
                            </button>
                        )}
                        <button
                            type="submit"
                            className="bg-[#14B8A6] hover:bg-[#0D9488] text-white px-4 py-2.5 text-xs font-bold transition-colors shrink-0 self-stretch flex items-center gap-1.5"
                        >
                            <span>Tìm</span>
                        </button>
                    </form>

                    <div className="flex items-center gap-2 shrink-0">
                        <Link
                            to="/cart"
                            aria-label="Giỏ hàng"
                            title="Giỏ hàng của bạn"
                            className="relative flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white text-xs sm:text-sm font-semibold transition-all group"
                        >
                            <div className="relative">
                                <ShoppingBag size={18} className="text-[#2DD4BF] group-hover:scale-105 transition-transform" />
                                {cartCount > 0 && (
                                    <span className="lg:hidden absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 bg-[#2DD4BF] text-[#111827] text-[10px] font-extrabold rounded-full flex items-center justify-center ring-2 ring-[#111827]">
                                        {cartCount > 99 ? '99+' : cartCount}
                                    </span>
                                )}
                            </div>
                            <span className="hidden lg:inline">Giỏ hàng</span>
                            {cartCount > 0 && (
                                <span className="hidden lg:flex min-w-[20px] h-5 px-1.5 bg-[#2DD4BF] text-[#111827] text-[11px] font-extrabold rounded-full items-center justify-center">
                                    {cartCount > 99 ? '99+' : cartCount}
                                </span>
                            )}
                        </Link>

                        {user ? (
                            <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 border-l border-white/15">
                                {user.role === 'admin' && (
                                    <Link
                                        to="/admin"
                                        className="hidden lg:inline-flex items-center px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#2DD4BF]/15 text-[#2DD4BF] border border-[#2DD4BF]/30 hover:bg-[#2DD4BF]/25 transition-colors"
                                    >
                                        Quản trị
                                    </Link>
                                )}

                                <Link
                                    to="/orders"
                                    className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
                                    title="Lịch sử đơn hàng"
                                >
                                    <Package size={15} className="text-[#2DD4BF]" />
                                    <span>Đơn hàng</span>
                                </Link>

                                <Link
                                    to="/profile"
                                    title="Hồ sơ cá nhân"
                                    className="flex items-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl py-1.5 px-2 sm:px-2.5 transition-all group"
                                >
                                    <div className="w-6 h-6 rounded-full bg-[#2DD4BF] text-[#111827] font-extrabold text-[11px] flex items-center justify-center uppercase overflow-hidden shrink-0">
                                        {user.avatar ? (
                                            <img
                                                src={getImageUrl(user.avatar)}
                                                alt={user.full_name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <span>{user.full_name ? user.full_name.charAt(0) : 'U'}</span>
                                        )}
                                    </div>
                                    <span className="hidden sm:inline text-xs font-semibold text-white max-w-[100px] lg:max-w-[125px] truncate">
                                        {user.full_name}
                                    </span>
                                </Link>

                                <button
                                    onClick={handleLogout}
                                    aria-label="Đăng xuất"
                                    title="Đăng xuất"
                                    className="p-2 rounded-xl text-slate-300 hover:text-rose-400 hover:bg-white/10 transition-colors"
                                >
                                    <LogOut size={17} />
                                </button>
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-[#14B8A6] text-white border border-white/15 hover:border-[#14B8A6] text-xs sm:text-sm font-semibold transition-all"
                            >
                                <User size={16} className="text-[#2DD4BF] group-hover:text-white" />
                                <span>Đăng nhập</span>
                            </Link>
                        )}
                    </div>
                </div>

                <div className="sm:hidden px-4 pb-3">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex bg-white rounded-xl items-center overflow-hidden shadow-xs"
                    >
                        <Search size={16} className="text-slate-400 ml-3 shrink-0" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Tìm sản phẩm thời trang LUMÉ..."
                            className="w-full px-2.5 py-2 text-xs text-[#111827] placeholder:text-slate-400 outline-none bg-transparent"
                        />
                        <button
                            type="submit"
                            className="bg-[#14B8A6] text-white px-3.5 py-2 text-xs font-bold shrink-0"
                        >
                            Tìm
                        </button>
                    </form>
                </div>
            </div>

            {mobileMenuOpen && (
                <div className="md:hidden border-t border-slate-200 bg-white px-5 py-4 shadow-xl max-h-[75vh] overflow-y-auto">
                    <nav className="flex flex-col gap-1.5">
                        <Link
                            to="/"
                            onClick={() => setMobileMenuOpen(false)}
                            className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                                isActive('/') ? 'bg-teal-50 text-teal-800' : 'text-slate-700 hover:bg-slate-50'
                            }`}
                        >
                            Trang chủ
                        </Link>
                        <Link
                            to="/products"
                            onClick={() => setMobileMenuOpen(false)}
                            className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                                isActive('/products') ? 'bg-teal-50 text-teal-800' : 'text-slate-700 hover:bg-slate-50'
                            }`}
                        >
                            Tất cả sản phẩm
                        </Link>

                        {categories.length > 0 && (
                            <div className="pt-2 mt-1 border-t border-slate-100">
                                <p className="px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    Danh mục
                                </p>
                                <div className="grid grid-cols-2 gap-1.5 mt-1">
                                    {categories.map((cat) => {
                                        const Icon = getCategoryIcon(cat.name)
                                        return (
                                            <Link
                                                key={cat.id}
                                                to={`/products?category=${cat.id}`}
                                                onClick={() => setMobileMenuOpen(false)}
                                                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-teal-700 text-xs font-medium transition-colors"
                                            >
                                                <Icon size={14} className="shrink-0 text-teal-600" />
                                                <span className="truncate">{cat.name}</span>
                                            </Link>
                                        )
                                    })}
                                </div>
                            </div>
                        )}

                        {user ? (
                            <div className="pt-2 mt-2 border-t border-slate-100 space-y-1">
                                <Link
                                    to="/profile"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                    <User size={16} /> Hồ sơ cá nhân ({user.full_name})
                                </Link>
                                <Link
                                    to="/orders"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                    <Package size={16} /> Đơn hàng của tôi
                                </Link>
                                {user.role === 'admin' && (
                                    <Link
                                        to="/admin"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="px-3.5 py-2.5 rounded-xl text-sm font-semibold text-teal-700 bg-teal-50 flex items-center gap-2"
                                    >
                                        Trang quản trị (Admin)
                                    </Link>
                                )}
                                <button
                                    onClick={handleLogout}
                                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 text-left flex items-center gap-2"
                                >
                                    <LogOut size={16} /> Đăng xuất
                                </button>
                            </div>
                        ) : (
                            <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                                <Link
                                    to="/login"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="py-2.5 rounded-xl bg-[#111827] text-white text-center text-xs font-bold"
                                >
                                    Đăng nhập
                                </Link>
                                <Link
                                    to="/register"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="py-2.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-center text-xs font-bold"
                                >
                                    Đăng ký
                                </Link>
                            </div>
                        )}
                    </nav>
                </div>
            )}
        </header>
    )
}

export default Header
