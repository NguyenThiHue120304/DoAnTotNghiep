import { ArrowRight, Headphones, Mail, MapPin, Phone, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'

function Footer() {
    return (
        <footer className="border-t border-slate-200 bg-white">
            {/* Trust Badges Bar */}
            <div className="border-b border-slate-100 bg-slate-50/80">
                <div className="max-w-7xl mx-auto px-6 lg:px-12 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-brand/15 text-brand-dark flex items-center justify-center shrink-0">
                            <Truck size={24} />
                        </div>
                        <div>
                            <p className="font-semibold text-sm text-ink">Giao hàng miễn phí</p>
                            <p className="text-xs text-slate-500 mt-0.5">Áp dụng cho mọi đơn từ 500k</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-accent/20 text-amber-700 flex items-center justify-center shrink-0">
                            <RotateCcw size={24} />
                        </div>
                        <div>
                            <p className="font-semibold text-sm text-ink">Đổi trả 30 ngày</p>
                            <p className="text-xs text-slate-500 mt-0.5">Thủ tục nhanh chóng, tiện lợi</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                            <ShieldCheck size={24} />
                        </div>
                        <div>
                            <p className="font-semibold text-sm text-ink">100% Chính hãng</p>
                            <p className="text-xs text-slate-500 mt-0.5">Cam kết nguồn gốc chất lượng</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-violet/10 text-violet flex items-center justify-center shrink-0">
                            <Headphones size={24} />
                        </div>
                        <div>
                            <p className="font-semibold text-sm text-ink">Tư vấn tận tâm</p>
                            <p className="text-xs text-slate-500 mt-0.5">Hỗ trợ khách hàng 24/7</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Footer Links */}
            <div className="bg-ink text-white">
                <div className="max-w-7xl mx-auto px-6 lg:px-12 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
                    {/* Brand Info */}
                    <div className="lg:col-span-2 space-y-4">
                        <Link to="/" className="inline-flex items-center gap-1">
                            <span className="font-display text-3xl font-extrabold text-white tracking-tight">
                                LUMÉ
                            </span>
                            <span className="w-2.5 h-2.5 rounded-full bg-brand" />
                        </Link>
                        <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                            Định hình phong cách thời trang đương đại với chất liệu cao cấp, phom dáng tinh tế và tính ứng dụng vượt trội cho người trẻ năng động.
                        </p>
                        <div className="flex items-center gap-3 pt-2">
                            <a
                                href="#"
                                className="w-9 h-9 rounded-full bg-white/10 hover:bg-brand hover:text-ink text-white flex items-center justify-center transition-all"
                                aria-label="Facebook"
                            >
                                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                            </a>
                            <a
                                href="#"
                                className="w-9 h-9 rounded-full bg-white/10 hover:bg-brand hover:text-ink text-white flex items-center justify-center transition-all"
                                aria-label="Instagram"
                            >
                                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                            </a>
                            <a
                                href="mailto:hotro@lume.vn"
                                className="w-9 h-9 rounded-full bg-white/10 hover:bg-brand hover:text-ink text-white flex items-center justify-center transition-all"
                                aria-label="Email"
                            >
                                <Mail size={18} />
                            </a>
                        </div>
                    </div>

                    {/* Shopping Links */}
                    <div>
                        <p className="font-semibold text-sm uppercase tracking-wider text-white mb-4">Mua sắm</p>
                        <ul className="space-y-3 text-sm text-slate-400">
                            <li>
                                <Link to="/products" className="hover:text-brand transition-colors">Tất cả sản phẩm</Link>
                            </li>
                            <li>
                                <Link to="/products" className="hover:text-brand transition-colors">Bộ sưu tập mới</Link>
                            </li>
                            <li>
                                <Link to="/products" className="hover:text-brand transition-colors">Sản phẩm bán chạy</Link>
                            </li>
                            <li>
                                <Link to="/products" className="hover:text-brand transition-colors">Khuyến mãi đặc biệt</Link>
                            </li>
                        </ul>
                    </div>

                    {/* Support Links */}
                    <div>
                        <p className="font-semibold text-sm uppercase tracking-wider text-white mb-4">Hỗ trợ khách hàng</p>
                        <ul className="space-y-3 text-sm text-slate-400">
                            <li>
                                <a href="#" className="hover:text-brand transition-colors">Chính sách đổi trả & bảo hành</a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-brand transition-colors">Hướng dẫn chọn size</a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-brand transition-colors">Phương thức thanh toán</a>
                            </li>
                            <li>
                                <Link to="/orders" className="hover:text-brand transition-colors">Tra cứu đơn hàng</Link>
                            </li>
                        </ul>
                    </div>

                    {/* Contact & Newsletter */}
                    <div>
                        <p className="font-semibold text-sm uppercase tracking-wider text-white mb-4">Liên hệ & Nhận tin</p>
                        <div className="space-y-2.5 text-sm text-slate-400 mb-4">
                            <p className="flex items-start gap-2">
                                <MapPin size={16} className="text-brand shrink-0 mt-0.5" />
                                <span>Đà Nẵng, Việt Nam</span>
                            </p>
                            <p className="flex items-center gap-2">
                                <Phone size={16} className="text-brand shrink-0" />
                                <span>1900 6868</span>
                            </p>
                            <p className="flex items-center gap-2">
                                <Mail size={16} className="text-brand shrink-0" />
                                <span>hotro@lume.vn</span>
                            </p>
                        </div>

                        {/* Newsletter Input */}
                        <form onSubmit={(e) => e.preventDefault()} className="relative">
                            <input
                                type="email"
                                placeholder="Nhập email nhận ưu đãi..."
                                className="w-full px-4 py-2.5 pr-10 rounded-xl bg-white/10 text-white placeholder:text-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-brand border border-white/10"
                            />
                            <button
                                type="button"
                                className="absolute right-1 top-1 bottom-1 px-2.5 bg-brand text-ink rounded-lg hover:bg-brand-dark hover:text-white transition-colors"
                                aria-label="Gửi email"
                            >
                                <ArrowRight size={14} />
                            </button>
                        </form>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="max-w-7xl mx-auto px-6 lg:px-12 py-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                    <p>© 2026 LUMÉ Fashion. Đồ án tốt nghiệp.</p>
                    <div className="flex items-center gap-4 text-slate-400">
                        <span>Điều khoản bảo mật</span>
                        <span>·</span>
                        <span>Quy chế hoạt động</span>
                        <span>·</span>
                        <span>COD & Banking</span>
                    </div>
                </div>
            </div>
        </footer>
    )
}

export default Footer
