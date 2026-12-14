import {
    AlertCircle,
    CheckCircle2,
    Clock,
    FileText,
    Mail,
    RotateCw,
    Search,
    ShieldAlert,
    XCircle
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getAllAppeals } from './api';

function AdminAppeals() {
    const [appeals, setAppeals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const loadAppeals = () => {
        setLoading(true);
        getAllAppeals()
            .then((res) => setAppeals(Array.isArray(res.data) ? res.data : []))
            .catch(() => alert('Không thể tải danh sách kháng nghị.'))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadAppeals();
    }, []);

    // Filtered appeals
    const filteredAppeals = useMemo(() => {
        return appeals.filter(a => {
            const matchesSearch =
                (a.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                (a.reason || '').toLowerCase().includes(searchQuery.toLowerCase());
            const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [appeals, searchQuery, statusFilter]);

    // Metrics
    const totalCount = appeals.length;
    const pendingCount = appeals.filter(a => a.status === 'pending').length;
    const resolvedCount = appeals.filter(a => a.status === 'resolved').length;
    const rejectedCount = appeals.filter(a => a.status === 'rejected').length;

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="font-display text-2xl font-black text-slate-900 tracking-tight">Quản lý Kháng nghị</h1>
                    <p className="text-slate-500 text-sm mt-0.5">Tiếp nhận và rà soát các đơn đề nghị mở khóa tài khoản người dùng</p>
                </div>
                <button
                    onClick={loadAppeals}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all shadow-sm self-start sm:self-auto"
                >
                    <RotateCw size={14} className={loading ? 'animate-spin' : ''} />
                    Làm mới danh sách
                </button>
            </div>

            {/* Metrics Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center font-bold">
                        <FileText size={20} />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-slate-400 uppercase">Tổng kháng nghị</p>
                        <p className="text-xl font-black text-slate-900">{totalCount}</p>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center font-bold">
                        <Clock size={20} />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-slate-400 uppercase">Chờ xử lý</p>
                        <p className="text-xl font-black text-amber-600">{pendingCount}</p>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center font-bold">
                        <CheckCircle2 size={20} />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-slate-400 uppercase">Đã giải quyết</p>
                        <p className="text-xl font-black text-emerald-600">{resolvedCount}</p>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center font-bold">
                        <XCircle size={20} />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-slate-400 uppercase">Bị từ chối</p>
                        <p className="text-xl font-black text-rose-600">{rejectedCount}</p>
                    </div>
                </div>
            </div>

            {/* Filter Toolbar */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo email hoặc nội dung kháng nghị..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-cyan-500 focus:bg-white transition-colors"
                    />
                </div>

                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start md:self-auto">
                    {[
                        { id: 'all', label: 'Tất cả', count: totalCount },
                        { id: 'pending', label: 'Chờ xử lý', count: pendingCount },
                        { id: 'resolved', label: 'Đã giải quyết', count: resolvedCount },
                        { id: 'rejected', label: 'Từ chối', count: rejectedCount }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setStatusFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                statusFilter === tab.id
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            {tab.label} ({tab.count})
                        </button>
                    ))}
                </div>
            </div>

            {/* Appeals Table */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200/80">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-400 uppercase text-[11px] font-bold tracking-wider">
                            <tr>
                                <th className="px-6 py-4">Thời gian</th>
                                <th className="px-6 py-4">Email người dùng</th>
                                <th className="px-6 py-4">Nội dung kháng nghị</th>
                                <th className="px-6 py-4 text-center">Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-12 text-center text-slate-400">
                                        <div className="w-7 h-7 border-2 border-slate-200 border-t-cyan-500 rounded-full animate-spin mx-auto mb-2"></div>
                                        <p className="text-xs">Đang tải danh sách kháng nghị...</p>
                                    </td>
                                </tr>
                            ) : filteredAppeals.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-12 text-center text-slate-400">
                                        <ShieldAlert size={36} className="mx-auto text-slate-300 mb-2" />
                                        <p className="text-sm font-semibold text-slate-600">Không có đơn kháng nghị nào</p>
                                        <p className="text-xs text-slate-400 mt-1">Các yêu cầu từ khách hàng sẽ hiển thị tại đây.</p>
                                    </td>
                                </tr>
                            ) : (
                                filteredAppeals.map((appeal) => (
                                    <tr key={appeal.id} className="hover:bg-slate-50/70 transition-colors">
                                        <td className="px-6 py-4 whitespace-nowrap text-slate-500 text-xs font-medium">
                                            {new Date(appeal.created_at).toLocaleString('vi-VN')}
                                        </td>
                                        <td className="px-6 py-4 font-semibold text-slate-900 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs">
                                                    <Mail size={14} />
                                                </div>
                                                {appeal.email}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 max-w-lg">
                                            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100" title={appeal.reason}>
                                                {appeal.reason}
                                            </p>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center">
                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                                                appeal.status === 'pending'
                                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                                    : appeal.status === 'resolved'
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                                            }`}>
                                                <span className={`w-1.5 h-1.5 rounded-full ${
                                                    appeal.status === 'pending' ? 'bg-amber-500' :
                                                    appeal.status === 'resolved' ? 'bg-emerald-500' : 'bg-rose-500'
                                                }`}></span>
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
        </div>
    );
}

export default AdminAppeals;
