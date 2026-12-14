import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    Calendar,
    CheckCircle2,
    Layers,
    MessageSquareText,
    PackageSearch,
    ShoppingBag,
    Sparkles,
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
    paid: { label: 'Đã thanh toán', color: '#0EA5E9' },
    shipped: { label: 'Đang giao', color: '#8B5CF6' },
    completed: { label: 'Hoàn tất', color: '#10B981' },
    cancelled: { label: 'Đã hủy', color: '#EF4444' },
};

const CATEGORY_COLORS = ['#0E9AA0', '#2DD4BF', '#10B981', '#3B82F6', '#8B5CF6', '#F59E0B'];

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
        default: 'bg-slate-100 text-slate-800 border-slate-200',
        success: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        warning: 'bg-amber-50 text-amber-600 border-amber-100',
        info: 'bg-cyan-50 text-cyan-700 border-cyan-100'
    };

    return (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 relative overflow-hidden group">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">{label}</p>
                    <p className="text-2xl font-black text-slate-900 tracking-tight">{value}</p>
                    {subtext && (
                        <p className="text-xs text-slate-500 mt-2 font-medium">
                            {subtext}
                        </p>
                    )}
                </div>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition-transform duration-300 group-hover:scale-105 flex-shrink-0 ${colorStyles[type] || colorStyles.default}`}>
                    <Icon size={22} strokeWidth={2} />
                </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-slate-100 to-transparent group-hover:via-[#2DD4BF] transition-all duration-300"></div>
        </div>
    );
}

// Custom tooltip for charts
function CustomChartTooltip({ active, payload, label }) {
    if (active && payload && payload.length) {
        return (
            <div className="bg-slate-900 text-white rounded-xl px-3.5 py-2.5 shadow-xl border border-slate-800 text-xs">
                <p className="text-slate-400 font-medium mb-1">
                    {label ? `Ngày ${new Date(label).toLocaleDateString('vi-VN')}` : ''}
                </p>
                <p className="font-bold text-cyan-300 text-sm">
                    {formatCurrency(payload[0].value)}
                </p>
            </div>
        );
    }
    return null;
}

function AdminStats() {
    const [stats, setStats] = useState(null);
    const [days, setDays] = useState(30);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        getAdminStats(days)
            .then((res) => setStats(res.data))
            .finally(() => setLoading(false));
    }, [days]);

    if (loading || !stats) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
                <div className="w-10 h-10 border-4 border-slate-200 border-t-[#2DD4BF] rounded-full animate-spin"></div>
                <p className="text-slate-500 text-sm font-medium animate-pulse">Đang tổng hợp dữ liệu báo cáo LUMÉ...</p>
            </div>
        );
    }

    const { overview, revenue_by_day, orders_by_status, top_products, revenue_by_category, chatbot } = stats;

    const totalOrders = orders_by_status.reduce((sum, item) => sum + item.count, 0);
    const completedOrders = orders_by_status.find(s => s.status === 'completed')?.count || 0;
    const completionRate = totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;

    return (
        <div className="max-w-7xl mx-auto space-y-6 pb-12">
            {/* Header with Period Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tổng quan hệ thống</h1>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">Báo cáo hiệu suất kinh doanh, luồng khách hàng & tương tác AI</p>
                </div>

                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
                    {[7, 30, 90, 365].map((d) => (
                        <button
                            key={d}
                            onClick={() => setDays(d)}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-200 ${
                                days === d
                                    ? 'bg-ink text-white shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                            }`}
                        >
                            {d === 365 ? '1 Năm' : `${d} Ngày`}
                        </button>
                    ))}
                </div>
            </div>

            {/* Overview Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                <StatCard
                    icon={TrendingUp}
                    label="Doanh thu hợp lệ"
                    value={formatCurrency(overview.total_revenue)}
                    type="success"
                    subtext="Tổng doanh thu đơn thành công"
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
                    subtext="Tài khoản hoạt động trên hệ thống"
                />
                <StatCard
                    icon={overview.low_stock_count > 0 ? AlertTriangle : CheckCircle2}
                    label="Sản phẩm sắp hết (≤5)"
                    value={overview.low_stock_count}
                    type={overview.low_stock_count > 0 ? 'warning' : 'success'}
                    subtext={`Trên tổng số ${overview.total_products} sản phẩm`}
                />
            </div>

            {/* Revenue Trend Area Chart */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-700 flex items-center justify-center font-bold">
                            <Activity size={18} />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-slate-900">Biến động doanh thu</h2>
                            <p className="text-xs text-slate-400">Dữ liệu ghi nhận theo ngày trong kỳ thống kê</p>
                        </div>
                    </div>
                    <div className="text-xs text-slate-500 font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 flex items-center gap-1.5 self-start sm:self-auto">
                        <Calendar size={14} className="text-slate-400" />
                        Khoảng thời gian: {days === 365 ? '1 năm qua' : `${days} ngày qua`}
                    </div>
                </div>

                {revenue_by_day.length === 0 ? (
                    <div className="h-[300px] flex items-center justify-center text-slate-400 text-sm">
                        Chưa có dữ liệu giao dịch trong khoảng thời gian này.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={320}>
                        <AreaChart data={revenue_by_day} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorLumeRevenue" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#2DD4BF" stopOpacity={0.35} />
                                    <stop offset="95%" stopColor="#2DD4BF" stopOpacity={0.0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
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
                            <Tooltip content={<CustomChartTooltip />} />
                            <Area
                                type="monotone"
                                dataKey="revenue"
                                stroke="#0E9AA0"
                                strokeWidth={2.5}
                                fill="url(#colorLumeRevenue)"
                                activeDot={{ r: 6, strokeWidth: 2, fill: '#0E9AA0', stroke: '#FFFFFF' }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </div>

            {/* Order Status & Category Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Orders by Status */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-base font-bold text-slate-900">Phân bố Trạng thái Đơn hàng</h2>
                            <p className="text-xs text-slate-400 mt-0.5">Tổng quan quy trình xử lý đơn</p>
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                            {totalOrders} đơn
                        </span>
                    </div>

                    {orders_by_status.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
                            Không có dữ liệu.
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-4">
                            <div className="w-full sm:w-1/2 h-[240px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={orders_by_status}
                                            dataKey="count"
                                            nameKey="status"
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={65}
                                            outerRadius={95}
                                            paddingAngle={3}
                                        >
                                            {orders_by_status.map((entry) => (
                                                <Cell key={entry.status} fill={STATUS_CONFIG[entry.status]?.color || '#94A3B8'} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            formatter={(value, name) => [value, STATUS_CONFIG[name]?.label || name]}
                                            contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>

                            <div className="flex flex-col gap-2.5 w-full sm:w-1/2">
                                {orders_by_status.map((item) => {
                                    const percent = totalOrders > 0 ? Math.round((item.count / totalOrders) * 100) : 0;
                                    return (
                                        <div key={item.status} className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-50 border border-slate-100">
                                            <div className="flex items-center gap-2">
                                                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_CONFIG[item.status]?.color }}></span>
                                                <span className="text-slate-700 font-medium">{STATUS_CONFIG[item.status]?.label}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-slate-400 font-medium">{percent}%</span>
                                                <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                                                    {item.count}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Revenue by Category */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-base font-bold text-slate-900">Doanh thu theo Danh mục</h2>
                            <p className="text-xs text-slate-400 mt-0.5">Hiệu quả của từng nhóm sản phẩm</p>
                        </div>
                        <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                            <Layers size={15} />
                        </div>
                    </div>

                    {revenue_by_category.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
                            Không có dữ liệu.
                        </div>
                    ) : (
                        <div className="flex-1">
                            <ResponsiveContainer width="100%" height={250}>
                                <BarChart data={revenue_by_category} layout="vertical" margin={{ top: 0, right: 20, left: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#F1F5F9" />
                                    <XAxis type="number" hide />
                                    <YAxis
                                        type="category"
                                        dataKey="category_name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }}
                                        width={100}
                                    />
                                    <Tooltip
                                        cursor={{ fill: '#F8FAFC' }}
                                        formatter={(value) => [formatCurrency(value), 'Doanh thu']}
                                        contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Bar dataKey="revenue" radius={[0, 6, 6, 0]} barSize={20}>
                                        {revenue_by_category.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>
            </div>

            {/* Top Products & AI Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Top 5 Products */}
                <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
                    <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                                <PackageSearch size={18} />
                            </div>
                            <div>
                                <h2 className="text-base font-bold text-slate-900">Top 5 Sản phẩm Bán chạy</h2>
                                <p className="text-xs text-slate-400">Sản phẩm có lượng tiêu thụ và doanh thu dẫn đầu</p>
                            </div>
                        </div>
                    </div>

                    {top_products.length === 0 ? (
                        <div className="py-12 text-center text-slate-400 text-sm">Chưa có giao dịch sản phẩm nào.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-slate-400 uppercase text-[11px] font-bold tracking-wider">
                                    <tr>
                                        <th className="px-4 py-3 rounded-l-xl">Hạng</th>
                                        <th className="px-4 py-3">Tên Sản phẩm</th>
                                        <th className="px-4 py-3 text-center">Đã bán</th>
                                        <th className="px-4 py-3 text-right rounded-r-xl">Doanh thu</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {top_products.map((p, i) => (
                                        <tr key={p.product_id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="px-4 py-3.5 font-bold">
                                                {i === 0 ? (
                                                    <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs">🥇</span>
                                                ) : i === 1 ? (
                                                    <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-xs">🥈</span>
                                                ) : i === 2 ? (
                                                    <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-xs">🥉</span>
                                                ) : (
                                                    <span className="text-slate-400 text-xs pl-2">#{i + 1}</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 font-semibold text-slate-900 max-w-xs truncate">{p.name}</td>
                                            <td className="px-4 py-3.5 text-center">
                                                <span className="inline-block bg-slate-100 text-slate-700 font-bold px-2.5 py-0.5 rounded-full text-xs">
                                                    {p.quantity_sold}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-right font-bold text-emerald-600">
                                                {formatCurrency(p.revenue)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* AI Concierge Performance Card */}
                <div className="bg-gradient-to-br from-ink via-slate-900 to-ink rounded-2xl p-6 text-white shadow-lg border border-slate-800 flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute -right-6 -bottom-6 opacity-10 pointer-events-none">
                        <MessageSquareText size={180} />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-8 relative z-10">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#2DD4BF] border border-white/10">
                                    <Sparkles size={18} />
                                </div>
                                <div>
                                    <h2 className="text-base font-bold text-white">LUMÉ AI Concierge</h2>
                                    <p className="text-xs text-slate-400">Hiệu suất tư vấn tự động</p>
                                </div>
                            </div>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                Live RAG
                            </span>
                        </div>

                        <div className="space-y-5 relative z-10">
                            <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                                <p className="text-slate-400 text-xs font-medium mb-1">Lượt tư vấn 7 ngày qua</p>
                                <div className="flex items-baseline gap-2">
                                    <p className="text-3xl font-black text-white">{chatbot.conversations_last_7_days}</p>
                                    <span className="text-xs font-semibold text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded-full">
                                        phiên hội thoại
                                    </span>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
                                <p className="text-slate-400 text-xs font-medium mb-1">Tổng số phiên tích lũy</p>
                                <p className="text-2xl font-bold text-white tracking-tight">{chatbot.total_conversations.toLocaleString('vi-VN')}</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 text-xs text-slate-400 bg-white/5 border border-white/10 p-3.5 rounded-xl relative z-10 flex items-start gap-2.5">
                        <MessageSquareText size={16} className="text-[#2DD4BF] flex-shrink-0 mt-0.5" />
                        <span>Trợ lý AI tự động gợi ý sản phẩm và chuyển tiếp linh hoạt tới nhân viên khi cần.</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AdminStats;
