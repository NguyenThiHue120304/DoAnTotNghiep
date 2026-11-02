import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getCategories } from '../products/api'
import { createCategory, deleteCategory, updateCategory } from './api'

function AdminCategories() {
    const [categories, setCategories] = useState([])
    const [loading, setLoading] = useState(true)
    const [editingId, setEditingId] = useState(null)
    const [form, setForm] = useState({ name: '', description: '' })
    const [showForm, setShowForm] = useState(false)

    const loadCategories = () => {
        setLoading(true)
        getCategories().then((res) => setCategories(res.data)).finally(() => setLoading(false))
    }

    useEffect(() => {
        loadCategories()
    }, [])

    const startCreate = () => {
        setEditingId(null)
        setForm({ name: '', description: '' })
        setShowForm(true)
    }

    const startEdit = (cat) => {
        setEditingId(cat.id)
        setForm({ name: cat.name, description: cat.description || '' })
        setShowForm(true)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        const payload = { name: form.name, description: form.description || null, parent_id: null }
        if (editingId) {
            await updateCategory(editingId, payload)
        } else {
            await createCategory(payload)
        }
        setShowForm(false)
        loadCategories()
    }

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Xóa danh mục "${name}"?`)) return
        await deleteCategory(id)
        loadCategories()
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="font-display text-2xl font-bold">Quản lý danh mục</h1>
                <button onClick={startCreate}
                    className="inline-flex items-center gap-2 bg-ink text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-brand-dark transition-colors">
                    <Plus size={16} /> Thêm danh mục
                </button>
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-5 mb-6 flex items-end gap-3">
                    <div className="flex-1">
                        <label className="text-xs font-medium block mb-1.5">Tên danh mục</label>
                        <input type="text" required value={form.name}
                            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                            className="w-full px-3 py-2 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                    </div>
                    <div className="flex-1">
                        <label className="text-xs font-medium block mb-1.5">Mô tả</label>
                        <input type="text" value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            className="w-full px-3 py-2 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                    </div>
                    <button type="submit" className="bg-ink text-white px-5 py-2 rounded-full text-sm font-medium hover:bg-brand-dark transition-colors">
                        {editingId ? 'Lưu' : 'Tạo'}
                    </button>
                    <button type="button" onClick={() => setShowForm(false)} aria-label="Đóng" className="text-ink/40 hover:text-ink p-2">
                        <X size={18} />
                    </button>
                </form>
            )}

            <div className="bg-white rounded-2xl overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-ink/50 border-b border-base-alt">
                            <th className="px-5 py-3 font-medium">Tên danh mục</th>
                            <th className="px-5 py-3 font-medium">Mô tả</th>
                            <th className="px-5 py-3 font-medium text-right">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={3} className="px-5 py-6 text-ink/40">Đang tải...</td></tr>
                        ) : categories.length === 0 ? (
                            <tr><td colSpan={3} className="px-5 py-6 text-ink/40">Chưa có danh mục nào.</td></tr>
                        ) : (
                            categories.map((c) => (
                                <tr key={c.id} className="border-b border-base-alt last:border-0">
                                    <td className="px-5 py-3 font-medium">{c.name}</td>
                                    <td className="px-5 py-3 text-ink/60">{c.description || '—'}</td>
                                    <td className="px-5 py-3">
                                        <div className="flex items-center justify-end gap-3">
                                            <button onClick={() => startEdit(c)} className="text-ink/50 hover:text-brand-dark" aria-label="Sửa">
                                                <Pencil size={16} />
                                            </button>
                                            <button onClick={() => handleDelete(c.id, c.name)} className="text-ink/50 hover:text-red-500" aria-label="Xóa">
                                                <Trash2 size={16} />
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
    )
}

export default AdminCategories