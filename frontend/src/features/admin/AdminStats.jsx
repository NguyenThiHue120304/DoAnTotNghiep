import {
    Activity,
    AlertTriangle,
    CheckCircle2,
    MessageSquareText,
    PackageSearch,
    ShoppingBag,
    TrendingUp,
    Users
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
import { getAdminStats } from './api';

const STATUS_CONFIG = {
    pending: { label: 'Chờ xử lý', color: '#F59E0B' },
    paid: { label: 'Đã thanh toán', color: '#3B82F6' },
    shipped: { label: 'Đang giao', color: '#8B5CF6' },
    completed: { label: 'Hoàn tất', color: '#10B981' },
    cancelled: { label: 'Đã hủy', color: '#EF4444' },
};

function formatCurrency(value) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
}

function formatCompactCurrency(value) {
    if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)} Tỷ`;
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} Tr`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(0)} N`;
    return value.toString();
}

function StatCard({ icon: Icon, label, value, subtext, type = 'default' }) {
    const colorStyles = {
        default: 'bg-indigo-50 text-indigo-600',
        success: 'bg-emerald-50 text-emerald-600',
        warning: 'bg-rose-50 text-rose-600',
        info: 'bg-sky-50 text-sky-600'
    };

    return (
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${colorStyles[type]}`}>
                    <Icon size={24} strokeWidth={2} />
                </div>
                <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">{label}</p>
                    <p className="text-2xl font-bold text-slate-800 tracking-tight">{value}</p>
                    {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
                </div>
            </div>
        </div>
    );
}

function AdminStats() {
    const [stats, setStats] = useState(null);
    const [days, setDays] = useState(30);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        getAdminStats(days).then((res) => setStats(res.data)).finally(() => setLoading(false));
    }, [days]);

    if (loading || !stats) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
                <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-slate-500 font-medium animate-pulse">Đang tổng hợp dữ liệu báo cáo...</p>
            </div>
        );
    }

    const { overview, revenue_by_day, orders_by_status, top_products, revenue_by_category, chatbot } = stats;

    const totalOrders = orders_by_status.reduce((sum, item) => sum + item.count, 0);
    const completedOrders = orders_by_status.find(s => s.status === 'completed')?.count || 0;
    const completionRate = totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;

    return (
        <div className="max-w-7xl mx-auto space-y-6 pb-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Tổng quan hệ thống</h1>
                    <p className="text-sm text-slate-500 mt-1">Báo cáo hiệu suất kinh doanh và tương tác khách hàng</p>
                </div>
                <div className="inline-flex bg-slate-100 rounded-xl p-1 shadow-inner">
                    {[7, 30, 90, 365].map((d) => (
                        <button
                            key={d}
                            onClick={() => setDays(d)}
                            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${days === d
                                    ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200'
                                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                                }`}
                        >
                            {d === 365 ? '1 Năm' : `${d} Ngày`}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                <StatCard
                    icon={TrendingUp}
                    label="Doanh thu hợp lệ"
                    value={formatCurrency(overview.total_revenue)}
                    type="success"
                />
                <StatCard
                    icon={ShoppingBag}
                    label="Tổng số đơn hàng"
                    value={overview.total_orders.toLocaleString('vi-VN')}
                    type="info"
                    subtext={`Tỷ lệ hoàn tất: ${completionRate}%`}
                />
                <StatCard
                    icon={Users}
                    label="Khách hàng đăng ký"
                    value={overview.total_customers.toLocaleString('vi-VN')}
                    type="default"
                />
                <StatCard
                    icon={overview.low_stock_count > 0 ? AlertTriangle : CheckCircle2}
                    label="Sản phẩm sắp hết (≤5)"
                    value={overview.low_stock_count}
                    type={overview.low_stock_count > 0 ? 'warning' : 'success'}
                    subtext={`Trên tổng số ${overview.total_products} sản phẩm`}
                />
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
                <div className="flex items-center gap-2 mb-6">
                    <Activity size={20} className="text-indigo-500" />
                    <h2 className="text-lg font-bold text-slate-800">Biến động doanh thu</h2>
                </div>
                {revenue_by_day.length === 0 ? (
                    <div className="h-[300px] flex items-center justify-center text-slate-400">
                        Chưa có dữ liệu giao dịch trong khoảng thời gian này.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={320}>
                        <AreaChart data={revenue_by_day} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                            <XAxis
                                dataKey="date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 12, fill: '#64748B' }}
                                tickFormatter={(str) => {
                                    const date = new Date(str);
                                    return `${date.getDate()}/${date.getMonth() + 1}`;
                                }}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 12, fill: '#64748B' }}
                                tickFormatter={formatCompactCurrency}
                            />
                            <Tooltip
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                formatter={(value) => [formatCurrency(value), 'Doanh thu']}
                                labelFormatter={(label) => `Ngày ${new Date(label).toLocaleDateString('vi-VN')}`}
                            />
                            <Area
                                type="monotone"
                                dataKey="revenue"
                                stroke="#6366F1"
                                strokeWidth={3}
                                fill="url(#colorRevenue)"
                                activeDot={{ r: 6, strokeWidth: 0, fill: '#6366F1' }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col">
                    <h2 className="text-lg font-bold text-slate-800 mb-6">Trạng thái đơn hàng</h2>
                    {orders_by_status.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center text-slate-400">Không có dữ liệu.</div>
                    ) : (
                        <div className="flex-1 flex items-center justify-center">
                            <ResponsiveContainer width="100%" height={260}>
                                <PieChart>
                                    <Pie
                                        data={orders_by_status}
                                        dataKey="count"
                                        nameKey="status"
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={90}
                                        paddingAngle={3}
                                        label={({ status, percent }) => `${(percent * 100).toFixed(0)}%`}
                                        labelLine={false}
                                    >
                                        {orders_by_status.map((entry) => (
                                            <Cell key={entry.status} fill={STATUS_CONFIG[entry.status]?.color || '#94A3B8'} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        formatter={(value, name) => [value, STATUS_CONFIG[name]?.label || name]}
                                        contentStyle={{ borderRadius: '8px' }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>

                            <div className="flex flex-col gap-3 ml-4">
                                {orders_by_status.map((item) => (
                                    <div key={item.status} className="flex items-center gap-2 text-sm">
                                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: STATUS_CONFIG[item.status]?.color }}></span>
                                        <span className="text-slate-600">{STATUS_CONFIG[item.status]?.label}</span>
                                        <span className="font-semibold text-slate-900 ml-auto">{item.count}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex flex-col">
                    <h2 className="text-lg font-bold text-slate-800 mb-6">Tỷ trọng Danh mục</h2>
                    {revenue_by_category.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center text-slate-400">Không có dữ liệu.</div>
                    ) : (
                        <div className="flex-1">
                            <ResponsiveContainer width="100%" height={260}>
                                <BarChart data={revenue_by_category} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#E2E8F0" />
                                    <XAxis type="number" hide />
                                    <YAxis
                                        type="category"
                                        dataKey="category_name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 13, fill: '#475569', fontWeight: 500 }}
                                        width={90}
                                    />
                                    <Tooltip
                                        cursor={{ fill: '#F1F5F9' }}
                                        formatter={(value) => [formatCurrency(value), 'Doanh thu']}
                                        contentStyle={{ borderRadius: '8px' }}
                                    />
                                    <Bar dataKey="revenue" fill="#10B981" radius={[0, 6, 6, 0]} barSize={24}>
                                        {revenue_by_category.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={['#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#EC4899'][index % 5]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-2 mb-5">
                        <PackageSearch size={20} className="text-rose-500" />
                        <h2 className="text-lg font-bold text-slate-800">Top 5 Sản phẩm Bán chạy</h2>
                    </div>

                    {top_products.length === 0 ? (
                        <div className="py-10 text-center text-slate-400">Chưa có giao dịch sản phẩm nào.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-semibold">
                                    <tr>
                                        <th className="px-4 py-3 rounded-l-lg">Hạng</th>
                                        <th className="px-4 py-3">Tên Sản phẩm</th>
                                        <th className="px-4 py-3 text-center">Số lượng</th>
                                        <th className="px-4 py-3 text-right rounded-r-lg">Doanh thu mang lại</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {top_products.map((p, i) => (
                                        <tr key={p.product_id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                                            <td className="px-4 py-3 font-bold text-slate-400">
                                                {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                                            </td>
                                            <td className="px-4 py-3 font-medium text-slate-800">{p.name}</td>
                                            <td className="px-4 py-3 text-center">
                                                <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md">{p.quantity_sold}</span>
                                            </td>
                                            <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                                                {formatCurrency(p.revenue)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-6 text-white shadow-md flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute -right-4 -top-4 opacity-10">
                        <MessageSquareText size={120} />
                    </div>

                    <div>
                        <div className="flex items-center gap-2 mb-8 relative z-10">
                            <MessageSquareText size={22} className="text-indigo-200" />
                            <h2 className="text-lg font-bold">Hiệu suất Trợ lý AI</h2>
                        </div>

                        <div className="space-y-6 relative z-10">
                            <div>
                                <p className="text-indigo-200 text-sm mb-1 font-medium">Lượt tư vấn tuần này</p>
                                <div className="flex items-baseline gap-2">
                                    <p className="text-4xl font-black">{chatbot.conversations_last_7_days}</p>
                                    <span className="text-sm font-medium bg-white/20 px-2 py-0.5 rounded-full">+</span>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-white/20">
                                <p className="text-indigo-200 text-sm mb-1 font-medium">Tổng số phiên tương tác</p>
                                <p className="text-2xl font-bold">{chatbot.total_conversations.toLocaleString('vi-VN')}</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 text-xs text-indigo-200 bg-black/10 p-3 rounded-xl relative z-10">
                        Trợ lý AI đang giúp tự động hóa quá trình chăm sóc khách hàng và tư vấn sản phẩm.
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AdminStats;