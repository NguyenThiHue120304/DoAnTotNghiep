import { LogOut, Search, ShoppingBag, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthContext'
import { useCart } from '../features/cart/CartContext'

function Header() {
    const { user, logout } = useAuth()
    const { cartCount } = useCart()
    const navigate = useNavigate()

    const handleLogout = () => {
        logout()
        navigate('/')
    }

    return (
        <header className="sticky top-0 z-50 bg-base">
            <div className="bg-brand-dark text-white text-sm text-center py-2 px-4">
                Miễn phí vận chuyển cho đơn hàng từ 500.000đ
            </div>

            <div className="flex items-center justify-between px-6 md:px-12 py-4 border-b border-base-alt">
                <Link to="/" className="font-display text-2xl font-bold text-ink">
                    LUMÉ<span className="text-brand-dark">.</span>
                </Link>

                <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
                    <Link to="/" className="hover:text-brand-dark transition-colors">Trang chủ</Link>
                    <Link to="/products" className="hover:text-brand-dark transition-colors">Sản phẩm</Link>
                </nav>

                <div className="flex items-center gap-5">
                    <button aria-label="Tìm kiếm" className="hover:text-brand-dark transition-colors">
                        <Search size={20} />
                    </button>
                    <Link to="/cart" aria-label="Giỏ hàng" className="relative hover:text-brand-dark transition-colors">
                        <ShoppingBag size={20} />
                        {cartCount > 0 && (
                            <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 bg-brand text-ink text-[10px] font-bold rounded-full flex items-center justify-center">
                                {cartCount}
                            </span>
                        )}
                    </Link>

                    {user ? (
                        <div className="flex items-center gap-4">
                            {user.role === 'admin' && (
                                <Link to="/admin" className="text-sm font-medium hidden md:inline hover:text-brand-dark">
                                    Quản trị
                                </Link>
                            )}
                            <Link to="/orders" className="text-sm font-medium hidden md:inline hover:text-brand-dark">
                                Đơn hàng
                            </Link>
                            <span className="text-sm font-medium hidden md:inline">Chào, {user.full_name}</span>
                            <button onClick={handleLogout} aria-label="Đăng xuất" className="hover:text-brand-dark transition-colors">
                                <LogOut size={20} />
                            </button>
                        </div>
                    ) : (
                        <Link to="/login" aria-label="Đăng nhập" className="hover:text-brand-dark transition-colors">
                            <User size={20} />
                        </Link>
                    )}
                </div>
            </div>
        </header>
    )
}

export default Header