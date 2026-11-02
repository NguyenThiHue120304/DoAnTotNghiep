import { Bot, Send, Trash2, User, UserCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteLiveChat, getLiveChats } from './api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws');

function AdminChat() {
    const [sessions, setSessions] = useState([]);
    const [activeSession, setActiveSession] = useState(null);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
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
            setError('WebSocket admin đang lỗi. Danh sách vẫn được đồng bộ định kỳ.');
        };

        socket.onclose = () => {
            console.warn('Admin chat WebSocket đã đóng.');
        };

        // WebSocket là kênh realtime chính; polling là fallback để không mất tin
        // nếu trình duyệt/backend vừa reconnect.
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

        // Không append local tại đây vì backend broadcast lại new_message.
        // Append local + server echo sẽ tạo tin nhắn trùng.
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

        if (!window.confirm('Xóa cuộc trò chuyện này?')) {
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

    return (
        <div className="flex h-[calc(100vh-6rem)] bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="w-80 border-r border-slate-200 flex flex-col bg-slate-50">
                <div className="p-4 border-b border-slate-200 bg-white">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-bold text-slate-800">
                                Khách hàng cần hỗ trợ
                            </h2>
                            <p className="text-xs text-slate-400 mt-1">
                                WebSocket realtime
                            </p>
                        </div>

                        <button
                            onClick={loadSessions}
                            className="text-xs px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-50"
                        >
                            Làm mới
                        </button>
                    </div>

                    {error && (
                        <p className="mt-2 text-xs text-red-500">
                            {error}
                        </p>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <p className="p-4 text-sm text-slate-400 text-center">
                            Đang tải...
                        </p>
                    ) : sessions.length === 0 ? (
                        <p className="p-4 text-sm text-slate-400 text-center">
                            Chưa có phiên chat nào.
                        </p>
                    ) : (
                        sessions.map(s => (
                            <div
                                key={s.id}
                                onClick={() => setActiveSession(s)}
                                className={`p-4 cursor-pointer border-b border-slate-100 flex items-start gap-3 transition-colors ${
                                    activeSession?.id === s.id
                                        ? 'bg-indigo-50 border-l-4 border-l-indigo-600'
                                        : 'hover:bg-white'
                                }`}
                            >
                                <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
                                    <User size={20} />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <p className="font-medium text-slate-800 truncate text-sm">
                                            {s.customer_name}
                                        </p>

                                        <span
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                                                s.status === 'waiting'
                                                    ? 'bg-amber-100 text-amber-600'
                                                    : s.status === 'bot'
                                                        ? 'bg-slate-200 text-slate-600'
                                                        : 'bg-emerald-100 text-emerald-600'
                                            }`}
                                        >
                                            {s.status === 'waiting'
                                                ? 'Cần Admin'
                                                : s.status === 'bot'
                                                    ? 'Chat với Bot'
                                                    : 'Admin'}
                                        </span>
                                    </div>

                                    <p className="text-xs text-slate-500 truncate">
                                        {s.messages?.[s.messages.length - 1]?.text ||
                                            'Chưa có tin nhắn'}
                                    </p>
                                </div>

                                <button
                                    onClick={(e) => handleDelete(e, s.id)}
                                    className="text-slate-400 hover:text-red-500 flex-shrink-0"
                                    title="Xóa cuộc trò chuyện"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {activeSession ? (
                <div className="flex-1 flex flex-col bg-white">
                    <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-indigo-600 text-white">
                        <div className="min-w-0">
                            <h2 className="font-bold truncate">
                                Đang chat với: {activeSession.customer_name}
                            </h2>

                            <p className="text-xs text-indigo-200 mt-1 truncate">
                                ID: {activeSession.id}
                            </p>
                        </div>

                        {activeSession.status === 'waiting' && (
                            <button
                                onClick={handleTakeChat}
                                className="ml-3 flex items-center gap-2 px-3 py-2 rounded-xl bg-white text-indigo-700 text-xs font-semibold hover:bg-indigo-50"
                            >
                                <UserCheck size={15} />
                                Tiếp nhận
                            </button>
                        )}
                    </div>

                    <div
                        ref={scrollRef}
                        className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50"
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
                                        className={`max-w-[70%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                                            isAdmin
                                                ? 'bg-indigo-600 text-white rounded-tr-none'
                                                : isSystem
                                                    ? 'bg-amber-100 text-amber-800 text-xs text-center'
                                                    : isBot
                                                        ? 'bg-amber-50 text-amber-900 border border-amber-200 rounded-tl-none'
                                                        : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                                        }`}
                                    >
                                        {isBot && (
                                            <div className="flex items-center gap-1 text-[10px] font-bold text-amber-500 mb-1 uppercase">
                                                <Bot size={12} />
                                                AI BOT
                                            </div>
                                        )}

                                        {isAdmin && (
                                            <div className="text-[10px] font-bold text-white/70 mb-1 uppercase">
                                                ADMIN
                                            </div>
                                        )}

                                        {!isBot && !isAdmin && !isSystem && (
                                            <div className="text-[10px] font-bold text-slate-400 mb-1 uppercase">
                                                KHÁCH HÀNG
                                            </div>
                                        )}

                                        {isSystem && (
                                            <div className="text-[10px] font-bold text-amber-600 mb-1 uppercase">
                                                HỆ THỐNG
                                            </div>
                                        )}

                                        <p className="whitespace-pre-wrap">
                                            {msg.text}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <form
                        onSubmit={handleSend}
                        className="p-4 border-t border-slate-200 bg-white flex gap-3"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            placeholder={
                                activeSession.status === 'bot'
                                    ? 'Bạn có thể chủ động trả lời để tiếp nhận chat...'
                                    : 'Nhập câu trả lời...'
                            }
                            className="flex-1 px-4 py-2.5 rounded-full border border-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        />

                        <button
                            type="submit"
                            disabled={!input.trim()}
                            className="w-11 h-11 rounded-full bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-700 disabled:opacity-50"
                        >
                            <Send size={18} className="ml-[-2px]" />
                        </button>
                    </form>
                </div>
            ) : (
                <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-400">
                    <p>Chọn một phiên chat để xem toàn bộ cuộc trò chuyện</p>
                </div>
            )}
        </div>
    );
}

export default AdminChat;
