import {
    ArrowRight,
    Check,
    ChevronLeft,
    ChevronRight,
    Copy,
    Flame,
    Gift,
    LayoutGrid,
    Package,
    PackageOpen,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    Tag,
    Truck,
    User,
    UserPlus,
    Zap
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import bannerPijamaSilk from '../../assets/banner-pijama-silk.jpg'
import bannerSpringSummer from '../../assets/banner-spring-summer.jpg'
import bannerWeekendSale from '../../assets/banner-weekend-sale.jpg'
import { useAuth } from '../auth/AuthContext'
import { getCategories, getProducts, getRecommendations } from '../products/api'
import { getCategoryIcon } from '../products/categoryIcons'
import ProductCard from '../products/ProductCard'

const HERO_SLIDES = [
    {
        id: 'spring-summer',
        tabTitle: 'BST Xuân Hè 2026',
        tabSub: 'Thanh lịch & Phóng khoáng',
        badge: 'BỘ SƯU TẬP MỚI',
        title: 'Tối giản hiện đại.\nChuẩn gu mỗi ngày.',
        description: 'Thiết kế linen & cotton cao cấp mang lại cảm giác thoáng nhẹ, tự tin trong mọi khoảnh khắc.',
        ctaText: 'Khám phá ngay',
        ctaLink: '/products',
        image: bannerSpringSummer,
        overlayClass: 'from-[#111827]/90 via-[#111827]/55 to-transparent',
    },
    {
        id: 'weekend-sale',
        tabTitle: 'Sale Cuối Tuần',
        tabSub: 'Ưu đãi đến 30%',
        badge: 'WEEKEND DEALS',
        title: 'Nâng tầm tủ đồ.\nƯu đãi đến 30%.',
        description: 'Áo sơ mi, blazer và quần âu phom dáng chuẩn được tuyển chọn với mức giá tốt nhất tuần.',
        ctaText: 'Săn ưu đãi',
        ctaLink: '/products',
        image: bannerWeekendSale,
        overlayClass: 'from-[#0F172A]/90 via-[#134E4A]/55 to-transparent',
    },
    {
        id: 'pijama-silk',
        tabTitle: 'Đồ Ngủ Pijama',
        tabSub: 'Lụa satin cao cấp',
        badge: 'SILK LOUNGEWEAR',
        title: 'Mềm mại tựa làn mây.\nThư thái tại gia.',
        description: 'Chất liệu lụa satin thoáng mát, nâng niu giấc ngủ và giữ trọn vẻ tinh tế ngay cả khi ở nhà.',
        ctaText: 'Xem đồ mặc nhà',
        ctaLink: '/products',
        image: bannerPijamaSilk,
        overlayClass: 'from-[#111827]/85 via-[#111827]/45 to-transparent',
    },
    {
        id: 'new-arrivals',
        tabTitle: 'Hàng Mới Về',
        tabSub: 'Cập nhật hàng tuần',
        badge: 'NEW ARRIVALS',
        title: 'Mặc điều bạn\nmuốn nói cùng LUMÉ.',
        description: 'Cập nhật những phom dáng xu hướng nhất mùa này — freeship cho mọi đơn hàng từ 500.000đ.',
        ctaText: 'Xem hàng mới',
        ctaLink: '/products',
        image: bannerSpringSummer,
        overlayClass: 'from-[#0B0F19]/90 via-[#0E7490]/50 to-transparent',
    },
]

const SUB_BANNERS = [
    {
        title: 'FLASH SALE',
        subtitle: 'Giảm sốc khung giờ vàng',
        cta: 'Mua ngay',
        to: '/products',
        icon: Zap,
        style: 'bg-[#111827] text-white border-[#111827] hover:border-[#2DD4BF]',
        badgeStyle: 'bg-[#2DD4BF] text-[#111827]',
        ctaStyle: 'text-[#2DD4BF]',
    },
    {
        title: 'BEST SELLER',
        subtitle: 'Top thiết kế bán chạy nhất',
        cta: 'Xem top',
        to: '/products',
        icon: Flame,
        style: 'bg-white text-[#111827] border-slate-200 hover:border-[#14B8A6]',
        badgeStyle: 'bg-teal-50 text-[#0E9AA0]',
        ctaStyle: 'text-[#0E9AA0]',
    },
    {
        title: 'COMBO TIẾT KIỆM',
        subtitle: 'Mua 2 sản phẩm giảm thêm 15%',
        cta: 'Chọn combo',
        to: '/products',
        icon: Gift,
        style: 'bg-gradient-to-br from-[#0F766E] to-[#14B8A6] text-white border-transparent hover:brightness-105',
        badgeStyle: 'bg-white/20 text-white',
        ctaStyle: 'text-white',
    },
]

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

function Home() {
    const { user } = useAuth()
    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState([])
    const [recommendations, setRecommendations] = useState([])
    const [loadingRecommendations, setLoadingRecommendations] = useState(false)
    const [loading, setLoading] = useState(true)

    const [activeSlide, setActiveSlide] = useState(0)
    const [sliderPaused, setSliderPaused] = useState(false)
    const [selectedHomeCategory, setSelectedHomeCategory] = useState(null)
    const [copiedCode, setCopiedCode] = useState(false)

    useEffect(() => {
        Promise.all([getProducts(), getCategories()])
            .then(([productsRes, categoriesRes]) => {
                setProducts(Array.isArray(productsRes.data) ? productsRes.data : [])
                setCategories(Array.isArray(categoriesRes.data) ? categoriesRes.data : [])
            })
            .catch((err) => console.error('Lỗi tải dữ liệu:', err))
            .finally(() => setLoading(false))
    }, [])

    useEffect(() => {
        if (user) {
            setLoadingRecommendations(true)
            getRecommendations()
                .then((res) => setRecommendations(Array.isArray(res.data) ? res.data : []))
                .catch((err) => {
                    console.error('Lỗi tải gợi ý:', err)
                    setRecommendations([])
                })
                .finally(() => setLoadingRecommendations(false))
        } else {
            setRecommendations([])
            setLoadingRecommendations(false)
        }
    }, [user])

    useEffect(() => {
        if (sliderPaused) return
        const timer = setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)
        }, 5000)
        return () => clearInterval(timer)
    }, [sliderPaused])

    const handleCopyVoucher = () => {
        navigator.clipboard?.writeText('LUME15').catch(() => {})
        setCopiedCode(true)
        setTimeout(() => setCopiedCode(false), 1800)
    }

    const prevSlide = () => {
        setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
    }

    const nextSlide = () => {
        setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)
    }

    const currentSlide = HERO_SLIDES[activeSlide]
    const displayedProducts = selectedHomeCategory
        ? products.filter((p) => p.category_id === selectedHomeCategory)
        : products

    return (
        <div className="bg-[#F8FAFC] min-h-screen pb-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 space-y-6">
                {/* 3-Column E-Commerce Hero Layout (20% / 58% / 22%) */}
                <section className="grid grid-cols-1 lg:grid-cols-[225px_minmax(0,1fr)_245px] xl:grid-cols-[240px_minmax(0,1fr)_265px] gap-3.5 items-stretch">
                    {/* Column 1: Vertical Category Menu (~20%) */}
                    <aside className="hidden lg:flex flex-col bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                                <LayoutGrid size={14} className="text-[#14B8A6]" />
                                <span>Danh mục</span>
                            </div>
                            <Link to="/products" className="text-[11px] font-semibold text-[#0E9AA0] hover:underline">
                                Tất cả
                            </Link>
                        </div>

                        <nav className="flex-1 py-1.5 overflow-y-auto">
                            {loading ? (
                                <div className="p-3 space-y-2.5 animate-pulse">
                                    {Array.from({ length: 7 }).map((_, i) => (
                                        <div key={i} className="h-7 bg-slate-100 rounded-lg" />
                                    ))}
                                </div>
                            ) : categories.length === 0 ? (
                                <div className="p-4 text-xs text-slate-400 text-center">
                                    Đang cập nhật danh mục...
                                </div>
                            ) : (
                                categories.map((cat) => {
                                    const Icon = getCategoryIcon(cat.name)
                                    return (
                                        <Link
                                            key={cat.id}
                                            to={`/products?category=${cat.id}`}
                                            className="flex items-center justify-between px-3.5 py-2.5 text-[13px] font-medium text-slate-700 hover:bg-teal-50/90 hover:text-[#0E9AA0] transition-colors group"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span className="w-6 h-6 rounded-lg bg-slate-100 group-hover:bg-teal-100 text-slate-600 group-hover:text-[#0E9AA0] flex items-center justify-center shrink-0 transition-colors">
                                                    <Icon size={14} />
                                                </span>
                                                <span className="truncate">{cat.name}</span>
                                            </div>
                                            <ChevronRight
                                                size={14}
                                                className="text-slate-400 group-hover:text-[#0E9AA0] group-hover:translate-x-0.5 transition-all shrink-0"
                                            />
                                        </Link>
                                    )
                                })
                            )}
                        </nav>

                        <div className="p-2.5 border-t border-slate-100 bg-slate-50/50 space-y-1">
                            <a
                                href="#featured-products"
                                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white hover:text-[#0E9AA0] transition-colors"
                            >
                                <span className="flex items-center gap-2">
                                    <Flame size={14} className="text-amber-500" />
                                    Sản phẩm nổi bật
                                </span>
                                <ChevronRight size={13} className="text-slate-400" />
                            </a>
                            <Link
                                to="/products"
                                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0E9AA0] hover:bg-white transition-colors"
                            >
                                <span className="flex items-center gap-2">
                                    <Sparkles size={14} />
                                    Khám phá toàn bộ
                                </span>
                                <ChevronRight size={13} />
                            </Link>
                        </div>
                    </aside>

                    {/* Column 2: Main Slider + Quick Tabs + 3 Sub-Banners (~58%) */}
                    <div className="flex flex-col gap-3 min-w-0">
                        {/* Slider Wrapper Card */}
                        <div
                            className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col"
                            onMouseEnter={() => setSliderPaused(true)}
                            onMouseLeave={() => setSliderPaused(false)}
                        >
                            {/* Top Quick Collection Tabs */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-100 bg-white">
                                {HERO_SLIDES.map((slide, index) => {
                                    const isActive = index === activeSlide
                                    return (
                                        <button
                                            key={slide.id}
                                            type="button"
                                            onClick={() => setActiveSlide(index)}
                                            className={`px-3 py-2.5 text-center transition-all border-b-2 cursor-pointer ${
                                                isActive
                                                    ? 'border-[#14B8A6] bg-teal-50/40'
                                                    : 'border-transparent hover:bg-slate-50'
                                            }`}
                                        >
                                            <p
                                                className={`text-[11px] sm:text-xs font-bold truncate ${
                                                    isActive ? 'text-[#0E9AA0]' : 'text-[#111827]'
                                                }`}
                                            >
                                                {slide.tabTitle}
                                            </p>
                                            <p className="text-[10px] text-slate-400 truncate hidden sm:block mt-0.5">
                                                {slide.tabSub}
                                            </p>
                                        </button>
                                    )
                                })}
                            </div>

                            {/* Main Banner Image & Editorial Content */}
                            <div className="relative h-[250px] sm:h-[310px] lg:h-[330px] overflow-hidden bg-[#111827] group">
                                <img
                                    src={currentSlide.image}
                                    alt={currentSlide.tabTitle}
                                    className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
                                />

                                {/* Editorial Gradient Overlay */}
                                <div className={`absolute inset-0 bg-gradient-to-r ${currentSlide.overlayClass}`} />

                                {/* Left Text Content */}
                                <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-10 max-w-lg text-white">
                                    <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-[#2DD4BF]/20 border border-[#2DD4BF]/40 text-[#2DD4BF] text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase mb-3 backdrop-blur-xs">
                                        <Sparkles size={12} />
                                        {currentSlide.badge}
                                    </span>

                                    <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight whitespace-pre-line tracking-tight drop-shadow-xs">
                                        {currentSlide.title}
                                    </h1>

                                    <p className="text-slate-200 text-xs sm:text-sm mt-2.5 leading-relaxed line-clamp-2 max-w-md">
                                        {currentSlide.description}
                                    </p>

                                    <div className="mt-4 sm:mt-5 flex items-center gap-3">
                                        <Link
                                            to={currentSlide.ctaLink}
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#14B8A6] hover:bg-[#0D9488] text-white text-xs sm:text-sm font-bold shadow-lg transition-all hover:-translate-y-0.5"
                                        >
                                            <span>{currentSlide.ctaText}</span>
                                            <ArrowRight size={15} />
                                        </Link>
                                    </div>
                                </div>

                                {/* Left/Right Arrow Controls */}
                                <button
                                    type="button"
                                    onClick={prevSlide}
                                    aria-label="Slide trước"
                                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#111827]/55 hover:bg-[#111827]/85 text-white flex items-center justify-center backdrop-blur-xs opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer"
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <button
                                    type="button"
                                    onClick={nextSlide}
                                    aria-label="Slide tiếp theo"
                                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#111827]/55 hover:bg-[#111827]/85 text-white flex items-center justify-center backdrop-blur-xs opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-all cursor-pointer"
                                >
                                    <ChevronRight size={18} />
                                </button>

                                {/* Bottom Dots */}
                                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                                    {HERO_SLIDES.map((s, idx) => (
                                        <button
                                            key={s.id}
                                            type="button"
                                            onClick={() => setActiveSlide(idx)}
                                            aria-label={`Chọn slide ${idx + 1}`}
                                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                                idx === activeSlide
                                                    ? 'w-6 bg-[#2DD4BF]'
                                                    : 'w-1.5 bg-white/50 hover:bg-white/80'
                                            }`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Bottom Row: 3 Sub-Banners */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            {SUB_BANNERS.map((banner) => {
                                const BannerIcon = banner.icon
                                return (
                                    <Link
                                        key={banner.title}
                                        to={banner.to}
                                        className={`rounded-2xl border p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex items-center justify-between gap-2 ${banner.style}`}
                                    >
                                        <div className="min-w-0">
                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide ${banner.badgeStyle}`}>
                                                <BannerIcon size={11} />
                                                {banner.title}
                                            </span>
                                            <p className="text-xs font-bold mt-1.5 truncate">
                                                {banner.subtitle}
                                            </p>
                                            <span className={`inline-flex items-center gap-1 text-[11px] font-bold mt-1 ${banner.ctaStyle}`}>
                                                <span>{banner.cta}</span>
                                                <ArrowRight size={11} />
                                            </span>
                                        </div>
                                    </Link>
                                )
                            })}
                        </div>
                    </div>

                    {/* Column 3: Member Card & Quick Deals (~22%) */}
                    <aside className="flex flex-col gap-3">
                        {/* Top Box: Member Welcome Card */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3">
                            {user ? (
                                <>
                                    <div className="flex items-center gap-3">
                                        <div className="w-11 h-11 rounded-full bg-[#111827] text-[#2DD4BF] font-extrabold text-sm flex items-center justify-center uppercase overflow-hidden shrink-0 ring-2 ring-[#2DD4BF]/30">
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
                                        <div className="min-w-0">
                                            <p className="text-[11px] text-slate-400 font-semibold">
                                                Chào mừng trở lại
                                            </p>
                                            <p className="font-display font-bold text-sm text-[#111827] truncate">
                                                {user.full_name}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 pt-1">
                                        <Link
                                            to="/profile"
                                            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-teal-50 text-[#111827] hover:text-[#0E9AA0] text-xs font-bold transition-colors"
                                        >
                                            <User size={13} />
                                            <span>Hồ sơ</span>
                                        </Link>
                                        <Link
                                            to="/orders"
                                            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                                        >
                                            <Package size={13} className="text-[#2DD4BF]" />
                                            <span>Đơn hàng</span>
                                        </Link>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="flex items-start gap-2.5">
                                        <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 text-[#0E9AA0] flex items-center justify-center shrink-0">
                                            <Sparkles size={19} />
                                        </div>
                                        <div>
                                            <h2 className="font-display text-sm font-extrabold text-[#111827] leading-snug">
                                                Chào mừng đến với LUMÉ.
                                            </h2>
                                            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                                                Đăng nhập hội viên để nhận ưu đãi & theo dõi đơn hàng dễ dàng.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <Link
                                            to="/login"
                                            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                                        >
                                            <User size={13} className="text-[#2DD4BF]" />
                                            <span>Đăng nhập</span>
                                        </Link>
                                        <Link
                                            to="/register"
                                            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#0E9AA0] border border-teal-200 text-xs font-bold transition-colors"
                                        >
                                            <UserPlus size={13} />
                                            <span>Đăng ký</span>
                                        </Link>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Bottom Box: Quick Perks & Voucher */}
                        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-3.5 flex-1 flex flex-col justify-between gap-3">
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-[#0E9AA0] text-[10px] font-extrabold uppercase tracking-wider">
                                        Đặc quyền LUMÉ
                                    </span>
                                    <Link to="/products" className="text-[11px] font-semibold text-slate-400 hover:text-[#0E9AA0]">
                                        Chi tiết &gt;
                                    </Link>
                                </div>

                                <ul className="space-y-2 text-xs">
                                    <li className="flex items-start gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100">
                                        <Tag size={14} className="text-[#14B8A6] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-bold text-[#111827] text-[11px]">Ưu đãi thành viên mới</p>
                                            <p className="text-[11px] text-slate-500">Giảm 15% cho đơn hàng đầu tiên</p>
                                        </div>
                                    </li>

                                    <li className="flex items-start gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100">
                                        <RotateCcw size={14} className="text-[#14B8A6] shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-bold text-[#111827] text-[11px]">Đổi trả 30 ngày</p>
                                            <p className="text-[11px] text-slate-500">Hỗ trợ đổi size miễn phí tận nơi</p>
                                        </div>
                                    </li>

                                    <li className="flex items-center justify-between gap-2 p-2 rounded-xl bg-teal-50/70 border border-teal-200/80">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold text-[#0E9AA0] uppercase">Mã hôm nay</p>
                                            <p className="font-display font-extrabold text-xs text-[#111827]">LUME15</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleCopyVoucher}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111827] hover:bg-slate-800 text-white text-[10px] font-bold transition-colors cursor-pointer shrink-0"
                                        >
                                            {copiedCode ? (
                                                <>
                                                    <Check size={11} className="text-[#2DD4BF]" />
                                                    <span>Đã chép</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy size={11} className="text-[#2DD4BF]" />
                                                    <span>Sao chép</span>
                                                </>
                                            )}
                                        </button>
                                    </li>
                                </ul>
                            </div>

                            <Link
                                to="/products"
                                className="rounded-xl bg-gradient-to-r from-[#111827] to-[#134E4A] text-white p-3 flex items-center justify-between group hover:shadow-md transition-all"
                            >
                                <div>
                                    <p className="text-[10px] font-bold text-[#2DD4BF] uppercase tracking-wider">
                                        Freeship toàn quốc
                                    </p>
                                    <p className="text-xs font-bold mt-0.5">Đơn từ 500.000đ</p>
                                </div>
                                <span className="w-7 h-7 rounded-lg bg-white/10 group-hover:bg-[#14B8A6] flex items-center justify-center transition-colors">
                                    <ArrowRight size={14} />
                                </span>
                            </Link>
                        </div>
                    </aside>
                </section>

                {/* Mobile Horizontal Category Pills (shown below hero on mobile/tablet where sidebar is hidden) */}
                {categories.length > 0 && (
                    <section className="lg:hidden bg-white rounded-2xl border border-slate-200/80 p-3 shadow-xs">
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                            <Link
                                to="/products"
                                className="px-3.5 py-2 rounded-xl bg-[#111827] text-white text-xs font-bold whitespace-nowrap shrink-0"
                            >
                                Tất cả
                            </Link>
                            {categories.map((cat) => {
                                const Icon = getCategoryIcon(cat.name)
                                return (
                                    <Link
                                        key={cat.id}
                                        to={`/products?category=${cat.id}`}
                                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-[#0E9AA0] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                                    >
                                        <Icon size={13} />
                                        <span>{cat.name}</span>
                                    </Link>
                                )
                            })}
                        </div>
                    </section>
                )}

                {/* Full-Width Horizontal Promo Strip */}
                <section className="rounded-2xl overflow-hidden bg-gradient-to-r from-[#111827] via-[#134E4A] to-[#0D9488] text-white shadow-sm px-5 sm:px-8 py-4 sm:py-5 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-4 text-center md:text-left">
                        <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-white/10 border border-white/15 items-center justify-center text-[#2DD4BF] shrink-0">
                            <Gift size={24} />
                        </div>
                        <div>
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2DD4BF]/20 text-[#2DD4BF] text-[10px] font-extrabold uppercase tracking-wider mb-1">
                                <Sparkles size={11} />
                                <span>Ưu đãi thành viên LUMÉ.</span>
                            </div>
                            <h2 className="font-display text-base sm:text-xl font-extrabold tracking-tight">
                                Giảm thêm 15% cho đơn hàng đầu tiên — Nhập mã <span className="text-[#2DD4BF]">LUME15</span>
                            </h2>
                        </div>
                    </div>

                    <Link
                        to="/products"
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#111827] text-xs sm:text-sm font-extrabold shadow-md transition-all hover:-translate-y-0.5 shrink-0"
                    >
                        <span>Xem ngay</span>
                        <ArrowRight size={15} />
                    </Link>
                </section>

                {/* 4 Compact Commitment Badges */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-sm transition-shadow">
                        <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0E9AA0] flex items-center justify-center shrink-0">
                            <Truck size={19} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#111827] truncate">Freeship từ 500k</p>
                            <p className="text-[11px] text-slate-500 truncate">Giao hỏa tốc toàn quốc</p>
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-sm transition-shadow">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                            <RotateCcw size={19} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#111827] truncate">Đổi trả 30 ngày</p>
                            <p className="text-[11px] text-slate-500 truncate">Hỗ trợ đổi size tận nơi</p>
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-sm transition-shadow">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <ShieldCheck size={19} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#111827] truncate">100% Chính hãng</p>
                            <p className="text-[11px] text-slate-500 truncate">Vải dệt cao cấp, bền đẹp</p>
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs hover:shadow-sm transition-shadow">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#111827] flex items-center justify-center shrink-0">
                            <Tag size={19} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#111827] truncate">Ưu đãi thành viên</p>
                            <p className="text-[11px] text-slate-500 truncate">Tích điểm nhận quà riêng</p>
                        </div>
                    </div>
                </section>

                {/* Personalized Recommendations Section */}
                {user && (
                    <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-5">
                        <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-teal-50 text-[#0E9AA0] border border-teal-100 flex items-center justify-center shrink-0">
                                    <Sparkles size={18} />
                                </div>
                                <div>
                                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#111827]">
                                        Gợi ý dành riêng cho bạn
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        Dựa trên phong cách và lịch sử tương tác của bạn
                                    </p>
                                </div>
                            </div>

                            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#111827] text-[#2DD4BF]">
                                Cá nhân hóa
                            </span>
                        </div>

                        {loadingRecommendations ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <ProductCardSkeleton key={i} />
                                ))}
                            </div>
                        ) : recommendations.length === 0 ? (
                            <div className="bg-gradient-to-br from-slate-50 to-teal-50/40 rounded-2xl border border-dashed border-slate-200 p-7 sm:p-9 text-center max-w-2xl mx-auto">
                                <div className="w-12 h-12 rounded-2xl bg-white border border-teal-100 shadow-2xs text-[#14B8A6] flex items-center justify-center mx-auto mb-3.5">
                                    <Sparkles size={22} />
                                </div>
                                <h3 className="font-display text-base sm:text-lg font-extrabold text-[#111827]">
                                    Hiện chưa có sản phẩm cá nhân hóa dành cho bạn
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">
                                    Tài khoản của bạn chưa có lịch sử xem hoặc mua sắm. Hãy khám phá các thiết kế của LUMÉ. để hệ thống gợi ý phong cách phù hợp nhất với riêng bạn!
                                </p>
                                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                                    <a
                                        href="#featured-products"
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-all hover:-translate-y-0.5"
                                    >
                                        <span>Khám phá sản phẩm ngay</span>
                                        <ArrowRight size={15} className="text-[#2DD4BF]" />
                                    </a>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
                                {recommendations.map((product) => (
                                    <ProductCard key={product.id} product={product} />
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* Featured Products & Quick Category Filter Section */}
                <section
                    id="featured-products"
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-5"
                >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="w-1.5 h-6 rounded-full bg-[#14B8A6]" />
                                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
                                    Sản phẩm nổi bật
                                </h2>
                            </div>
                            <p className="text-xs text-slate-500 mt-1 pl-3.5">
                                Tuyển chọn những thiết kế được yêu thích nhất tại LUMÉ.
                            </p>
                        </div>

                        {/* Quick Category Filter Tabs */}
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                            <button
                                type="button"
                                onClick={() => setSelectedHomeCategory(null)}
                                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                                    selectedHomeCategory === null
                                        ? 'bg-[#111827] text-white shadow-xs'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                }`}
                            >
                                Tất cả
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setSelectedHomeCategory(cat.id)}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                                        selectedHomeCategory === cat.id
                                            ? 'bg-[#14B8A6] text-white shadow-xs'
                                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}

                            <Link
                                to="/products"
                                className="inline-flex items-center gap-1 pl-2 text-xs font-bold text-[#0E9AA0] hover:text-[#111827] whitespace-nowrap transition-colors shrink-0"
                            >
                                <span>Xem toàn bộ</span>
                                <ArrowRight size={14} />
                            </Link>
                        </div>
                    </div>

                    {loading ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
                            {Array.from({ length: 10 }).map((_, i) => (
                                <ProductCardSkeleton key={i} />
                            ))}
                        </div>
                    ) : displayedProducts.length === 0 ? (
                        <div className="py-16 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-8 max-w-md mx-auto">
                            <PackageOpen size={44} className="mx-auto text-slate-400 mb-3" />
                            <p className="font-semibold text-[#111827]">Chưa có sản phẩm trong mục này</p>
                            <p className="text-xs text-slate-500 mt-1 mb-4">
                                Hãy chọn danh mục khác hoặc xem toàn bộ cửa hàng.
                            </p>
                            {selectedHomeCategory !== null && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedHomeCategory(null)}
                                    className="px-4 py-2 rounded-xl bg-[#111827] text-white text-xs font-bold hover:bg-slate-800 transition-colors"
                                >
                                    Xem tất cả sản phẩm
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-4">
                            {displayedProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    )
}

export default Home
