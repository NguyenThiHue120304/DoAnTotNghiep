function Footer() {
    return (
        <footer className="bg-ink text-white mt-24">
            <div className="max-w-6xl mx-auto px-6 md:px-12 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
                <div>
                    <p className="font-display text-2xl font-bold mb-3">
                        LUMÉ<span className="text-brand">.</span>
                    </p>
                    <p className="text-sm text-white/60 leading-relaxed">
                        Thời trang trẻ trung, năng động, dành cho mọi phong cách sống.
                    </p>
                </div>

                <div>
                    <p className="font-semibold mb-3">Mua sắm</p>
                    <ul className="space-y-2 text-sm text-white/70">
                        <li>Sản phẩm mới</li>
                        <li>Đang giảm giá</li>
                        <li>Bán chạy nhất</li>
                    </ul>
                </div>

                <div>
                    <p className="font-semibold mb-3">Hỗ trợ</p>
                    <ul className="space-y-2 text-sm text-white/70">
                        <li>Chính sách đổi trả</li>
                        <li>Hướng dẫn mua hàng</li>
                        <li>Liên hệ</li>
                    </ul>
                </div>

                <div>
                    <p className="font-semibold mb-3">Liên hệ</p>
                    <p className="text-sm text-white/70">Đà Nẵng, Việt Nam</p>
                    <p className="text-sm text-white/70">hotro@lume.vn</p>
                </div>
            </div>

            <div className="text-center text-xs text-white/40 py-6 border-t border-white/10">
                © 2026 LUMÉ. Đồ án tốt nghiệp.
            </div>
        </footer>
    )
}

export default Footer