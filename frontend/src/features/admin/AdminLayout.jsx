import { BarChart3, LayoutGrid, LogOut, MessageSquare, Package, Tag, Users } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
const navItems = [
    { to: '/admin/products', label: 'Sản phẩm', icon: Package },
    { to: '/admin/categories', label: 'Danh mục', icon: Tag },
    { to: '/admin/orders', label: 'Đơn hàng', icon: LayoutGrid },
    { to: '/admin/users', label: 'Người dùng', icon: Users },
    { to: '/admin/stats', label: 'Thống kê', icon: BarChart3 },
    { to: '/admin/chat', label: 'Live Chat', icon: MessageSquare },
]

function AdminLayout() {
    const { logout } = useAuth()
    const location = useLocation()

    return (
        <div className="flex min-h-screen">
            <aside className="w-60 bg-ink text-white flex flex-col p-5 flex-shrink-0">
                <p className="font-display text-xl font-bold mb-1">
                    LUMÉ<span className="text-brand">.</span>
                </p>
                <p className="text-xs text-white/40 mb-8">Quản trị hệ thống</p>

                <nav className="flex-1 space-y-1">
                    {navItems.map(({ to, label, icon: Icon }) => {
                        const active = location.pathname.startsWith(to)
                        return (
                            <Link
                                key={to}
                                to={to}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${active ? 'bg-brand text-ink' : 'text-white/70 hover:bg-white/10'
                                    }`}
                            >
                                <Icon size={18} /> {label}
                            </Link>
                        )
                    })}
                </nav>

                <div className="space-y-1 pt-4 border-t border-white/10">
                    <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:bg-white/10 transition-colors">
                        <LogOut size={18} /> Đăng xuất
                    </button>
                </div>
            </aside>

            <main className="flex-1 bg-base-alt p-8 overflow-y-auto">
                <Outlet />
            </main>
        </div>
    )
}

export default AdminLayout