import {
    AlertCircle,
    Camera,
    CheckCircle2,
    ChevronDown,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    X
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import vietnamLocations from '../../data/vietnamLocations'
import { useAuth } from './AuthContext'
import { changePassword, updateProfile, uploadAvatar } from './api'

const BACKEND_BASE = 'http://localhost:8000'

export default function Profile() {
    const navigate = useNavigate()
    const { user, setUser, refreshUser } = useAuth()
    const [fullName, setFullName] = useState('')
    const [phone, setPhone] = useState('')
    const [province, setProvince] = useState('')
    const [ward, setWard] = useState('')
    const [streetAddress, setStreetAddress] = useState('')
    const [avatarPreview, setAvatarPreview] = useState(null)
    const [selectedAvatarFile, setSelectedAvatarFile] = useState(null)
    const fileInputRef = useRef(null)
    const [errors, setErrors] = useState({})
    const [touched, setTouched] = useState({})
    const [isSaving, setIsSaving] = useState(false)
    const [toast, setToast] = useState(null) // { type: 'success' | 'error', message: string }
    const [showPasswordModal, setShowPasswordModal] = useState(false)
    const [oldPassword, setOldPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showOldPass, setShowOldPass] = useState(false)
    const [showNewPass, setShowNewPass] = useState(false)
    const [passwordError, setPasswordError] = useState('')
    const [isChangingPass, setIsChangingPass] = useState(false)
    const getProvinceGroup = (name) => {
    if (name.startsWith('Thành phố')) return 1
    if (name.startsWith('Tỉnh')) return 2
    return 3
}

const getWardGroup = (name) => {
    if (name.startsWith('Phường')) return 1
    if (name.startsWith('Xã')) return 2
    if (name.startsWith('Đặc khu')) return 3
    return 4
}

const provinceList = Object.keys(vietnamLocations).sort((a, b) => {
    const groupDiff = getProvinceGroup(a) - getProvinceGroup(b)
    if (groupDiff !== 0) return groupDiff
    return a.localeCompare(b, 'vi', { sensitivity: 'base' })
})

const wardList = province
    ? [...(vietnamLocations[province] || [])].sort((a, b) => {
            const groupDiff = getWardGroup(a) - getWardGroup(b)
            if (groupDiff !== 0) return groupDiff
            return a.localeCompare(b, 'vi', { sensitivity: 'base' })
        })
    : []

    useEffect(() => {
        if (!user) return

        setFullName(user.full_name || '')
        setPhone(user.phone || '')

        if (user.address) {
            parseAndSetAddress(user.address)
        }

        if (user.avatar) {
            const avatarUrl = user.avatar.startsWith('http') 
                ? user.avatar 
                : `${BACKEND_BASE}${user.avatar}`
            setAvatarPreview(avatarUrl)
        }
    }, [user])

    const parseAndSetAddress = (fullAddress) => {
        if (!fullAddress) return

        const parts = fullAddress.split(',').map(p => p.trim())
        if (parts.length >= 3) {
            const potentialProvince = parts[parts.length - 1]
            const potentialWard = parts[parts.length - 2]
            
            const matchedProvince = provinceList.find(p => p.toLowerCase() === potentialProvince.toLowerCase())
            if (matchedProvince) {
                setProvince(matchedProvince)
                const matchedWardList = vietnamLocations[matchedProvince] || []
                const matchedWard = matchedWardList.find(w => w.toLowerCase() === potentialWard.toLowerCase())
                if (matchedWard) {
                    setWard(matchedWard)
                    const street = parts.slice(0, parts.length - 2).join(', ')
                    setStreetAddress(street)
                    return
                }
            }
        }
        setStreetAddress(fullAddress)
    }

    useEffect(() => {
        if (!toast) return
        const timer = setTimeout(() => {
            setToast(null)
        }, 4000)
        return () => clearTimeout(timer)
    }, [toast])

    const handleAvatarChange = (e) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (!file.type.startsWith('image/')) {
            setToast({ type: 'error', message: 'Vui lòng chọn file hình ảnh hợp lệ (JPG, PNG, WEBP).' })
            return
        }

        if (file.size > 5 * 1024 * 1024) {
            setToast({ type: 'error', message: 'Dung lượng ảnh tối đa là 5MB.' })
            return
        }

        setSelectedAvatarFile(file)
        const previewUrl = URL.createObjectURL(file)
        setAvatarPreview(previewUrl)
    }

    const validate = () => {
        const newErrors = {}

        if (!fullName.trim()) {
            newErrors.fullName = 'Vui lòng nhập họ và tên của bạn.'
        }

        if (phone.trim()) {
            const phoneRegex = /^0\d{9}$/
            if (!phoneRegex.test(phone.trim())) {
                newErrors.phone = 'Số điện thoại không hợp lệ (phải gồm 10 chữ số và bắt đầu bằng số 0).'
            }
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        setTouched({ fullName: true, phone: true })

        if (!validate()) {
            setToast({ type: 'error', message: 'Vui lòng kiểm tra lại các trường thông tin báo lỗi.' })
            return
        }

        setIsSaving(true)
        try {
            let updatedUser = null

            if (selectedAvatarFile) {
                const formData = new FormData()
                formData.append('file', selectedAvatarFile)
                const avatarRes = await uploadAvatar(formData)
                updatedUser = avatarRes.data
            }

            const addressParts = [
                streetAddress.trim(),
                ward.trim(),
                province.trim()
            ].filter(Boolean)
            const combinedAddress = addressParts.join(', ')

            const profilePayload = {
                full_name: fullName.trim(),
                phone: phone.trim() || null,
                address: combinedAddress || null
            }

            const profileRes = await updateProfile(profilePayload)
            updatedUser = profileRes.data

            if (setUser) {
                setUser(updatedUser)
            }
            if (refreshUser) {
                await refreshUser()
            }
            
            setSelectedAvatarFile(null)

            setToast({
                type: 'success',
                message: 'Cập nhật hồ sơ cá nhân thành công!'
            })
        } catch (err) {
            console.error('Error saving profile:', err)
            const errMsg = err.response?.data?.detail || 'Không thể lưu thay đổi. Vui lòng thử lại sau.'
            setToast({ type: 'error', message: errMsg })
        } finally {
            setIsSaving(false)
        }
    }

    const handleChangePasswordSubmit = async (e) => {
        e.preventDefault()
        setPasswordError('')

        if (!oldPassword) {
            setPasswordError('Vui lòng nhập mật khẩu hiện tại.')
            return
        }
        if (!newPassword) {
            setPasswordError('Vui lòng nhập mật khẩu mới.')
            return
        }
        if (newPassword.length < 6) {
            setPasswordError('Mật khẩu mới phải có ít nhất 6 ký tự.')
            return
        }
        if (newPassword !== confirmPassword) {
            setPasswordError('Mật khẩu mới và xác nhận mật khẩu không khớp.')
            return
        }

        setIsChangingPass(true)
        try {
            await changePassword({
                old_password: oldPassword,
                new_password: newPassword
            })
            setShowPasswordModal(false)
            setOldPassword('')
            setNewPassword('')
            setConfirmPassword('')
            setToast({
                type: 'success',
                message: 'Đổi mật khẩu thành công!'
            })
        } catch (err) {
            const msg = err.response?.data?.detail || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại.'
            setPasswordError(msg)
        } finally {
            setIsChangingPass(false)
        }
    }

    const usernameDisplay = user?.email ? user.email.split('@')[0] : (user?.full_name || 'Khách hàng')

    return (
        <div className="min-h-[calc(100vh-130px)] bg-slate-50/60 py-8 sm:py-12 px-4">
            {toast && (
                <div className={`fixed top-24 right-4 sm:right-8 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all animate-bounce-in ${
                    toast.type === 'success' 
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                    {toast.type === 'success' ? (
                        <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                    ) : (
                        <AlertCircle size={18} className="text-rose-600 shrink-0" />
                    )}
                    <span>{toast.message}</span>
                    <button 
                        onClick={() => setToast(null)}
                        className="ml-2 text-slate-400 hover:text-slate-600"
                    >
                        <X size={15} />
                    </button>
                </div>
            )}

            <div className="max-w-[760px] mx-auto bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 p-6 sm:p-10">
                
                <div className="flex flex-col items-center justify-center mb-8">
                    <div className="relative group">
                        <div className="w-[110px] h-[110px] rounded-full ring-4 ring-slate-100 shadow-md overflow-hidden bg-slate-100 flex items-center justify-center transition-all group-hover:ring-brand/40">
                            {avatarPreview ? (
                                <img 
                                    src={avatarPreview} 
                                    alt={user?.full_name || 'Avatar'} 
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.target.style.display = 'none'
                                    }}
                                />
                            ) : (
                                <div className="w-full h-full bg-ink text-brand flex items-center justify-center font-bold text-3xl uppercase">
                                    {user?.full_name?.charAt(0) || 'U'}
                                </div>
                            )}
                        </div>
                    </div>

                    <input 
                        type="file" 
                        ref={fileInputRef}
                        onChange={handleAvatarChange}
                        accept="image/png, image/jpeg, image/jpg, image/webp"
                        className="hidden" 
                    />

                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-amber-300 bg-amber-50/70 text-amber-700 text-xs font-semibold hover:bg-amber-100 hover:border-amber-400 transition-colors shadow-2xs cursor-pointer active:scale-95"
                    >
                        <Camera size={14} className="text-amber-600" />
                        <span>Chọn Ảnh</span>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-amber-600 mb-1.5">
                                Tên đăng nhập
                            </label>
                            <input 
                                type="text"
                                value={usernameDisplay}
                                readOnly
                                disabled
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/80 text-slate-500 text-sm cursor-not-allowed select-none focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-amber-600 mb-1.5">
                                Email
                            </label>
                            <input 
                                type="text"
                                value={user?.email || ''}
                                readOnly
                                disabled
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/80 text-slate-500 text-sm cursor-not-allowed select-none focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-amber-600 mb-1.5">
                            Họ và tên <span className="text-rose-500">*</span>
                        </label>
                        <input 
                            type="text"
                            value={fullName}
                            onChange={(e) => {
                                setFullName(e.target.value)
                                if (errors.fullName) {
                                    setErrors(prev => ({ ...prev, fullName: null }))
                                }
                            }}
                            onBlur={() => setTouched(prev => ({ ...prev, fullName: true }))}
                            placeholder="Nhập họ tên của bạn"
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                                errors.fullName && touched.fullName
                                    ? 'border-rose-400 focus:ring-rose-200' 
                                    : 'border-slate-300 focus:border-brand-dark focus:ring-brand/20'
                            }`}
                        />
                        {errors.fullName && touched.fullName && (
                            <p className="mt-1.5 text-xs text-rose-500 flex items-center gap-1 font-medium">
                                <AlertCircle size={13} />
                                <span>{errors.fullName}</span>
                            </p>
                        )}
                    </div>

                    <div className="sm:w-1/2 sm:pr-3">
                        <label className="block text-xs font-bold uppercase tracking-wider text-amber-600 mb-1.5">
                            Số điện thoại
                        </label>
                        <input 
                            type="tel"
                            value={phone}
                            onChange={(e) => {
                                setPhone(e.target.value)
                                if (errors.phone) {
                                    setErrors(prev => ({ ...prev, phone: null }))
                                }
                            }}
                            onBlur={() => setTouched(prev => ({ ...prev, phone: true }))}
                            placeholder="Nhập số điện thoại"
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                                errors.phone && touched.phone
                                    ? 'border-rose-400 focus:ring-rose-200' 
                                    : 'border-slate-300 focus:border-brand-dark focus:ring-brand/20'
                            }`}
                        />
                        {errors.phone && touched.phone && (
                            <p className="mt-1.5 text-xs text-rose-500 flex items-center gap-1 font-medium">
                                <AlertCircle size={13} />
                                <span>{errors.phone}</span>
                            </p>
                        )}
                    </div>

                    <div className="pt-3">
                        <label className="block text-xs font-bold uppercase tracking-wider text-amber-600 mb-3">
                            Cập nhật địa chỉ mới
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-3">
                            <div>
                                <span className="block text-xs font-medium text-slate-600 mb-1">
                                    Tỉnh / Thành phố
                                </span>
                                <div className="relative">
                                    <select
                                        value={province}
                                        onChange={(e) => {
                                            setProvince(e.target.value)
                                            setWard('')
                                        }}
                                        className="w-full appearance-none px-3.5 py-2.5 pr-8 rounded-xl border border-slate-300 bg-white text-sm text-ink focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20 transition-all cursor-pointer"
                                    >
                                        <option value="">-- Chọn Tỉnh / Thành phố --</option>
                                        {provinceList.map((p) => (
                                            <option key={p} value={p}>
                                                {p}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                </div>
                            </div>

                            <div>
                                <span className="block text-xs font-medium text-slate-600 mb-1">
                                    Phường / Xã / Đặc khu
                                </span>
                                <div className="relative">
                                    <select
                                        value={ward}
                                        onChange={(e) => setWard(e.target.value)}
                                        disabled={!province}
                                        className="w-full appearance-none px-3.5 py-2.5 pr-8 rounded-xl border border-slate-300 bg-white text-sm text-ink focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20 transition-all cursor-pointer disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                                    >
                                        <option value="">
                                            {province ? '-- Chọn Phường / Xã --' : '-- Vui lòng chọn Tỉnh/Thành trước --'}
                                        </option>
                                        {wardList.map((w) => (
                                            <option key={w} value={w}>
                                                {w}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                </div>
                            </div>
                        </div>

                        <div>
                            <span className="block text-xs font-medium text-slate-600 mb-1">
                                Số nhà, Tổ, Thôn, Xóm
                            </span>
                            <input 
                                type="text"
                                value={streetAddress}
                                onChange={(e) => setStreetAddress(e.target.value)}
                                placeholder="48 Cao Thắng"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:border-brand-dark focus:ring-2 focus:ring-brand/20 transition-all"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end pt-1">
                        <button
                            type="button"
                            onClick={() => setShowPasswordModal(true)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-amber-700 transition-colors cursor-pointer"
                        >
                            <KeyRound size={14} className="text-amber-600" />
                            <span>Đổi mật khẩu tài khoản</span>
                        </button>
                    </div>

                    <div className="flex items-center justify-center gap-4 pt-6 mt-4 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="px-6 sm:px-8 py-2.5 rounded-xl font-bold text-sm bg-amber-400 hover:bg-amber-500 text-ink shadow-xs transition-all active:scale-95 cursor-pointer"
                        >
                            Quay lại
                        </button>

                        <button
                            type="submit"
                            disabled={isSaving}
                            className="min-w-[150px] sm:min-w-[170px] px-8 py-2.5 rounded-xl font-bold text-sm bg-[#111827] hover:bg-[#2DD4BF] text-white shadow-md shadow-emerald-700/20 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    <span>Đang lưu...</span>
                                </>
                            ) : (
                                <span>Lưu Thay Đổi</span>
                            )}
                        </button>
                    </div>
                </form>
            </div>

            {showPasswordModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs">
                    <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-md p-6 animate-scale-in">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                                    <KeyRound size={16} />
                                </div>
                                <h3 className="text-base font-bold text-ink">Đổi Mật Khẩu</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowPasswordModal(false)}
                                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {passwordError && (
                            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-center gap-2">
                                <AlertCircle size={15} className="shrink-0" />
                                <span>{passwordError}</span>
                            </div>
                        )}

                        <form onSubmit={handleChangePasswordSubmit} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Mật khẩu hiện tại
                                </label>
                                <div className="relative">
                                    <input 
                                        type={showOldPass ? 'text' : 'password'}
                                        value={oldPassword}
                                        onChange={(e) => setOldPassword(e.target.value)}
                                        placeholder="Nhập mật khẩu hiện tại"
                                        className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowOldPass(!showOldPass)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        {showOldPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Mật khẩu mới
                                </label>
                                <div className="relative">
                                    <input 
                                        type={showNewPass ? 'text' : 'password'}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        placeholder="Tối thiểu 6 ký tự"
                                        className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPass(!showNewPass)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Xác nhận mật khẩu mới
                                </label>
                                <input 
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Nhập lại mật khẩu mới"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setShowPasswordModal(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    disabled={isChangingPass}
                                    className="px-5 py-2 rounded-xl text-xs font-bold bg-brand-dark text-white hover:bg-brand-dark/90 transition-all flex items-center gap-1.5 disabled:opacity-60"
                                >
                                    {isChangingPass ? (
                                        <>
                                            <Loader2 size={14} className="animate-spin" />
                                            <span>Đang xử lý...</span>
                                        </>
                                    ) : (
                                        <span>Cập nhật mật khẩu</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

