import { useEffect, useState } from 'react'
import { getAllAppeals } from './api'

function AdminAppeals() {
    const [appeals, setAppeals] = useState([])
    const [loading, setLoading] = useState(true)

    const loadAppeals = () => {
        setLoading(true)
        getAllAppeals()
            .then((res) => setAppeals(res.data))
            .catch(() => alert('Không thể tải danh sách kháng nghị.'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadAppeals()
    }, [])

    return (
        <div>
            <h1 className="font-display text-2xl font-bold mb-6">Quản lý kháng nghị</h1>

            <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-base-alt">
                <table className="w-full text-sm text-left">
                    <thead className="bg-base-alt text-ink/60">
                        <tr>
                            <th className="px-6 py-4 font-medium">Thời gian</th>
                            <th className="px-6 py-4 font-medium">Email</th>
                            <th className="px-6 py-4 font-medium">Lý do kháng nghị</th>
                            <th className="px-6 py-4 font-medium">Trạng thái</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-base-alt">
                        {loading ? (
                            <tr>
                                <td colSpan={4} className="px-6 py-8 text-center text-ink/50">
                                    Đang tải dữ liệu...
                                </td>
                            </tr>
                        ) : appeals.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-6 py-8 text-center text-ink/50">
                                    Chưa có đơn kháng nghị nào.
                                </td>
                            </tr>
                        ) : (
                            appeals.map((appeal) => (
                                <tr key={appeal.id} className="hover:bg-base-alt/30 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap text-ink/60">
                                        {new Date(appeal.created_at).toLocaleString('vi-VN')}
                                    </td>
                                    <td className="px-6 py-4 font-medium">{appeal.email}</td>
                                    <td className="px-6 py-4 max-w-md">
                                        <p className="truncate" title={appeal.reason}>
                                            {appeal.reason}
                                        </p>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${appeal.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                                appeal.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' :
                                                    'bg-red-100 text-red-700'
                                            }`}>
                                            {appeal.status === 'pending' ? 'Chờ xử lý' :
                                                appeal.status === 'resolved' ? 'Đã giải quyết' : 'Từ chối'}
                                        </span>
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

export default AdminAppeals