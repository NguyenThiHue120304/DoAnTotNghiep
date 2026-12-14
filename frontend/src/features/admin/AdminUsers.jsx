import { 
    AlertCircle, 
    CheckCircle2, 
    ChevronLeft, 
    ChevronRight, 
    Filter, 
    Lock, 
    Plus, 
    Search, 
    ShieldAlert, 
    ShieldCheck, 
    Trash2, 
    Unlock, 
    UserCheck, 
    Users, 
    UserX, 
    X 
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { createUser, deleteUser, getAllUsers, updateUser } from './api'

const ITEMS_PER_PAGE = 8

function AdminUsers() {
    const { user: currentAdmin } = useAuth()
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)

    // Filter states
    const [searchTerm, setSearchTerm] = useState('')
    const [roleFilter, setRoleFilter] = useState('all') // all | customer | admin
    const [statusFilter, setStatusFilter] = useState('all') // all | active | locked
    const [currentPage, setCurrentPage] = useState(1)

    // Create Modal state
    const [showCreateModal, setShowCreateModal] = useState(false)
    const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'customer' })
    const [createError, setCreateError] = useState(null)
    const [isCreating, setIsCreating] = useState(false)

    // Lock Reason Modal state
    const [lockingUser, setLockingUser] = useState(null)
    const [lockReason, setLockReason] = useState('')
    const [busyId, setBusyId] = useState(null)

    const loadUsers = () => {
        setLoading(true)
        getAllUsers()
            .then((res) => setUsers(res.data || []))
            .catch(() => alert('Không thể tải danh sách người dùng.'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadUsers()
    }, [])

    const handleCreate = async (e) => {
        e.preventDefault()
        setCreateError(null)
        setIsCreating(true)
        try {
            await createUser(form)
            setForm({ full_name: '', email: '', password: '', role: 'customer' })
            setShowCreateModal(false)
            loadUsers()
        } catch (err) {
            setCreateError(err.response?.data?.detail || 'Không thể tạo người dùng.')
        } finally {
            setIsCreating(false)
        }
    }

    const handleRoleChange = async (id, role) => {
        setBusyId(id)
        try {
            await updateUser(id, { role })
            loadUsers()
        } catch (err) {
            alert(err.response?.data?.detail || 'Không thể đổi vai trò.')
        } finally {
            setBusyId(null)
        }
    }

    const handleLockSubmit = async (e) => {
        e.preventDefault()
        if (!lockingUser) return

        const reason = lockReason.trim() || 'Vi phạm chính sách của LUMÉ.'
        setBusyId(lockingUser.id)
        try {
            await updateUser(lockingUser.id, { is_active: false, lock_reason: reason })
            setLockingUser(null)
            setLockReason('')
            loadUsers()
        } catch (err) {
            alert(err.response?.data?.detail || 'Không thể khóa tài khoản.')
        } finally {
            setBusyId(null)
        }
    }

    const handleUnlock = async (u) => {
        if (!window.confirm(`Mở khóa cho tài khoản "${u.full_name}"?`)) return
        setBusyId(u.id)
        try {
            await updateUser(u.id, { is_active: true, lock_reason: null })
            loadUsers()
        } catch (err) {
            alert(err.response?.data?.detail || 'Không thể mở khóa tài khoản.')
        } finally {
            setBusyId(null)
        }
    }

    const handleDelete = async (u) => {
        if (!window.confirm(`Xóa tài khoản "${u.full_name}"? Hành động này không thể hoàn tác.`)) return
        try {
            await deleteUser(u.id)
            loadUsers()
        } catch (err) {
            alert(err.response?.data?.detail || 'Không thể xóa người dùng. Người dùng có thể đã có đơn hàng trong hệ thống.')
        }
    }

    // Metrics summary
    const metrics = useMemo(() => {
        const total = users.length
        let admins = 0
        let customers = 0
        let locked = 0

        users.forEach(u => {
            if (u.role === 'admin') admins++
            else customers++

            if (!u.is_active) locked++
        })

        return { total, admins, customers, locked }
    }, [users])

    // Filtered users
    const filteredUsers = useMemo(() => {
        return users.filter(u => {
            if (searchTerm.trim()) {
                const term = searchTerm.toLowerCase()
                const matchName = u.full_name?.toLowerCase().includes(term)
                const matchEmail = u.email?.toLowerCase().includes(term)
                if (!matchName && !matchEmail) return false
            }

            if (roleFilter !== 'all' && u.role !== roleFilter) return false
            if (statusFilter === 'active' && !u.is_active) return false
            if (statusFilter === 'locked' && u.is_active) return false

            return true
        })
    }, [users, searchTerm, roleFilter, statusFilter])

    // Pagination
    const totalPages = Math.ceil(filteredUsers.length / ITEMS_PER_PAGE) || 1
    const paginatedUsers = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE
        return filteredUsers.slice(start, start + ITEMS_PER_PAGE)
    }, [filteredUsers, currentPage])

    useEffect(() => {
        setCurrentPage(1)
    }, [searchTerm, roleFilter, statusFilter])

    return (
        <div className="space-y-6 pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                        Quản lý người dùng
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Phân quyền quản trị viên, kiểm soát trạng thái tài khoản và người dùng
                    </p>
                </div>
                <button
                    onClick={() => {
                        setForm({ full_name: '', email: '', password: '', role: 'customer' })
                        setCreateError(null)
                        setShowCreateModal(true)
                    }}
                    className="inline-flex items-center justify-center gap-2 bg-ink text-brand font-bold px-5 py-2.5 rounded-xl text-sm hover:bg-slate-800 transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
                >
                    <Plus size={18} className="text-brand" />
                    <span>Thêm tài khoản</span>
                </button>
            </div>

            {/* 1. Summary Metrics Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tổng tài khoản</p>
                        <p className="text-2xl font-bold text-ink mt-1.5">{metrics.total}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Người dùng hệ thống</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <Users size={22} />
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-violet uppercase tracking-wider">Quản trị viên</p>
                        <p className="text-2xl font-bold text-violet mt-1.5">{metrics.admins}</p>
                        <p className="text-[11px] text-violet/70 mt-0.5">Quyền Admin</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-violet/10 text-violet flex items-center justify-center shrink-0">
                        <ShieldCheck size={22} />
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Khách hàng</p>
                        <p className="text-2xl font-bold text-emerald-700 mt-1.5">{metrics.customers}</p>
                        <p className="text-[11px] text-emerald-600/70 mt-0.5">Tài khoản mua sắm</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <UserCheck size={22} />
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs flex items-center justify-between">
                    <div>
                        <p className="text-xs font-semibold text-rose-600 uppercase tracking-wider">Tài khoản bị khóa</p>
                        <p className="text-2xl font-bold text-rose-600 mt-1.5">{metrics.locked}</p>
                        <p className="text-[11px] text-rose-600/70 mt-0.5">Vi phạm chính sách</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                        <UserX size={22} />
                    </div>
                </div>
            </div>

            {/* 2. Toolbar */}
            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Tìm kiếm người dùng theo họ tên, email..."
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

                <div className="flex items-center gap-2 sm:gap-3">
                    {/* Role Filter */}
                    <div className="relative">
                        <select
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            className="appearance-none px-3.5 py-2 pr-8 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm text-slate-700 font-medium focus:outline-none focus:border-brand-dark focus:bg-white transition-all cursor-pointer"
                        >
                            <option value="all">Tất cả vai trò</option>
                            <option value="admin">Quản trị viên (Admin)</option>
                            <option value="customer">Khách hàng (Customer)</option>
                        </select>
                        <Filter size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    </div>

                    {/* Status Filter */}
                    <div className="relative">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="appearance-none px-3.5 py-2 pr-8 rounded-xl border border-slate-200 bg-slate-50/50 text-xs sm:text-sm text-slate-700 font-medium focus:outline-none focus:border-brand-dark focus:bg-white transition-all cursor-pointer"
                        >
                            <option value="all">Tất cả trạng thái</option>
                            <option value="active">Đang hoạt động</option>
                            <option value="locked">Đã bị khóa</option>
                        </select>
                        <Filter size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    </div>
                </div>
            </div>

            {/* 3. Users Table */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead>
                            <tr className="bg-slate-50/80 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                                <th className="px-5 py-3.5">Người dùng</th>
                                <th className="px-5 py-3.5">Email</th>
                                <th className="px-5 py-3.5">Vai trò</th>
                                <th className="px-5 py-3.5">Trạng thái</th>
                                <th className="px-5 py-3.5 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                                        <div className="inline-block w-6 h-6 border-2 border-slate-300 border-t-brand-dark rounded-full animate-spin mb-2" />
                                        <p className="text-xs">Đang tải danh sách người dùng...</p>
                                    </td>
                                </tr>
                            ) : paginatedUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-12 text-center">
                                        <div className="max-w-xs mx-auto flex flex-col items-center">
                                            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                                                <Users size={24} />
                                            </div>
                                            <p className="font-semibold text-sm text-slate-700">Không tìm thấy người dùng</p>
                                            <p className="text-xs text-slate-400 mt-1">
                                                Thử thay đổi từ khóa hoặc bộ lọc vai trò.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                paginatedUsers.map((u) => {
                                    const isSelf = u.id === currentAdmin?.id
                                    const isBusy = busyId === u.id

                                    return (
                                        <tr key={u.id} className="hover:bg-slate-50/70 transition-colors group">
                                            {/* Avatar & Họ tên */}
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-ink font-bold text-xs flex items-center justify-center uppercase shrink-0">
                                                        {u.full_name?.charAt(0) || 'U'}
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                                                            <span>{u.full_name}</span>
                                                            {isSelf && (
                                                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-cyan-100 text-cyan-800 border border-cyan-200">
                                                                    Bạn
                                                                </span>
                                                            )}
                                                        </p>
                                                        <p className="text-[11px] text-slate-400 font-mono">ID: #{u.id}</p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Email */}
                                            <td className="px-5 py-3.5 text-slate-600 font-mono text-xs">
                                                {u.email}
                                            </td>

                                            {/* Vai trò */}
                                            <td className="px-5 py-3.5">
                                                <select
                                                    value={u.role}
                                                    disabled={isBusy || isSelf}
                                                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                                    className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer focus:outline-none ${
                                                        u.role === 'admin'
                                                            ? 'bg-violet/10 text-violet border-violet/30'
                                                            : 'bg-slate-100 text-slate-700 border-slate-200'
                                                    } ${isSelf ? 'opacity-70 cursor-not-allowed' : ''}`}
                                                >
                                                    <option value="customer">Khách hàng</option>
                                                    <option value="admin">Quản trị viên</option>
                                                </select>
                                            </td>

                                            {/* Trạng thái */}
                                            <td className="px-5 py-3.5">
                                                {u.is_active ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                        Hoạt động
                                                    </span>
                                                ) : (
                                                    <span 
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200"
                                                        title={u.lock_reason ? `Lý do: ${u.lock_reason}` : 'Đã bị khóa'}
                                                    >
                                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                                        Đã khóa
                                                    </span>
                                                )}
                                            </td>

                                            {/* Thao tác */}
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {u.is_active ? (
                                                        <button
                                                            onClick={() => {
                                                                setLockingUser(u)
                                                                setLockReason('')
                                                            }}
                                                            disabled={isBusy || isSelf}
                                                            title={isSelf ? 'Không thể tự khóa tài khoản của mình' : 'Khóa tài khoản'}
                                                            className="p-2 rounded-xl text-slate-500 hover:text-amber-700 hover:bg-amber-50 border border-transparent hover:border-amber-200 transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                                        >
                                                            <Lock size={15} />
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => handleUnlock(u)}
                                                            disabled={isBusy}
                                                            title="Mở khóa tài khoản"
                                                            className="p-2 rounded-xl text-emerald-600 hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition-all cursor-pointer"
                                                        >
                                                            <Unlock size={15} />
                                                        </button>
                                                    )}

                                                    <button
                                                        onClick={() => handleDelete(u)}
                                                        disabled={isSelf || isBusy}
                                                        title={isSelf ? 'Không thể tự xóa chính mình' : 'Xóa người dùng'}
                                                        className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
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

                {/* Pagination */}
                {filteredUsers.length > 0 && (
                    <div className="px-5 py-3.5 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                        <div>
                            Hiển thị <span className="font-bold text-slate-700">{Math.min(filteredUsers.length, (currentPage - 1) * ITEMS_PER_PAGE + 1)}</span> - <span className="font-bold text-slate-700">{Math.min(filteredUsers.length, currentPage * ITEMS_PER_PAGE)}</span> trên tổng số <span className="font-bold text-slate-700">{filteredUsers.length}</span> người dùng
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

            {/* Modal Tạo Tài Khoản */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs">
                    <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md p-6 animate-scale-in">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h3 className="text-base font-bold text-ink">Thêm tài khoản mới</h3>
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {createError && (
                            <p className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                                {createError}
                            </p>
                        )}

                        <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                                    Họ và tên <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.full_name}
                                    onChange={(e) => setForm(p => ({ ...p, full_name: e.target.value }))}
                                    placeholder="Nguyễn Văn A"
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-brand-dark"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                                    Email đăng nhập <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={form.email}
                                    onChange={(e) => setForm(p => ({ ...p, email: e.target.value }))}
                                    placeholder="example@gmail.com"
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-brand-dark"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                                    Mật khẩu <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    required
                                    minLength={6}
                                    value={form.password}
                                    onChange={(e) => setForm(p => ({ ...p, password: e.target.value }))}
                                    placeholder="Tối thiểu 6 ký tự"
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-brand-dark"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                                    Vai trò tài khoản
                                </label>
                                <select
                                    value={form.role}
                                    onChange={(e) => setForm(p => ({ ...p, role: e.target.value }))}
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-brand-dark bg-white cursor-pointer"
                                >
                                    <option value="customer">Khách hàng (Customer)</option>
                                    <option value="admin">Quản trị viên (Admin)</option>
                                </select>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    disabled={isCreating}
                                    className="px-5 py-2 rounded-xl bg-ink text-brand hover:bg-slate-800 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-xs"
                                >
                                    {isCreating ? 'Đang tạo...' : 'Tạo tài khoản'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Nhập Lý Do Khóa Tài Khoản */}
            {lockingUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs">
                    <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md p-6 animate-scale-in">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2 text-rose-600">
                                <Lock size={18} />
                                <h3 className="text-base font-bold text-ink">Khóa tài khoản</h3>
                            </div>
                            <button
                                onClick={() => setLockingUser(null)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <p className="text-xs text-slate-600 mt-3">
                            Bạn đang chuẩn bị khóa tài khoản của <span className="font-bold text-slate-900">{lockingUser.full_name}</span> ({lockingUser.email}).
                        </p>

                        <form onSubmit={handleLockSubmit} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                                    Lý do khóa tài khoản <span className="text-rose-500">*</span>
                                </label>
                                <textarea
                                    rows={3}
                                    required
                                    value={lockReason}
                                    onChange={(e) => setLockReason(e.target.value)}
                                    placeholder="Nhập lý do khóa (Ví dụ: Vi phạm quy định đặt hàng, spam...)"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-200"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setLockingUser(null)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2 rounded-xl bg-rose-600 text-white hover:bg-rose-700 text-xs font-bold transition-all shadow-xs cursor-pointer"
                                >
                                    Xác nhận khóa
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default AdminUsers
