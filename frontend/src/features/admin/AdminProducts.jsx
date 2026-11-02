import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import { getProducts } from '../products/api'
import { deleteProduct } from './api'

function AdminProducts() {
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)

    const loadProducts = () => {
        setLoading(true)
        getProducts().then((res) => setProducts(res.data)).finally(() => setLoading(false))
    }

    useEffect(() => {
        loadProducts()
    }, [])

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Xóa sản phẩm "${name}"? Hành động này không thể hoàn tác.`)) return
        await deleteProduct(id)
        loadProducts()
    }

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="font-display text-2xl font-bold">Quản lý sản phẩm</h1>
                <Link
                    to="/admin/products/new"
                    className="inline-flex items-center gap-2 bg-ink text-white px-5 py-2.5 rounded-full text-sm font-medium hover:bg-brand-dark transition-colors"
                >
                    <Plus size={16} /> Thêm sản phẩm
                </Link>
            </div>

            <div className="bg-white rounded-2xl overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-ink/50 border-b border-base-alt">
                            <th className="px-5 py-3 font-medium">Ảnh</th>
                            <th className="px-5 py-3 font-medium">Tên sản phẩm</th>
                            <th className="px-5 py-3 font-medium">Giá</th>
                            <th className="px-5 py-3 font-medium">Tồn kho</th>
                            <th className="px-5 py-3 font-medium text-right">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={4} className="px-5 py-6 text-ink/40">Đang tải...</td></tr>
                        ) : products.length === 0 ? (
                            <tr><td colSpan={4} className="px-5 py-6 text-ink/40">Chưa có sản phẩm nào.</td></tr>
                        ) : (
                            products.map((p) => (
                                <tr key={p.id} className="border-b border-base-alt last:border-0">
                                    <td className="px-5 py-3">
                                        {p.images?.[0] ? (
                                            <img src={getImageUrl(p.images[0].image_url)} alt="" className="w-12 h-12 rounded-lg object-cover" />
                                        ) : (
                                            <div className="w-12 h-12 rounded-lg bg-base-alt" />
                                        )}
                                    </td>
                                    <td className="px-5 py-3 font-medium">{p.name}</td>
                                    <td className="px-5 py-3">{p.price.toLocaleString('vi-VN')}đ</td>
                                    <td className="px-5 py-3">
                                        <span className={p.stock === 0 ? 'text-red-500 font-medium' : ''}>
                                            {p.stock === 0 ? 'Hết hàng' : p.stock}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3">
                                        <div className="flex items-center justify-end gap-3">
                                            <Link to={`/admin/products/${p.id}/edit`} className="text-ink/50 hover:text-brand-dark" aria-label="Sửa">
                                                <Pencil size={16} />
                                            </Link>
                                            <button onClick={() => handleDelete(p.id, p.name)} className="text-ink/50 hover:text-red-500" aria-label="Xóa">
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

export default AdminProducts