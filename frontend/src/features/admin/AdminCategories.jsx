import { 
    Folder, 
    FolderPlus, 
    Layers, 
    Pencil, 
    Plus, 
    Search, 
    Tag, 
    Trash2, 
    X 
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { getCategories } from '../products/api'
import { createCategory, deleteCategory, updateCategory } from './api'

function AdminCategories() {
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState('')

    // Modal state
    const [showModal, setShowModal] = useState(false)
    const [editingId, setEditingId] = useState(null)
    const [form, setForm] = useState({ name: '', description: '' })
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState(null)

    const loadCategories = () => {
        setLoading(true)
        getCategories()
            .then((res) => setCategories(res.data || []))
            .catch(() => alert('Không thể tải danh sách danh mục.'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadCategories()
    }, [])

    const startCreate = () => {
        setEditingId(null)
        setForm({ name: '', description: '' })
        setError(null)
        setShowModal(true)
    }

    const startEdit = (cat) => {
        setEditingId(cat.id)
        setForm({ name: cat.name, description: cat.description || '' })
        setError(null)
        setShowModal(true)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError(null)
        if (!form.name.trim()) return

        setSubmitting(true)
        try {
            const payload = { 
                name: form.name.trim(), 
                description: form.description ? form.description.trim() : null, 
                parent_id: null 
            }
            if (editingId) {
                await updateCategory(editingId, payload)
            } else {
                await createCategory(payload)
            }
            setShowModal(false)
            loadCategories()
        } catch (err) {
            setError(err.response?.data?.detail || 'Không thể lưu danh mục. Vui lòng thử lại.')
        } finally {
            setSubmitting(false)
        }
    }

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Xóa danh mục "${name}"? Sản phẩm thuộc danh mục này sẽ chuyển về "Chưa phân loại".`)) return
        try {
            await deleteCategory(id)
            loadCategories()
        } catch (err) {
            alert('Không thể xóa danh mục này.')
        }
    }

    // Filter categories
    const filteredCategories = useMemo(() => {
        if (!searchTerm.trim()) return categories
        const term = searchTerm.toLowerCase()
        return categories.filter(c => 
            c.name.toLowerCase().includes(term) || 
            c.description?.toLowerCase().includes(term)
        )
    }, [categories, searchTerm])

    return (
        <div className="space-y-6 pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                        Quản lý danh mục
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Tổ chức và phân loại các nhóm sản phẩm thời trang LUMÉ
                    </p>
                </div>
                <button
                    onClick={startCreate}
                    className="inline-flex items-center justify-center gap-2 bg-ink text-brand font-bold px-5 py-2.5 rounded-xl text-sm hover:bg-slate-800 transition-all shadow-sm active:scale-95 cursor-pointer shrink-0"
                >
                    <Plus size={18} className="text-brand" />
                    <span>Thêm danh mục</span>
                </button>
            </div>

            {/* Quick Metrics & Search Toolbar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <Layers size={22} />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tổng danh mục</p>
                        <p className="text-2xl font-bold text-ink mt-0.5">{categories.length}</p>
                    </div>
                </div>

                <div className="sm:col-span-2 bg-white rounded-2xl p-3 border border-slate-100 shadow-xs flex items-center">
                    <div className="relative flex-1">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Tìm kiếm danh mục theo tên hoặc mô tả..."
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
                </div>
            </div>

            {/* Categories Table */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead>
                            <tr className="bg-slate-50/80 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                                <th className="px-5 py-3.5 w-16">Icon</th>
                                <th className="px-5 py-3.5">Tên danh mục</th>
                                <th className="px-5 py-3.5">Mô tả</th>
                                <th className="px-5 py-3.5 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={4} className="px-5 py-12 text-center text-slate-400">
                                        <div className="inline-block w-6 h-6 border-2 border-slate-300 border-t-brand-dark rounded-full animate-spin mb-2" />
                                        <p className="text-xs">Đang tải danh mục...</p>
                                    </td>
                                </tr>
                            ) : filteredCategories.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-5 py-12 text-center">
                                        <div className="max-w-xs mx-auto flex flex-col items-center">
                                            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                                                <Tag size={24} />
                                            </div>
                                            <p className="font-semibold text-sm text-slate-700">Chưa có danh mục nào</p>
                                            <p className="text-xs text-slate-400 mt-1">
                                                {searchTerm ? 'Không tìm thấy kết quả phù hợp.' : 'Bấm nút "Thêm danh mục" để tạo danh mục mới.'}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredCategories.map((c) => (
                                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors group">
                                        <td className="px-5 py-3.5">
                                            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs group-hover:bg-cyan-50 group-hover:text-cyan-700 transition-colors">
                                                <Folder size={18} />
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 font-bold text-slate-900 group-hover:text-brand-dark transition-colors">
                                            {c.name}
                                        </td>
                                        <td className="px-5 py-3.5 text-slate-500 text-xs">
                                            {c.description || '—'}
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="flex items-center justify-end gap-1.5">
                                                <button
                                                    onClick={() => startEdit(c)}
                                                    className="p-2 rounded-xl text-slate-500 hover:text-cyan-700 hover:bg-cyan-50 border border-transparent hover:border-cyan-200 transition-all cursor-pointer"
                                                    title="Sửa danh mục"
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(c.id, c.name)}
                                                    className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all cursor-pointer"
                                                    title="Xóa danh mục"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Tạo / Sửa Danh mục */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs">
                    <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-md p-6 animate-scale-in">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center">
                                    <FolderPlus size={18} />
                                </div>
                                <h3 className="text-base font-bold text-ink">
                                    {editingId ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
                                </h3>
                            </div>
                            <button
                                onClick={() => setShowModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {error && (
                            <p className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                                {error}
                            </p>
                        )}

                        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                                    Tên danh mục <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.name}
                                    onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                                    placeholder="Áo nam, Váy dạ hội, Đồ ngủ..."
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                                    Mô tả ngắn
                                </label>
                                <textarea
                                    rows={3}
                                    value={form.description}
                                    onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))}
                                    placeholder="Mô tả nhóm danh mục này..."
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2 rounded-xl bg-ink text-brand hover:bg-slate-800 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-xs"
                                >
                                    {submitting ? 'Đang lưu...' : (editingId ? 'Lưu thay đổi' : 'Tạo danh mục')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default AdminCategories
