import { Upload, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import { getCategories, getProductById } from '../products/api'
import { createProduct, createVariant, deleteProductImage, deleteVariant, updateProduct, uploadProductImages, uploadVariantImage } from './api'

const MAX_IMAGES = 10

function AdminProductForm() {
    const { id } = useParams()
    const isEditing = Boolean(id)
    const navigate = useNavigate()
    const fileInputRef = useRef(null)

    const [categories, setCategories] = useState([])
    const [form, setForm] = useState({ name: '', description: '', price: '', stock: '', category_id: '' })

    const [savedImages, setSavedImages] = useState([])
    const [pendingFiles, setPendingFiles] = useState([])

    const [loading, setLoading] = useState(isEditing)
    const [submitting, setSubmitting] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState(null)

    const [savedVariants, setSavedVariants] = useState([])
    const [pendingVariants, setPendingVariants] = useState([])
    const [newColorName, setNewColorName] = useState('')
    const [newColorStock, setNewColorStock] = useState('')
    const [uploadingVariantId, setUploadingVariantId] = useState(null)
    useEffect(() => {
        getCategories().then((res) => setCategories(res.data))
    }, [])

    const loadProduct = () => {
        getProductById(id).then((res) => {
            const p = res.data
            setForm({
                name: p.name,
                description: p.description || '',
                price: p.price,
                stock: p.stock,
                category_id: p.category_id || '',
            })
            setSavedImages(p.images || [])
            setSavedVariants(p.variants || [])
        }).finally(() => setLoading(false))
    }

    useEffect(() => {
        if (isEditing) loadProduct()
    }, [id])

    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }))
    }

    const totalImageCount = savedImages.length + pendingFiles.length

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files)
        if (files.length === 0) return

        if (totalImageCount + files.length > MAX_IMAGES) {
            setError(`Sản phẩm chỉ được tối đa ${MAX_IMAGES} ảnh (hiện có ${totalImageCount}, bạn chọn thêm ${files.length}).`)
            e.target.value = ''
            return
        }

        setError(null)
        const newPending = files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }))
        setPendingFiles((prev) => [...prev, ...newPending])
        e.target.value = ''
    }

    const removePendingFile = (index) => {
        setPendingFiles((prev) => {
            URL.revokeObjectURL(prev[index].previewUrl)
            return prev.filter((_, i) => i !== index)
        })
    }

    const removeSavedImage = async (imageId) => {
        await deleteProductImage(id, imageId)
        setSavedImages((prev) => prev.filter((img) => img.id !== imageId))
    }
    const handleAddColor = async () => {
        if (!newColorName.trim()) return
        const stock = parseInt(newColorStock, 10) || 0
        setError(null)

        try {
            if (isEditing) {
                const res = await createVariant(id, { color_name: newColorName.trim(), stock })
                setSavedVariants((prev) => [...prev, res.data])
            } else {
                const allocated = pendingVariants.reduce((sum, v) => sum + v.stock, 0)
                const totalStock = parseInt(form.stock, 10) || 0
                if (allocated + stock > totalStock) {
                    setError(`Tổng tồn kho các màu (${allocated + stock}) vượt quá tồn kho sản phẩm (${totalStock}). Chỉ còn có thể phân bổ tối đa ${totalStock - allocated}.`)
                    return
                }
                setPendingVariants((prev) => [...prev, { color_name: newColorName.trim(), stock }])
            }
            setNewColorName('')
            setNewColorStock('')
        } catch (err) {
            setError(err.response?.data?.detail || 'Không thể thêm màu, vui lòng thử lại.')
        }
    }

    const removePendingVariant = (index) => {
        setPendingVariants((prev) => prev.filter((_, i) => i !== index))
    }

    const handleDeleteVariant = async (variantId) => {
        await deleteVariant(id, variantId)
        setSavedVariants((prev) => prev.filter((v) => v.id !== variantId))
    }

    const handleVariantImageSelect = async (variantId, e) => {
        const file = e.target.files[0]
        if (!file) return
        setUploadingVariantId(variantId)
        try {
            const res = await uploadVariantImage(id, variantId, file)
            setSavedVariants((prev) => prev.map((v) => (v.id === variantId ? res.data : v)))
        } finally {
            setUploadingVariantId(null)
            e.target.value = ''
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError(null)
        const totalProductStock = parseInt(form.stock, 10) || 0;
        const totalVariantStock = 
            savedVariants.reduce((sum, v) => sum + v.stock, 0) + 
            pendingVariants.reduce((sum, v) => sum + v.stock, 0);
        
        const hasVariants = savedVariants.length > 0 || pendingVariants.length > 0;

        if (hasVariants && totalVariantStock !== totalProductStock) {
            setError(`Lỗi: Tổng số lượng các màu (${totalVariantStock}) phải bằng chính xác tổng tồn kho của sản phẩm (${totalProductStock}). Vui lòng phân bổ lại!`);
            return;
        }
        setSubmitting(true)
        try {
            const payload = {
                name: form.name,
                description: form.description || null,
                price: parseFloat(form.price),
                stock: parseInt(form.stock, 10),
                category_id: form.category_id ? parseInt(form.category_id, 10) : null,
            }

            let productId = id
            if (isEditing) {
                await updateProduct(id, payload)
            } else {
                const res = await createProduct(payload)
                productId = res.data.id

                if (pendingVariants.length > 0) {
                    for (const v of pendingVariants) {
                        await createVariant(productId, v)
                    }
                }
            }

            if (pendingFiles.length > 0) {
                setUploading(true)
                await uploadProductImages(productId, pendingFiles.map((p) => p.file))
                pendingFiles.forEach((p) => URL.revokeObjectURL(p.previewUrl))
            }

            navigate('/admin/products')
        } catch {
            setError('Có lỗi xảy ra, vui lòng kiểm tra lại thông tin.')
        } finally {
            setSubmitting(false)
            setUploading(false)
        }
    }

    if (loading) return <p className="text-ink/50">Đang tải...</p>

    return (
        <div className="max-w-xl">
            <h1 className="font-display text-2xl font-bold mb-6">
                {isEditing ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}
            </h1>

            <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 space-y-4">
                <div>
                    <label className="text-sm font-medium block mb-1.5">Tên sản phẩm</label>
                    <input type="text" required value={form.name} onChange={handleChange('name')}
                        className="w-full px-4 py-2.5 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand" />
                </div>

                <div>
                    <label className="text-sm font-medium block mb-1.5">Mô tả</label>
                    <textarea rows={3} value={form.description} onChange={handleChange('description')}
                        className="w-full px-4 py-2.5 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm font-medium block mb-1.5">Giá (đ)</label>
                        <input type="number" required min="0" value={form.price} onChange={handleChange('price')}
                            className="w-full px-4 py-2.5 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand" />
                    </div>
                    <div>
                        <label className="text-sm font-medium block mb-1.5">Tồn kho</label>
                        <input type="number" required min="0" value={form.stock} onChange={handleChange('stock')}
                            className="w-full px-4 py-2.5 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand" />
                    </div>
                </div>

                <div>
                    <label className="text-sm font-medium block mb-1.5">Danh mục</label>
                    <select value={form.category_id} onChange={handleChange('category_id')}
                        className="w-full px-4 py-2.5 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand">
                        <option value="">-- Không thuộc danh mục --</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                </div>

                <div className="pt-2 border-t border-base-alt">
                    <div className="flex items-center justify-between mb-3 mt-4">
                        <label className="text-sm font-medium">
                            Hình ảnh sản phẩm ({totalImageCount}/{MAX_IMAGES})
                        </label>
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={totalImageCount >= MAX_IMAGES}
                            className="inline-flex items-center gap-2 bg-base-alt px-4 py-2 rounded-full text-sm font-medium hover:bg-brand transition-colors disabled:opacity-40"
                        >
                            <Upload size={14} /> Chọn ảnh
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            hidden
                            onChange={handleFileSelect}
                        />
                    </div>

                    <div className="pt-2 border-t border-base-alt">
                        <div className="flex items-center justify-between mb-3 mt-4">
                            <label className="text-sm font-medium">Màu sắc sản phẩm</label>
                            <span className="text-xs text-ink/50">
                                Đã phân bổ: {
                                    savedVariants.reduce((s, v) => s + v.stock, 0) + pendingVariants.reduce((s, v) => s + v.stock, 0)
                                } / {form.stock || 0}
                            </span>
                        </div>

                        <div className="flex items-end gap-2 mb-4">
                            <div className="flex-1">
                                <label className="text-xs text-ink/50 block mb-1">Tên màu</label>
                                <input type="text" value={newColorName} onChange={(e) => setNewColorName(e.target.value)}
                                    placeholder="VD: Đỏ, Đen, Hồng..."
                                    className="w-full px-3 py-2 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                            </div>
                            <div className="w-28">
                                <label className="text-xs text-ink/50 block mb-1">Tồn kho</label>
                                <input type="number" min="0" value={newColorStock} onChange={(e) => setNewColorStock(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border border-base-alt text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
                            </div>
                            <button type="button" onClick={handleAddColor}
                                className="bg-base-alt px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand transition-colors">
                                Thêm màu
                            </button>
                        </div>

                        {(savedVariants.length > 0 || pendingVariants.length > 0) && (
                            <div className="space-y-2">
                                {savedVariants.map((v) => (
                                    <div key={`saved-${v.id}`} className="flex items-center gap-3 bg-base-alt/60 rounded-xl p-2.5">
                                        <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-white flex-shrink-0 border border-base-alt">
                                            {v.image_url ? (
                                                <img src={getImageUrl(v.image_url)} alt={v.color_name} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-ink/30 text-[9px] text-center">Chưa có ảnh</div>
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-medium">{v.color_name}</p>
                                            <p className="text-xs text-ink/50">Tồn kho: {v.stock}</p>
                                        </div>
                                        <label className="text-xs font-medium text-brand-dark hover:underline cursor-pointer">
                                            {uploadingVariantId === v.id ? 'Đang tải...' : v.image_url ? 'Đổi ảnh' : 'Thêm ảnh'}
                                            <input type="file" accept="image/*" hidden onChange={(e) => handleVariantImageSelect(v.id, e)} />
                                        </label>
                                        <button type="button" onClick={() => handleDeleteVariant(v.id)} aria-label="Xóa màu" className="text-ink/40 hover:text-red-500">
                                            <X size={16} />
                                        </button>
                                    </div>
                                ))}

                                {pendingVariants.map((v, index) => (
                                    <div key={`pending-${index}`} className="flex items-center gap-3 bg-brand/10 border border-dashed border-brand rounded-xl p-2.5">
                                        <div className="w-12 h-12 rounded-lg bg-white border border-base-alt flex items-center justify-center text-ink/30 text-[9px] text-center">
                                            Chưa lưu
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-medium">{v.color_name}</p>
                                            <p className="text-xs text-ink/50">Tồn kho: {v.stock}</p>
                                        </div>
                                        <button type="button" onClick={() => removePendingVariant(index)} aria-label="Bỏ màu này" className="text-ink/40 hover:text-red-500">
                                            <X size={16} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {!isEditing && pendingVariants.length > 0 && (
                            <p className="text-xs text-ink/40 mt-2">
                                Lưu ý: ảnh riêng cho từng màu chỉ thêm được sau khi tạo sản phẩm xong (vào lại trang Sửa).
                            </p>
                        )}
                    </div>

                    {totalImageCount === 0 ? (
                        <p className="text-sm text-ink/40">Chưa có ảnh nào. Bấm "Chọn ảnh" để tải lên (tối đa {MAX_IMAGES} ảnh).</p>
                    ) : (
                        <div className="grid grid-cols-4 gap-3">
                            {savedImages.map((img) => (
                                <div key={`saved-${img.id}`} className="relative aspect-square rounded-xl overflow-hidden border border-base-alt">
                                    <img src={getImageUrl(img.image_url)} alt="" className="w-full h-full object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => removeSavedImage(img.id)}
                                        aria-label="Xóa ảnh này"
                                        className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors shadow"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            ))}

                            {pendingFiles.map((p, index) => (
                                <div key={`pending-${index}`} className="relative aspect-square rounded-xl overflow-hidden border-2 border-dashed border-brand">
                                    <img src={p.previewUrl} alt="" className="w-full h-full object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => removePendingFile(index)}
                                        aria-label="Bỏ ảnh này"
                                        className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors shadow"
                                    >
                                        <X size={14} />
                                    </button>
                                    <span className="absolute bottom-1 right-1 bg-ink/70 text-white text-[10px] px-1.5 py-0.5 rounded">
                                        Chưa lưu
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {error && <p className="text-sm text-red-500 font-medium">{error}</p>}

                <div className="flex gap-3 pt-2">
                    <button type="submit" disabled={submitting}
                        className="bg-ink text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-brand-dark transition-colors disabled:opacity-50">
                        {uploading ? 'Đang tải ảnh lên...' : submitting ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
                    </button>
                    <button type="button" onClick={() => navigate('/admin/products')}
                        className="px-6 py-2.5 rounded-full text-sm font-medium text-ink/60 hover:bg-base-alt transition-colors">
                        Hủy
                    </button>
                </div>
            </form>
        </div>
    )
}

export default AdminProductForm