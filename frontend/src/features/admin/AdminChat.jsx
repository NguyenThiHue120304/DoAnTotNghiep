import {
    Bot,
    CheckCircle2,
    Clock,
    Headphones,
    MessageCircle,
    RotateCw,
    Search,
    Send,
    Sparkles,
    Trash2,
    User,
    UserCheck,
    Wifi
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { deleteLiveChat, getLiveChats } from './api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws');

function AdminChat() {
    const [sessions, setSessions] = useState([]);
    const [activeSession, setActiveSession] = useState(null);
    const [input, setInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isConnected, setIsConnected] = useState(false);
    const ws = useRef(null);
    const scrollRef = useRef(null);
    const activeSessionIdRef = useRef(null);

    const loadSessions = useCallback(async () => {
        try {
            const res = await getLiveChats();
            const data = Array.isArray(res.data) ? res.data : [];

            setSessions(data);
            setError('');

            setActiveSession(prev => {
                if (prev) {
                    return data.find(s => s.id === prev.id) || null;
                }
                return data[0] || null;
            });
        } catch (err) {
            console.error('Không tải được danh sách chat:', err);
            setError('Không thể tải danh sách cuộc trò chuyện.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        activeSessionIdRef.current = activeSession?.id || null;
    }, [activeSession]);

    useEffect(() => {
        loadSessions();

        const socket = new WebSocket(`${WS_BASE_URL}/ws/chat/admin`);
        ws.current = socket;

        socket.onopen = () => {
            setIsConnected(true);
        };

        socket.onmessage = async (event) => {
            try {
                const data = JSON.parse(event.data);

                if (
                    data.type === 'new_message' ||
                    data.type === 'session_update' ||
                    data.type === 'session_deleted'
                ) {
                    await loadSessions();

                    if (
                        data.type === 'session_deleted' &&
                        activeSessionIdRef.current === data.session_id
                    ) {
                        setActiveSession(null);
                    }
                }

                if (data.type === 'error') {
                    console.error('Admin WS error:', data.text);
                }
            } catch (err) {
                console.error('Invalid Admin WS message:', err);
            }
        };

        socket.onerror = (event) => {
            console.error('Admin chat WebSocket error:', event);
            setIsConnected(false);
            setError('Mất kết nối WebSocket. Hệ thống đang sử dụng kênh đồng bộ định kỳ.');
        };

        socket.onclose = () => {
            setIsConnected(false);
            console.warn('Admin chat WebSocket đã đóng.');
        };

        const interval = setInterval(() => {
            loadSessions();
        }, 5000);

        return () => {
            clearInterval(interval);
            try {
                socket.close();
            } catch {
                // ignore
            }
            if (ws.current === socket) {
                ws.current = null;
            }
        };
    }, [loadSessions]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [activeSession?.messages]);

    const handleSend = (e) => {
        e.preventDefault();

        const text = input.trim();
        if (
            !text ||
            !activeSession ||
            !ws.current ||
            ws.current.readyState !== WebSocket.OPEN
        ) {
            return;
        }

        ws.current.send(
            JSON.stringify({
                session_id: activeSession.id,
                text,
            })
        );

        setInput('');
    };

    const handleTakeChat = () => {
        if (
            !activeSession ||
            !ws.current ||
            ws.current.readyState !== WebSocket.OPEN
        ) {
            return;
        }

        ws.current.send(
            JSON.stringify({
                session_id: activeSession.id,
                action: 'takeover',
            })
        );
    };

    const handleDelete = async (e, id) => {
        e.stopPropagation();

        if (!window.confirm('Xóa cuộc trò chuyện này khỏi danh sách?')) {
            return;
        }

        try {
            await deleteLiveChat(id);
            if (activeSessionIdRef.current === id) {
                setActiveSession(null);
            }
            await loadSessions();
        } catch (err) {
            console.error('Xóa chat thất bại:', err);
            setError('Không thể xóa cuộc trò chuyện.');
        }
    };

    // Filter sessions by search query
    const filteredSessions = useMemo(() => {
        if (!searchQuery.trim()) return sessions;
        const q = searchQuery.toLowerCase();
        return sessions.filter(s =>
            (s.customer_name || '').toLowerCase().includes(q) ||
            (s.id || '').toLowerCase().includes(q)
        );
    }, [sessions, searchQuery]);

    // Count stats
    const waitingCount = sessions.filter(s => s.status === 'waiting').length;

    return (
        <div className="flex h-[calc(100vh-6.5rem)] bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
            {/* Left Sidebar: Session List */}
            <div className="w-80 sm:w-96 border-r border-slate-200 flex flex-col bg-slate-50/50">
                {/* Header */}
                <div className="p-4 border-b border-slate-200 bg-white">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <h2 className="font-bold text-slate-900 text-base">Hộp thoại hỗ trợ</h2>
                            {waitingCount > 0 && (
                                <span className="bg-amber-500 text-white text-[11px] font-black px-2 py-0.5 rounded-full animate-bounce">
                                    {waitingCount}
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5">
                            <span
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                    isConnected
                                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                        : 'bg-slate-100 text-slate-500'
                                }`}
                                title={isConnected ? 'WebSocket kết nối ổn định' : 'Mất kết nối realtime'}
                            >
                                <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                                {isConnected ? 'Realtime' : 'Offline'}
                            </span>

                            <button
                                onClick={loadSessions}
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                                title="Tải lại danh sách"
                            >
                                <RotateCw size={15} />
                            </button>
                        </div>
                    </div>

                    {/* Search bar */}
                    <div className="relative">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Tìm khách hàng hoặc mã phiên..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-cyan-500 focus:bg-white transition-colors"
                        />
                    </div>

                    {error && (
                        <p className="mt-2 text-xs text-rose-500 font-medium">
                            {error}
                        </p>
                    )}
                </div>

                {/* Session items list */}
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                    {loading ? (
                        <div className="p-8 text-center space-y-2">
                            <div className="w-6 h-6 border-2 border-slate-200 border-t-cyan-500 rounded-full animate-spin mx-auto"></div>
                            <p className="text-xs text-slate-400 font-medium">Đang tải danh sách...</p>
                        </div>
                    ) : filteredSessions.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 text-xs">
                            {searchQuery ? 'Không tìm thấy phiên chat phù hợp.' : 'Chưa có cuộc trò chuyện nào.'}
                        </div>
                    ) : (
                        filteredSessions.map(s => {
                            const isSelected = activeSession?.id === s.id;
                            const isWaiting = s.status === 'waiting';
                            const isBot = s.status === 'bot';
                            const lastMsg = s.messages?.[s.messages.length - 1];

                            return (
                                <div
                                    key={s.id}
                                    onClick={() => setActiveSession(s)}
                                    className={`p-3.5 cursor-pointer flex items-start gap-3 transition-all relative ${
                                        isSelected
                                            ? 'bg-white shadow-sm border-l-4 border-l-[#2DD4BF]'
                                            : 'hover:bg-white/80'
                                    }`}
                                >
                                    {/* Avatar */}
                                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                                        isSelected
                                            ? 'bg-ink text-white'
                                            : isWaiting
                                                ? 'bg-amber-100 text-amber-700'
                                                : 'bg-slate-200 text-slate-700'
                                    }`}>
                                        {(s.customer_name || 'U').charAt(0).toUpperCase()}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-1 mb-1">
                                            <p className="font-bold text-slate-900 truncate text-xs">
                                                {s.customer_name || 'Khách vãng lai'}
                                            </p>

                                            <span
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                                                    isWaiting
                                                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                                        : isBot
                                                            ? 'bg-slate-100 text-slate-600'
                                                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                }`}
                                            >
                                                {isWaiting ? 'Cần Admin' : isBot ? 'Chat Bot' : 'Admin'}
                                            </span>
                                        </div>

                                        <p className="text-xs text-slate-500 truncate">
                                            {lastMsg?.text || 'Bắt đầu cuộc trò chuyện'}
                                        </p>
                                    </div>

                                    <button
                                        onClick={(e) => handleDelete(e, s.id)}
                                        className="text-slate-300 hover:text-rose-500 p-1 rounded-lg hover:bg-slate-100 transition-colors flex-shrink-0"
                                        title="Xóa cuộc trò chuyện"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Right Panel: Chat Thread */}
            {activeSession ? (
                <div className="flex-1 flex flex-col bg-white">
                    {/* Active Session Header */}
                    <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-2xl bg-ink text-white flex items-center justify-center font-bold text-base flex-shrink-0">
                                {(activeSession.customer_name || 'K').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h2 className="font-bold text-slate-900 text-base truncate">
                                        {activeSession.customer_name}
                                    </h2>
                                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                        #{activeSession.id?.slice(0, 8)}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Trạng thái: {activeSession.status === 'waiting' ? 'Đang đợi nhân viên' : activeSession.status === 'bot' ? 'Đang trò chuyện với LUMÉ Bot' : 'Đã tiếp nhận bởi Admin'}
                                </p>
                            </div>
                        </div>

                        {activeSession.status === 'waiting' && (
                            <button
                                onClick={handleTakeChat}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-ink text-white hover:bg-slate-800 text-xs font-bold transition-all shadow-sm"
                            >
                                <UserCheck size={16} className="text-[#2DD4BF]" />
                                Tiếp nhận ngay
                            </button>
                        )}
                    </div>

                    {/* Chat Messages */}
                    <div
                        ref={scrollRef}
                        className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/60"
                    >
                        {(activeSession.messages || []).map((msg, i) => {
                            const isAdmin = msg.sender === 'admin';
                            const isBot = msg.sender === 'bot';
                            const isSystem = msg.sender === 'system';

                            return (
                                <div
                                    key={msg.id || `${msg.sender}-${i}`}
                                    className={`flex ${
                                        isAdmin
                                            ? 'justify-end'
                                            : isSystem
                                                ? 'justify-center'
                                                : 'justify-start'
                                    }`}
                                >
                                    <div
                                        className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                                            isAdmin
                                                ? 'bg-ink text-white rounded-tr-none'
                                                : isSystem
                                                    ? 'bg-amber-50 text-amber-800 text-xs text-center border border-amber-200'
                                                    : isBot
                                                        ? 'bg-cyan-50/70 text-slate-900 border border-cyan-100 rounded-tl-none'
                                                        : 'bg-white text-slate-800 border border-slate-200/90 rounded-tl-none'
                                        }`}
                                    >
                                        {/* Sender Label */}
                                        {isBot && (
                                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-700 mb-1.5 uppercase tracking-wider">
                                                <Sparkles size={12} className="text-[#0E9AA0]" />
                                                LUMÉ AI Concierge
                                            </div>
                                        )}

                                        {isAdmin && (
                                            <div className="text-[11px] font-bold text-cyan-300 mb-1 uppercase tracking-wider">
                                                Quản trị viên (Bạn)
                                            </div>
                                        )}

                                        {!isBot && !isAdmin && !isSystem && (
                                            <div className="text-[11px] font-bold text-slate-400 mb-1 uppercase tracking-wider">
                                                {activeSession.customer_name || 'Khách hàng'}
                                            </div>
                                        )}

                                        {isSystem && (
                                            <div className="text-[10px] font-bold text-amber-600 mb-0.5 uppercase tracking-wider">
                                                Thông báo hệ thống
                                            </div>
                                        )}

                                        <p className="whitespace-pre-wrap leading-relaxed">
                                            {msg.text}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Input Bar */}
                    <form
                        onSubmit={handleSend}
                        className="p-4 border-t border-slate-200 bg-white flex items-center gap-3"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            placeholder={
                                activeSession.status === 'bot'
                                    ? 'Nhập tin nhắn để tiếp nhận và phản hồi khách hàng...'
                                    : 'Nhập câu trả lời hỗ trợ...'
                            }
                            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all placeholder:text-slate-400"
                        />

                        <button
                            type="submit"
                            disabled={!input.trim()}
                            className="w-11 h-11 rounded-xl bg-ink text-white flex items-center justify-center hover:bg-slate-800 disabled:opacity-40 transition-colors shadow-sm"
                            title="Gửi tin nhắn"
                        >
                            <Send size={18} className="text-[#2DD4BF] ml-[-2px]" />
                        </button>
                    </form>
                </div>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center bg-slate-50/50 text-slate-400 p-8">
                    <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4 border border-slate-200">
                        <MessageCircle size={32} />
                    </div>
                    <p className="font-bold text-slate-700 text-base">Chưa chọn phiên trò chuyện</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm text-center">
                        Chọn một cuộc hội thoại từ danh sách bên trái để theo dõi hoặc trực tiếp tư vấn khách hàng.
                    </p>
                </div>
            )}
        </div>
    );
}

export default AdminChat;
