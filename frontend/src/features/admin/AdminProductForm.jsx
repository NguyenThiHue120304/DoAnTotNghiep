import { 
    AlertCircle, 
    ArrowLeft, 
    CheckCircle2, 
    Image as ImageIcon, 
    Loader2, 
    Plus, 
    Sparkles, 
    Tag, 
    Trash2, 
    Upload, 
    UploadCloud, 
    X 
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getImageUrl } from '../../api/getImageUrl'
import { getCategories, getProductById } from '../products/api'
import { 
    createProduct, 
    createVariant, 
    deleteProductImage, 
    deleteVariant, 
    updateProduct, 
    uploadProductImages, 
    uploadVariantImage 
} from './api'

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
    const [successMessage, setSuccessMessage] = useState(null)

    const [savedVariants, setSavedVariants] = useState([])
    const [pendingVariants, setPendingVariants] = useState([])
    const [newColorName, setNewColorName] = useState('')
    const [newColorStock, setNewColorStock] = useState('')
    const [uploadingVariantId, setUploadingVariantId] = useState(null)
    const [isDragging, setIsDragging] = useState(false)

    useEffect(() => {
        getCategories().then((res) => setCategories(res.data || []))
    }, [])

    const loadProduct = () => {
        getProductById(id).then((res) => {
            const p = res.data
            setForm({
                name: p.name || '',
                description: p.description || '',
                price: p.price ?? '',
                stock: p.stock ?? '',
                category_id: p.category_id || '',
            })
            setSavedImages(p.images || [])
            setSavedVariants(p.variants || [])
        }).catch((err) => {
            console.error('Lỗi tải sản phẩm:', err)
            setError('Không thể tải thông tin sản phẩm.')
        }).finally(() => setLoading(false))
    }

    useEffect(() => {
        if (isEditing) loadProduct()
    }, [id])

    const handleChange = (field) => (e) => {
        setForm((prev) => ({ ...prev, [field]: e.target.value }))
    }

    const totalImageCount = savedImages.length + pendingFiles.length

    const handleFiles = (filesList) => {
        const files = Array.from(filesList)
        if (files.length === 0) return

        if (totalImageCount + files.length > MAX_IMAGES) {
            setError(`Sản phẩm chỉ được tối đa ${MAX_IMAGES} ảnh (hiện có ${totalImageCount}, bạn chọn thêm ${files.length}).`)
            return
        }

        setError(null)
        const newPending = files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }))
        setPendingFiles((prev) => [...prev, ...newPending])
    }

    const handleFileSelect = (e) => {
        handleFiles(e.target.files)
        e.target.value = ''
    }

    const handleDragOver = (e) => {
        e.preventDefault()
        setIsDragging(true)
    }

    const handleDragLeave = (e) => {
        e.preventDefault()
        setIsDragging(false)
    }

    const handleDrop = (e) => {
        e.preventDefault()
        setIsDragging(false)
        if (e.dataTransfer.files) {
            handleFiles(e.dataTransfer.files)
        }
    }

    const removePendingFile = (index) => {
        setPendingFiles((prev) => {
            URL.revokeObjectURL(prev[index].previewUrl)
            return prev.filter((_, i) => i !== index)
        })
    }

    const removeSavedImage = async (imageId) => {
        try {
            await deleteProductImage(id, imageId)
            setSavedImages((prev) => prev.filter((img) => img.id !== imageId))
        } catch (err) {
            setError('Không thể xóa ảnh này.')
        }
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
        try {
            await deleteVariant(id, variantId)
            setSavedVariants((prev) => prev.filter((v) => v.id !== variantId))
        } catch (err) {
            setError('Không thể xóa màu này.')
        }
    }

    const handleVariantImageSelect = async (variantId, e) => {
        const file = e.target.files[0]
        if (!file) return
        setUploadingVariantId(variantId)
        try {
            const res = await uploadVariantImage(id, variantId, file)
            setSavedVariants((prev) => prev.map((v) => (v.id === variantId ? res.data : v)))
        } catch (err) {
            setError('Không thể tải ảnh cho màu này.')
        } finally {
            setUploadingVariantId(null)
            e.target.value = ''
        }
    }

    // Tồn kho tính toán phân bổ
    const totalProductStock = parseInt(form.stock, 10) || 0
    const totalVariantStock = 
        savedVariants.reduce((sum, v) => sum + v.stock, 0) + 
        pendingVariants.reduce((sum, v) => sum + v.stock, 0)
    const hasVariants = savedVariants.length > 0 || pendingVariants.length > 0
    const allocationPercent = totalProductStock > 0 ? Math.min(100, Math.round((totalVariantStock / totalProductStock) * 100)) : 0

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError(null)

        if (hasVariants && totalVariantStock !== totalProductStock) {
            setError(`Lỗi phân bổ kho: Tổng số lượng các màu (${totalVariantStock}) phải bằng chính xác tổng tồn kho của sản phẩm (${totalProductStock}). Vui lòng điều chỉnh lại!`)
            return
        }

        setSubmitting(true)
        try {
            const payload = {
                name: form.name.trim(),
                description: form.description ? form.description.trim() : null,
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
        } catch (err) {
            const msg = err.response?.data?.detail || 'Có lỗi xảy ra, vui lòng kiểm tra lại thông tin.'
            setError(msg)
        } finally {
            setSubmitting(false)
            setUploading(false)
        }
    }

    // Primary image for Live Preview Card
    const previewMainImage = pendingFiles[0]?.previewUrl || (savedImages[0] ? getImageUrl(savedImages[0].image_url) : null)
    const selectedCategoryName = categories.find(c => String(c.id) === String(form.category_id))?.name || 'Chưa phân loại'

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-slate-400">
                <Loader2 size={32} className="animate-spin text-brand-dark mb-2" />
                <p className="text-sm font-medium">Đang tải dữ liệu sản phẩm...</p>
            </div>
        )
    }

    return (
        <div className="space-y-6 pb-16">
            {/* Page Header with Back Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
                <div className="flex items-center gap-3">
                    <Link
                        to="/admin/products"
                        className="p-2 rounded-xl text-slate-500 hover:text-ink hover:bg-white border border-transparent hover:border-slate-200 transition-all shadow-2xs"
                        title="Quay lại danh sách sản phẩm"
                    >
                        <ArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                            {isEditing ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                            {isEditing ? `Mã SKU #${id} • Cập nhật thông tin chi tiết và biến thể` : 'Tạo mới sản phẩm cho danh mục bán lẻ của LUMÉ.'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <Link
                        to="/admin/products"
                        className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                        Hủy bỏ
                    </Link>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={submitting || uploading}
                        className="inline-flex items-center gap-2 bg-ink text-brand font-bold px-6 py-2.5 rounded-xl text-sm hover:bg-slate-800 transition-all shadow-sm active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {(submitting || uploading) ? (
                            <>
                                <Loader2 size={16} className="animate-spin text-brand" />
                                <span>{uploading ? 'Đang tải ảnh...' : 'Đang lưu...'}</span>
                            </>
                        ) : (
                            <span>{isEditing ? 'Lưu thay đổi' : 'Đăng sản phẩm'}</span>
                        )}
                    </button>
                </div>
            </div>

            {/* Error / Alert banner */}
            {error && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-start gap-3">
                    <AlertCircle size={20} className="text-rose-600 shrink-0 mt-0.5" />
                    <div>
                        <p className="font-bold">Không thể lưu thông tin</p>
                        <p className="text-xs text-rose-700 mt-0.5">{error}</p>
                    </div>
                </div>
            )}

            {/* 2-Column Responsive Grid Layout (7 : 5) */}
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
                
                {/* ================= CỘT TRÁI (7/12: Thông tin chính) ================= */}
                <div className="lg:col-span-7 space-y-6">
                    
                    {/* Card 1: Thông tin chung */}
                    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
                        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                            <Tag size={18} className="text-brand-dark" />
                            <h2 className="font-bold text-base text-ink">Thông tin chung</h2>
                        </div>

                        {/* Tên sản phẩm */}
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                                Tên sản phẩm <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={handleChange('name')}
                                placeholder="Ví dụ: Áo khoác dạ nữ dáng dài Vintage..."
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20 transition-all"
                            />
                        </div>

                        {/* Danh mục */}
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                                Danh mục sản phẩm
                            </label>
                            <select
                                value={form.category_id}
                                onChange={handleChange('category_id')}
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-ink focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20 transition-all cursor-pointer"
                            >
                                <option value="">-- Không thuộc danh mục --</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Mô tả chi tiết */}
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                                Mô tả sản phẩm
                            </label>
                            <textarea
                                rows={4}
                                value={form.description}
                                onChange={handleChange('description')}
                                placeholder="Mô tả chất liệu, kiểu dáng, điểm nhấn thiết kế, hướng dẫn bảo quản..."
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20 transition-all leading-relaxed"
                            />
                        </div>
                    </div>

                    {/* Card 2: Giá & Kho hàng */}
                    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
                        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                            <Sparkles size={18} className="text-brand-dark" />
                            <h2 className="font-bold text-base text-ink">Giá bán & Tồn kho</h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Giá bán */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                                    Giá niêm yết (VNĐ) <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        step="1000"
                                        value={form.price}
                                        onChange={handleChange('price')}
                                        placeholder="350000"
                                        className="w-full px-4 py-2.5 pr-8 rounded-xl border border-slate-300 text-sm font-semibold text-ink focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20 transition-all"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">đ</span>
                                </div>
                            </div>

                            {/* Tổng tồn kho */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                                    Tổng số lượng tồn kho <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="number"
                                    required
                                    min="0"
                                    value={form.stock}
                                    onChange={handleChange('stock')}
                                    placeholder="50"
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-ink focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20 transition-all"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Card 3: Phân loại Màu sắc & Tồn kho theo màu */}
                    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h2 className="font-bold text-base text-ink flex items-center gap-2">
                                <span>Biến thể Màu sắc & Kho riêng</span>
                            </h2>
                            <span className="text-xs text-slate-400">
                                {savedVariants.length + pendingVariants.length} màu đã thêm
                            </span>
                        </div>

                        {/* Thanh Tiến trình Phân bổ Tồn kho */}
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-700">Tình trạng phân bổ tồn kho:</span>
                                <span className={`font-bold ${
                                    totalProductStock > 0 && totalVariantStock === totalProductStock
                                        ? 'text-emerald-600'
                                        : totalVariantStock > totalProductStock
                                            ? 'text-rose-600'
                                            : 'text-amber-600'
                                }`}>
                                    {totalVariantStock} / {totalProductStock} cái ({allocationPercent}%)
                                </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                                <div 
                                    className={`h-full transition-all duration-300 ${
                                        totalVariantStock === totalProductStock
                                            ? 'bg-emerald-500'
                                            : totalVariantStock > totalProductStock
                                                ? 'bg-rose-500'
                                                : 'bg-amber-500'
                                    }`}
                                    style={{ width: `${allocationPercent}%` }}
                                />
                            </div>
                            {hasVariants && totalVariantStock !== totalProductStock && (
                                <p className="text-[11px] text-amber-700">
                                    {totalVariantStock < totalProductStock 
                                        ? `⚠️ Còn ${totalProductStock - totalVariantStock} cái chưa được phân bổ vào các màu.` 
                                        : `❌ Vượt quá ${totalVariantStock - totalProductStock} cái so với tổng kho.`}
                                </p>
                            )}
                        </div>

                        {/* Form thêm màu mới */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 pt-1">
                            <div className="flex-1">
                                <label className="block text-xs font-semibold text-slate-600 mb-1">
                                    Tên màu sắc
                                </label>
                                <input
                                    type="text"
                                    value={newColorName}
                                    onChange={(e) => setNewColorName(e.target.value)}
                                    placeholder="Đen, Trắng, Be, Xanh mint..."
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-brand-dark"
                                />
                            </div>
                            <div className="w-full sm:w-32">
                                <label className="block text-xs font-semibold text-slate-600 mb-1">
                                    Số lượng
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={newColorStock}
                                    onChange={(e) => setNewColorStock(e.target.value)}
                                    placeholder="10"
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-brand-dark"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleAddColor}
                                className="px-4 py-2 rounded-xl bg-slate-900 text-brand hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs shrink-0 cursor-pointer"
                            >
                                <Plus size={16} />
                                <span>Thêm màu</span>
                            </button>
                        </div>

                        {/* Danh sách biến thể màu đã lưu / đang chờ */}
                        <div className="space-y-2 pt-2">
                            {/* Saved Variants (Đang sửa) */}
                            {savedVariants.map((v) => (
                                <div key={v.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="flex items-center gap-3">
                                        {v.image_url ? (
                                            <img src={getImageUrl(v.image_url)} alt={v.color_name} className="w-10 h-10 rounded-lg object-cover border" />
                                        ) : (
                                            <label className="w-10 h-10 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center cursor-pointer hover:border-brand-dark text-slate-400 hover:text-brand-dark transition-colors">
                                                <input 
                                                    type="file" 
                                                    accept="image/*" 
                                                    className="hidden" 
                                                    onChange={(e) => handleVariantImageSelect(v.id, e)} 
                                                    disabled={uploadingVariantId === v.id}
                                                />
                                                {uploadingVariantId === v.id ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                                            </label>
                                        )}
                                        <div>
                                            <p className="text-sm font-bold text-ink">{v.color_name}</p>
                                            <p className="text-xs text-slate-500">Kho riêng: <span className="font-semibold">{v.stock}</span> cái</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteVariant(v.id)}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                        title="Xóa biến thể màu"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))}

                            {/* Pending Variants (Khi tạo mới) */}
                            {pendingVariants.map((v, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                                            {v.color_name.slice(0, 2).toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-ink">{v.color_name}</p>
                                            <p className="text-xs text-slate-500">Kho riêng: <span className="font-semibold">{v.stock}</span> cái</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removePendingVariant(idx)}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))}

                            {savedVariants.length === 0 && pendingVariants.length === 0 && (
                                <p className="text-xs text-slate-400 italic py-2 text-center">
                                    Sản phẩm chưa có biến thể màu sắc riêng.
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* ================= CỘT PHẢI (5/12: Media & Live Preview) ================= */}
                <div className="lg:col-span-5 space-y-6">
                    
                    {/* Card 4: Quản lý Hình ảnh (Drag & Drop Dropzone) */}
                    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h2 className="font-bold text-base text-ink flex items-center gap-2">
                                <ImageIcon size={18} className="text-brand-dark" />
                                <span>Hình ảnh sản phẩm</span>
                            </h2>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                totalImageCount >= MAX_IMAGES 
                                    ? 'bg-rose-100 text-rose-700' 
                                    : 'bg-slate-100 text-slate-600'
                            }`}>
                                {totalImageCount}/{MAX_IMAGES} ảnh
                            </span>
                        </div>

                        {/* Hidden Input */}
                        <input
                            type="file"
                            multiple
                            accept="image/*"
                            ref={fileInputRef}
                            onChange={handleFileSelect}
                            className="hidden"
                        />

                        {/* Drag & Drop Zone */}
                        <div
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2 ${
                                isDragging 
                                    ? 'border-brand bg-brand/5 scale-[1.01]' 
                                    : 'border-slate-300 hover:border-brand-dark bg-slate-50/50 hover:bg-slate-50'
                            }`}
                        >
                            <div className="w-12 h-12 rounded-2xl bg-white shadow-2xs text-slate-500 flex items-center justify-center border border-slate-100">
                                <UploadCloud size={24} className="text-brand-dark" />
                            </div>
                            <div>
                                <p className="text-xs sm:text-sm font-semibold text-slate-700">
                                    Kéo thả ảnh vào đây hoặc <span className="text-brand-dark underline font-bold">chọn tệp</span>
                                </p>
                                <p className="text-[11px] text-slate-400 mt-1">
                                    Hỗ trợ JPG, PNG, WEBP. Tối đa 10 ảnh / sản phẩm.
                                </p>
                            </div>
                        </div>

                        {/* Images Preview Grid */}
                        {totalImageCount > 0 && (
                            <div className="grid grid-cols-3 gap-3 pt-2">
                                {/* Saved Images */}
                                {savedImages.map((img, i) => (
                                    <div key={img.id} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-2xs">
                                        <img src={getImageUrl(img.image_url)} alt="" className="w-full h-full object-cover" />
                                        {i === 0 && (
                                            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-ink text-brand shadow">
                                                Ảnh bìa
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => removeSavedImage(img.id)}
                                            className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-opacity shadow cursor-pointer"
                                            title="Xóa ảnh"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))}

                                {/* Pending Images */}
                                {pendingFiles.map((p, i) => (
                                    <div key={i} className="relative group aspect-square rounded-xl overflow-hidden border border-brand/50 bg-slate-100 shadow-2xs">
                                        <img src={p.previewUrl} alt="" className="w-full h-full object-cover" />
                                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500 text-white shadow">
                                            Mới
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => removePendingFile(i)}
                                            className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-opacity shadow cursor-pointer"
                                            title="Bỏ ảnh"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Card 5: Xem trước Thẻ sản phẩm Thực tế (Live Product Preview Card) */}
                    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-3">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h2 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                                <Sparkles size={16} className="text-amber-500" />
                                <span>Xem trước hiển thị (Live Preview)</span>
                            </h2>
                            <span className="text-[10px] uppercase font-bold text-slate-400">Giao diện khách</span>
                        </div>

                        {/* Customer-Facing Card Preview */}
                        <div className="w-full max-w-[280px] mx-auto bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                            {/* Card Image */}
                            <div className="aspect-[4/5] bg-slate-100 relative overflow-hidden flex items-center justify-center">
                                {previewMainImage ? (
                                    <img 
                                        src={previewMainImage} 
                                        alt="Preview" 
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="text-slate-400 flex flex-col items-center">
                                        <ImageIcon size={32} />
                                        <span className="text-xs mt-1">Chưa có ảnh</span>
                                    </div>
                                )}
                                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/90 text-slate-800 backdrop-blur-xs shadow-2xs">
                                    {selectedCategoryName}
                                </span>
                            </div>

                            {/* Card Body */}
                            <div className="p-3.5 space-y-1">
                                <h3 className="font-semibold text-sm text-slate-900 line-clamp-1">
                                    {form.name || 'Tên sản phẩm mẫu...'}
                                </h3>
                                <div className="flex items-baseline justify-between pt-1">
                                    <p className="text-base font-bold text-brand-dark">
                                        {form.price ? `${Number(form.price).toLocaleString('vi-VN')}đ` : '0đ'}
                                    </p>
                                    <span className="text-[11px] text-slate-400">
                                        Còn: {form.stock || 0}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    )
}

export default AdminProductForm
