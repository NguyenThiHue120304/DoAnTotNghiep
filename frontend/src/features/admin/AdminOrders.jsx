import { 
    AlertCircle, 
    Calendar, 
    CheckCircle2, 
    ChevronDown, 
    ChevronLeft, 
    ChevronRight, 
    Clock, 
    Eye, 
    Filter, 
    LayoutGrid, 
    Loader2, 
    Package, 
    Search, 
    ShoppingBag, 
    Truck, 
    X, 
    XCircle 
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { getOrderById } from '../orders/api'
import { PaymentMethodBadge, PaymentStatusBadge } from '../orders/paymentBadges'
import { getProducts } from '../products/api'
import { getAllOrders, updateOrderStatus } from './api'

const statusOptions = ['pending', 'paid', 'shipped', 'completed', 'cancelled']

const statusConfig = {
    pending: {
        label: 'Chờ xử lý',
        badge: 'bg-amber-50 text-amber-700 border-amber-200',
        select: 'bg-amber-50/80 text-amber-800 border-amber-300',
        dot: 'bg-amber-500',
        icon: Clock,
    },
    paid: {
        label: 'Đã thanh toán',
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
        select: 'bg-blue-50/80 text-blue-800 border-blue-300',
        dot: 'bg-blue-500',
        icon: CheckCircle2,
    },
    shipped: {
        label: 'Đang giao hàng',
        badge: 'bg-purple-50 text-purple-700 border-purple-200',
        select: 'bg-purple-50/80 text-purple-800 border-purple-300',
        dot: 'bg-purple-500',
        icon: Truck,
    },
    completed: {
        label: 'Hoàn tất',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        select: 'bg-emerald-50/80 text-emerald-800 border-emerald-300',
        dot: 'bg-emerald-500',
        icon: CheckCircle2,
    },
    cancelled: {
        label: 'Đã hủy',
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        select: 'bg-rose-50/80 text-rose-800 border-rose-300',
        dot: 'bg-rose-500',
        icon: XCircle,
    },
}

const ITEMS_PER_PAGE = 8

function AdminOrders() {
    const [orders, setOrders] = useState([])
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [updatingId, setUpdatingId] = useState(null)

    // Filter & search states
    const [activeTab, setActiveTab] = useState('all') // all | pending | paid | shipped | completed | cancelled
    const [searchTerm, setSearchTerm] = useState('')
    const [currentPage, setCurrentPage] = useState(1)

    // Order detail modal state
    const [selectedOrder, setSelectedOrder] = useState(null)
    const [loadingDetail, setLoadingDetail] = useState(false)

    const loadOrders = async () => {
        setLoading(true)
        try {
            const [ordersRes, prodsRes] = await Promise.all([
                getAllOrders(),
                getProducts().catch(() => ({ data: [] }))
            ])
            setOrders(ordersRes.data || [])
            setProducts(prodsRes.data || [])
        } catch (err) {
            console.error('Không tải được đơn hàng:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadOrders()
    }, [])

    const handleStatusChange = async (orderId, newStatus) => {
        setUpdatingId(orderId)
        try {
            await updateOrderStatus(orderId, newStatus)
            setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o))
            if (selectedOrder && selectedOrder.id === orderId) {
                setSelectedOrder(prev => ({ ...prev, status: newStatus }))
            }
        } catch (err) {
            alert('Không thể cập nhật trạng thái đơn hàng.')
        } finally {
            setUpdatingId(null)
        }
    }

    const openOrderDetail = async (order) => {
        setSelectedOrder(order)
        setLoadingDetail(true)
        try {
            const res = await getOrderById(order.id)
            setSelectedOrder(res.data)
        } catch (err) {
            console.error('Lỗi tải chi tiết đơn hàng:', err)
        } finally {
            setLoadingDetail(false)
        }
    }

    // Product lookup map
    const productMap = useMemo(() => {
        const map = {}
        products.forEach(p => { map[p.id] = p })
        return map
    }, [products])

    // Tab counts
    const tabCounts = useMemo(() => {
        const counts = { all: orders.length, pending: 0, paid: 0, shipped: 0, completed: 0, cancelled: 0 }
        orders.forEach(o => {
            if (counts[o.status] !== undefined) {
                counts[o.status]++
            }
        })
        return counts
    }, [orders])

    // Filtered orders
    const filteredOrders = useMemo(() => {
        return orders.filter(o => {
            // Tab filter
            if (activeTab !== 'all' && o.status !== activeTab) return false

            // Search by order id (#12, 12)
            if (searchTerm.trim()) {
                const cleanTerm = searchTerm.trim().replace(/^#/, '').toLowerCase()
                const matchId = String(o.id).includes(cleanTerm)
                const matchUser = String(o.user_id).includes(cleanTerm)
                const matchDate = new Date(o.order_date).toLocaleDateString('vi-VN').includes(cleanTerm)
                if (!matchId && !matchUser && !matchDate) return false
            }

            return true
        }).sort((a, b) => new Date(b.order_date) - new Date(a.order_date))
    }, [orders, activeTab, searchTerm])

    // Pagination
    const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE) || 1
    const paginatedOrders = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE
        return filteredOrders.slice(start, start + ITEMS_PER_PAGE)
    }, [filteredOrders, currentPage])

    useEffect(() => {
        setCurrentPage(1)
    }, [activeTab, searchTerm])

    const tabs = [
        { id: 'all', label: 'Tất cả' },
        { id: 'pending', label: 'Chờ xử lý' },
        { id: 'paid', label: 'Đã thanh toán' },
        { id: 'shipped', label: 'Đang giao' },
        { id: 'completed', label: 'Hoàn tất' },
        { id: 'cancelled', label: 'Đã hủy' },
    ]

    return (
        <div className="space-y-6 pb-12">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                        Quản lý đơn hàng
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Theo dõi tình trạng đơn đặt hàng, xử lý giao vận và lịch sử thanh toán
                    </p>
                </div>
            </div>

            {/* Quick Filter Tabs & Search Bar */}
            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-4">
                {/* Status Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-slate-100">
                    {tabs.map((tab) => {
                        const count = tabCounts[tab.id] || 0
                        const isActive = activeTab === tab.id
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                                    isActive
                                        ? 'bg-ink text-brand shadow-xs'
                                        : 'text-slate-600 hover:text-ink hover:bg-slate-100'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                                    isActive ? 'bg-white/20 text-brand' : 'bg-slate-100 text-slate-500'
                                }`}>
                                    {count}
                                </span>
                            </button>
                        )
                    })}
                </div>

                {/* Search Bar */}
                <div className="flex items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Tìm kiếm theo mã đơn (ví dụ #1, #2), ngày..."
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

                    <p className="text-xs text-slate-400 hidden sm:block">
                        Tìm thấy <span className="font-bold text-slate-700">{filteredOrders.length}</span> đơn hàng
                    </p>
                </div>
            </div>

            {/* Orders Table */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead>
                            <tr className="bg-slate-50/80 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                                <th className="px-5 py-3.5">Mã đơn</th>
                                <th className="px-5 py-3.5">Ngày đặt</th>
                                <th className="px-5 py-3.5">Số lượng SP</th>
                                <th className="px-5 py-3.5">Tổng tiền</th>
                                <th className="px-5 py-3.5">Thanh toán</th>
                                <th className="px-5 py-3.5">Trạng thái xử lý</th>
                                <th className="px-5 py-3.5 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                                        <div className="inline-block w-6 h-6 border-2 border-slate-300 border-t-brand-dark rounded-full animate-spin mb-2" />
                                        <p className="text-xs">Đang tải danh sách đơn hàng...</p>
                                    </td>
                                </tr>
                            ) : paginatedOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-12 text-center">
                                        <div className="max-w-xs mx-auto flex flex-col items-center">
                                            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                                                <ShoppingBag size={24} />
                                            </div>
                                            <p className="font-semibold text-sm text-slate-700">Không có đơn hàng nào</p>
                                            <p className="text-xs text-slate-400 mt-1">
                                                {searchTerm ? 'Không khớp từ khóa tìm kiếm.' : 'Chưa có đơn hàng trong trạng thái này.'}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                paginatedOrders.map((order) => {
                                    const cfg = statusConfig[order.status] || statusConfig.pending
                                    const isUpdating = updatingId === order.id
                                    const totalAmount = order.total + (order.shipping_fee || 0)

                                    return (
                                        <tr key={order.id} className="hover:bg-slate-50/70 transition-colors group">
                                            {/* Mã đơn */}
                                            <td className="px-5 py-3.5">
                                                <button
                                                    onClick={() => openOrderDetail(order)}
                                                    className="inline-flex items-center gap-1 font-mono font-bold text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 hover:bg-ink hover:text-brand transition-colors cursor-pointer"
                                                    title="Xem chi tiết đơn này"
                                                >
                                                    <span>#{order.id}</span>
                                                </button>
                                            </td>

                                            {/* Ngày đặt */}
                                            <td className="px-5 py-3.5 text-slate-600 text-xs">
                                                <div className="flex items-center gap-1.5">
                                                    <Calendar size={13} className="text-slate-400 shrink-0" />
                                                    <span>{new Date(order.order_date).toLocaleDateString('vi-VN')}</span>
                                                    <span className="text-[11px] text-slate-400">
                                                        {new Date(order.order_date).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                            </td>

                                            {/* Số sản phẩm */}
                                            <td className="px-5 py-3.5">
                                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                                                    <Package size={14} className="text-slate-400" />
                                                    <span>{order.items?.length || 0} sản phẩm</span>
                                                </span>
                                            </td>

                                            {/* Tổng tiền */}
                                            <td className="px-5 py-3.5 font-bold text-slate-900">
                                                {totalAmount.toLocaleString('vi-VN')}đ
                                            </td>

                                            {/* Thanh toán */}
                                            <td className="px-5 py-3.5">
                                                <div className="flex flex-col items-start gap-1">
                                                    <PaymentMethodBadge method={order.payment_method} />
                                                    <PaymentStatusBadge status={order.payment_status} />
                                                </div>
                                            </td>

                                            {/* Trạng thái Dropdown màu sắc */}
                                            <td className="px-5 py-3.5">
                                                <div className="relative inline-block">
                                                    <select
                                                        value={order.status}
                                                        disabled={isUpdating}
                                                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                                        className={`appearance-none px-3 py-1.5 pr-7 rounded-xl border text-xs font-bold transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand/30 ${cfg.select} ${
                                                            isUpdating ? 'opacity-50 cursor-wait' : ''
                                                        }`}
                                                    >
                                                        {statusOptions.map((s) => (
                                                            <option key={s} value={s}>
                                                                {statusConfig[s]?.label || s}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                                                </div>
                                            </td>

                                            {/* Thao tác (Nút Chi tiết con mắt) */}
                                            <td className="px-5 py-3.5 text-right">
                                                <button
                                                    onClick={() => openOrderDetail(order)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-ink hover:bg-slate-100 border border-slate-200/80 transition-all cursor-pointer"
                                                    title="Xem chi tiết đơn hàng"
                                                >
                                                    <Eye size={14} className="text-slate-500" />
                                                    <span>Chi tiết</span>
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {filteredOrders.length > 0 && (
                    <div className="px-5 py-3.5 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                        <div>
                            Hiển thị <span className="font-bold text-slate-700">{Math.min(filteredOrders.length, (currentPage - 1) * ITEMS_PER_PAGE + 1)}</span> - <span className="font-bold text-slate-700">{Math.min(filteredOrders.length, currentPage * ITEMS_PER_PAGE)}</span> trên tổng số <span className="font-bold text-slate-700">{filteredOrders.length}</span> đơn hàng
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Order Detail Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs">
                    <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl overflow-hidden animate-scale-in max-h-[90vh] flex flex-col">
                        {/* Modal Header */}
                        <div className="p-5 sm:p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-ink text-brand flex items-center justify-center font-mono font-bold text-sm">
                                    #{selectedOrder.id}
                                </div>
                                <div>
                                    <h3 className="font-bold text-base text-ink flex items-center gap-2">
                                        <span>Chi tiết đơn hàng #{selectedOrder.id}</span>
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Ngày đặt: {new Date(selectedOrder.order_date).toLocaleString('vi-VN')}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
                            {/* Trạng thái & Thay đổi */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                                <div>
                                    <span className="text-xs text-slate-500 block mb-1 font-medium">Trạng thái hiện tại:</span>
                                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                                        statusConfig[selectedOrder.status]?.badge || 'bg-slate-100'
                                    }`}>
                                        <span className={`w-2 h-2 rounded-full ${statusConfig[selectedOrder.status]?.dot || 'bg-slate-400'}`} />
                                        {statusConfig[selectedOrder.status]?.label || selectedOrder.status}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-500 font-medium">Cập nhật:</span>
                                    <select
                                        value={selectedOrder.status}
                                        onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                                        className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand"
                                    >
                                        {statusOptions.map((s) => (
                                            <option key={s} value={s}>
                                                {statusConfig[s]?.label || s}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Danh sách sản phẩm trong đơn */}
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                                    Sản phẩm trong đơn ({selectedOrder.items?.length || 0})
                                </h4>
                                <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                                    {selectedOrder.items?.map((item, idx) => {
                                        const prod = productMap[item.product_id]
                                        return (
                                            <div key={item.id || idx} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/50">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-400 font-bold text-xs">
                                                        #{item.product_id}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold text-slate-800 truncate">
                                                            {prod?.name || `Sản phẩm #${item.product_id}`}
                                                        </p>
                                                        <p className="text-xs text-slate-500">
                                                            Số lượng: <span className="font-bold text-slate-700">{item.quantity}</span> • Đơn giá: {item.price.toLocaleString('vi-VN')}đ
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="font-bold text-sm text-slate-900 shrink-0">
                                                    {(item.price * item.quantity).toLocaleString('vi-VN')}đ
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* Tóm tắt thanh toán */}
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                                    <div className="flex items-center gap-2">
                                        <span className="text-slate-500">Thanh toán:</span>
                                        <PaymentMethodBadge method={selectedOrder.payment_method} />
                                        <PaymentStatusBadge status={selectedOrder.payment_status} />
                                    </div>
                                    {selectedOrder.transaction_code && (
                                        <span className="font-mono font-bold text-[#0E9AA0] bg-white px-2 py-0.5 rounded border border-slate-200">
                                            GD: {selectedOrder.transaction_code}
                                        </span>
                                    )}
                                </div>
                                <div className="flex justify-between text-slate-600">
                                    <span>Tạm tính tiền hàng:</span>
                                    <span className="font-semibold text-slate-800">{selectedOrder.total.toLocaleString('vi-VN')}đ</span>
                                </div>
                                <div className="flex justify-between text-slate-600">
                                    <span>Phí giao hàng:</span>
                                    <span className="font-semibold text-slate-800">
                                        {selectedOrder.shipping_fee ? `${selectedOrder.shipping_fee.toLocaleString('vi-VN')}đ` : 'Miễn phí'}
                                    </span>
                                </div>
                                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-ink">
                                    <span>Tổng số tiền thanh toán:</span>
                                    <span className="text-base text-brand-dark">
                                        {(selectedOrder.total + (selectedOrder.shipping_fee || 0)).toLocaleString('vi-VN')}đ
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="px-5 py-2 rounded-xl bg-slate-900 text-brand text-xs font-bold hover:bg-slate-800 transition-colors"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default AdminOrders
