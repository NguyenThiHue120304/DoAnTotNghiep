import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axiosClient from '../../api/axiosClient'

function Appeal() {
    const location = useLocation()
    const navigate = useNavigate()
    const email = location.state?.email || ''
    
    const [reason, setReason] = useState('')
    const [submitted, setSubmitted] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            await axiosClient.post('/appeals', { email, reason })
            setSubmitted(true)
        } catch (err) {
            alert('Có lỗi xảy ra khi gửi kháng nghị.')
        }
    }

    if (submitted) {
        return (
            <div className="max-w-md mx-auto px-6 py-20 text-center">
                <h2 className="text-xl font-bold mb-4 text-emerald-600">Đã gửi kháng nghị thành công!</h2>
                <p className="mb-6">Quản trị viên sẽ xem xét phản hồi của bạn và xử lý trong thời gian sớm nhất.</p>
                <button onClick={() => navigate('/login')} className="bg-ink text-white px-6 py-2 rounded-full">
                    Về trang đăng nhập
                </button>
            </div>
        )
    }

    return (
        <div className="max-w-md mx-auto px-6 py-20">
            <h1 className="font-bold text-2xl mb-4">Gửi kháng nghị</h1>
            <p className="text-sm mb-6">Tài khoản <strong>{email}</strong> đang bị khóa. Hãy cho chúng tôi biết lý do bạn cho rằng quyết định này là chưa chính xác.</p>
            <form onSubmit={handleSubmit}>
                <textarea 
                    required
                    rows={5}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Nhập lý do của bạn..."
                    className="w-full p-3 border rounded-xl mb-4"
                />
                <button type="submit" className="w-full bg-ink text-white py-3 rounded-full">
                    Gửi quản trị viên
                </button>
            </form>
        </div>
    )
}
export default Appeal