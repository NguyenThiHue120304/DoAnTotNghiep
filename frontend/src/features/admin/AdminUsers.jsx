import { Lock, Plus, Trash2, Unlock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { createUser, deleteUser, getAllUsers, updateUser } from './api'

function AdminUsers() {
    const { user: currentAdmin } = useAuth()
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'customer' })
    const [error, setError] = useState(null)
    const [busyId, setBusyId] = useState(null)

    const loadUsers = () => {
        setLoading(true)
        getAllUsers().then((res) => setUsers(res.data)).finally(() => setLoading(false))
    }

    useEffect(() => {
        loadUsers()
    }, [])

    const handleCreate = async (e) => {
        e.preventDefault()
        setError(null)
        try {
            await createUser(form)
            setForm({ full_name: '', email: '', password: '', role: 'customer' })
            setShowForm(false)
            loadUsers()
        } catch (err) {
            setError(err.response?.data?.detail || 'Không thể tạo người dùng.')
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

    const handleToggleActive = async (u) => {
        let lock_reason = null;
        if (u.is_active) {
            const reason = window.prompt(`Nhập lý do khóa tài khoản "${u.full_name}":`)
            if (reason === null) return
            lock_reason = reason || "Vi phạm chính sách."
        }
        
        console.log("Dữ liệu gửi lên server:", { is_active: !u.is_active, lock_reason });
        
        setBusyId(u.id)
        try {
            const res = await updateUser(u.id, { is_active: !u.is_active, lock_reason })
            console.log("Kết quả từ server:", res.data);
            loadUsers()
        } catch (err) {
            console.error("Lỗi chi tiết từ server:", err.response);
            alert(err.response?.data?.detail || 'Không thể cập nhật trạng thái.')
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
            alert(err.response?.data?.detail || 'Không thể xóa người dùng.')
        }
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="font-display text-2xl font-bold">Quản lý người dùng</h1>
                <button onClick={() => setShowForm((s) => !s)}
                    className="inline-flex items-center gap-2 bg-ink text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-brand-dark transition-colors">
                    <Plus size={16} /> Thêm tài khoản
                </button>
            </div>

            {showForm && (
                <form onSubmit={handleCreate} className="bg-white rounded-2xl p-5 mb-6 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs font-medium block mb-1.5">Họ và tên</label>
                            <input type="text" required value={form.full_name}
                                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                                className="w-full px-3 py-2 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                        </div>
                        <div>
                            <label className="text-xs font-medium block mb-1.5">Email</label>
                            <input type="email" required value={form.email}
                                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                                className="w-full px-3 py-2 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                        </div>
                        <div>
                            <label className="text-xs font-medium block mb-1.5">Mật khẩu</label>
                            <input type="password" required minLength={6} value={form.password}
                                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                                className="w-full px-3 py-2 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                        </div>
                        <div>
                            <label className="text-xs font-medium block mb-1.5">Vai trò</label>
                            <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                                className="w-full px-3 py-2 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand">
                                <option value="customer">Khách hàng</option>
                                <option value="admin">Quản trị viên</option>
                            </select>
                        </div>
                    </div>
                    {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
                    <div className="flex gap-2">
                        <button type="submit" className="bg-ink text-white px-5 py-2 rounded-full text-sm font-medium hover:bg-brand-dark transition-colors">
                            Tạo tài khoản
                        </button>
                        <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 rounded-full text-sm font-medium text-ink/60 hover:bg-base-alt transition-colors">
                            Hủy
                        </button>
                    </div>
                </form>
            )}

            <div className="bg-white rounded-2xl overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-ink/50 border-b border-base-alt">
                            <th className="px-5 py-3 font-medium">Họ tên</th>
                            <th className="px-5 py-3 font-medium">Email</th>
                            <th className="px-5 py-3 font-medium">Vai trò</th>
                            <th className="px-5 py-3 font-medium">Trạng thái</th>
                            <th className="px-5 py-3 font-medium text-right">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={5} className="px-5 py-6 text-ink/40">Đang tải...</td></tr>
                        ) : users.length === 0 ? (
                            <tr><td colSpan={5} className="px-5 py-6 text-ink/40">Chưa có người dùng nào.</td></tr>
                        ) : (
                            users.map((u) => {
                                const isSelf = u.id === currentAdmin?.id
                                return (
                                    <tr key={u.id} className="border-b border-base-alt last:border-0">
                                        <td className="px-5 py-3 font-medium">
                                            {u.full_name} {isSelf && <span className="text-xs text-ink/40">(Bạn)</span>}
                                        </td>
                                        <td className="px-5 py-3 text-ink/60">{u.email}</td>
                                        <td className="px-5 py-3">
                                            <select
                                                value={u.role}
                                                disabled={busyId === u.id || isSelf}
                                                onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                                className="px-2 py-1 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-50"
                                            >
                                                <option value="customer">Khách hàng</option>
                                                <option value="admin">Quản trị viên</option>
                                            </select>
                                        </td>
                                        <td className="px-5 py-3">
                                            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                                                {u.is_active ? 'Hoạt động' : 'Đã khóa'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3">
                                            <div className="flex items-center justify-end gap-3">
                                                <button
                                                    onClick={() => handleToggleActive(u)}
                                                    disabled={busyId === u.id || isSelf}
                                                    aria-label={u.is_active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                                                    className="text-ink/50 hover:text-brand-dark disabled:opacity-30"
                                                >
                                                    {u.is_active ? <Lock size={16} /> : <Unlock size={16} />}
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(u)}
                                                    disabled={isSelf}
                                                    aria-label="Xóa"
                                                    className="text-ink/50 hover:text-red-500 disabled:opacity-30"
                                                >
                                                    <Trash2 size={16} />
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
        </div>
    )
}

export default AdminUsers