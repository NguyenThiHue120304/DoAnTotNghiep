import { MessageCircle, Send, Sparkles, UserCog, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws');

function ChatWidget() {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [status, setStatus] = useState('bot');
    const [isTyping, setIsTyping] = useState(false);
    const [connected, setConnected] = useState(false);
    const scrollRef = useRef(null);
    const ws = useRef(null);
    const intentionalClose = useRef(false);

    const { user } = useAuth();

    const getSessionId = () => {
        if (user) return `user-${user.id}`;

        let sid = localStorage.getItem('lume_chat_session_id');

        if (!sid) {
            sid = 'guest-' + crypto.randomUUID();
            localStorage.setItem('lume_chat_session_id', sid);
        }

        return sid;
    };

    useEffect(() => {
        if (!open) return;

        intentionalClose.current = false;

        const sessionId = getSessionId();
        const nameParam = user?.full_name
            ? `?name=${encodeURIComponent(user.full_name)}`
            : '';

        const socket = new WebSocket(
            `${WS_BASE_URL}/ws/chat/user/${encodeURIComponent(sessionId)}${nameParam}`
        );

        ws.current = socket;

        socket.onopen = () => {
            setConnected(true);
            setIsTyping(false);
        };

        socket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                // Backend gửi lại toàn bộ lịch sử khi mở/reload widget.
                if (data.type === 'session_state') {
                    setConnected(true);
                    setStatus(data.status || 'bot');

                    const history = (data.messages || []).map(msg => ({
                        id: msg.id,
                        role: msg.sender === 'user' ? 'user'
                            : msg.sender === 'admin' ? 'admin'
                            : msg.sender === 'system' ? 'system'
                            : msg.sender === 'error' ? 'error'
                            : 'bot',
                        text: msg.text || '',
                        products: msg.products || [],
                    }));

                    if (history.length > 0) {
                        setMessages(history);
                    } else {
                        setMessages([
                            {
                                role: 'bot',
                                text: 'Xin chào! Mình là trợ lý AI của LUMÉ. Bạn cần hỗ trợ gì ạ?',
                                products: [],
                            },
                        ]);
                    }

                    return;
                }

                if (data.type === 'session_deleted') {
                    setIsTyping(false);
                    setStatus('bot');
                    setMessages(prev => [
                        ...prev,
                        {
                            role: 'system',
                            text: data.text || 'Cuộc trò chuyện đã được kết thúc.',
                            products: [],
                        },
                    ]);

                    return;
                }

                if (data.type === 'new_message' || data.sender) {
                    setIsTyping(false);

                    if (data.sender === 'system') {
                        setStatus(
                            typeof data.status === 'string'
                                ? data.status
                                : status
                        );

                        setMessages(prev => [
                            ...prev,
                            {
                                role: 'system',
                                text: data.text || '',
                                products: [],
                            },
                        ]);
                    } else if (data.sender === 'admin') {
                        setStatus('admin');

                        setMessages(prev => [
                            ...prev,
                            {
                                role: 'admin',
                                text: data.text || '',
                                products: [],
                            },
                        ]);
                    } else if (data.sender === 'error') {
                        setMessages(prev => [
                            ...prev,
                            {
                                role: 'error',
                                text: data.text || 'Đã xảy ra lỗi.',
                                products: [],
                            },
                        ]);
                    } else if (data.sender === 'bot') {
                        setStatus('bot');

                        setMessages(prev => [
                            ...prev,
                            {
                                role: 'bot',
                                text: data.text || '',
                                products: data.products || [],
                            },
                        ]);
                    }

                    return;
                }

                if (data.type === 'error') {
                    setIsTyping(false);

                    setMessages(prev => [
                        ...prev,
                        {
                            role: 'error',
                            text: data.text || 'Không thể xử lý yêu cầu.',
                            products: [],
                        },
                    ]);
                }
            } catch (error) {
                console.error('Invalid WebSocket message:', error);
            }
        };

        socket.onerror = (error) => {
            console.error('Chat WebSocket error:', error);
            setConnected(false);
            setIsTyping(false);
        };

        socket.onclose = () => {
            setConnected(false);
            setIsTyping(false);

            if (!intentionalClose.current) {
                setMessages(prev => [
                    ...prev,
                    {
                        role: 'system',
                        text: 'Kết nối chat đã bị gián đoạn. Bạn có thể đóng và mở lại khung chat để kết nối lại.',
                        products: [],
                    },
                ]);
            }
        };

        return () => {
            intentionalClose.current = true;
            setConnected(false);
            setIsTyping(false);

            try {
                socket.close();
            } catch {
                // ignore
            }

            if (ws.current === socket) {
                ws.current = null;
            }
        };
    }, [open, user]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const canSend =
        connected &&
        !!ws.current &&
        ws.current.readyState === WebSocket.OPEN &&
        !!input.trim() &&
        !isTyping;

    const handleSend = (e) => {
        e.preventDefault();

        const text = input.trim();

        if (!text || !ws.current || ws.current.readyState !== WebSocket.OPEN) {
            return;
        }

        ws.current.send(JSON.stringify({ text }));

        // Server không broadcast lại user -> thêm local ngay để UI phản hồi tức thì.
        setMessages(prev => [
            ...prev,
            {
                role: 'user',
                text,
                products: [],
            },
        ]);

        setInput('');

        if (status === 'bot') {
            setIsTyping(true);
        }
    };

    const requestAdmin = () => {
        if (
            !ws.current ||
            ws.current.readyState !== WebSocket.OPEN ||
            isTyping ||
            status !== 'bot'
        ) {
            return;
        }

        ws.current.send(JSON.stringify({ text: '/request_admin' }));
        setStatus('waiting');
    };

    return (
        <>
            <button
                onClick={() => setOpen(o => !o)}
                className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-ink text-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
                aria-label={open ? 'Đóng chat' : 'Mở chat'}
            >
                {open ? <X size={24} /> : <MessageCircle size={24} />}
            </button>

            {open && (
                <div className="fixed bottom-24 right-6 z-50 w-[360px] max-w-[90vw] h-[540px] max-h-[75vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
                    <div className="bg-ink text-white px-5 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                            <Sparkles size={18} className="text-brand flex-shrink-0" />

                            <div className="min-w-0">
                                <p className="font-semibold text-sm">
                                    Hỗ trợ khách hàng
                                </p>

                                <p className="text-xs text-white/60">
                                    {status === 'admin'
                                        ? 'Đang chat với Nhân viên'
                                        : status === 'waiting'
                                            ? 'Đang chờ Nhân viên...'
                                            : connected
                                                ? 'Trợ lý AI'
                                                : 'Đang kết nối...'}
                                </p>
                            </div>
                        </div>

                        {status === 'bot' && (
                            <button
                                onClick={requestAdmin}
                                disabled={!connected || isTyping}
                                title="Yêu cầu gặp nhân viên thật"
                                className="bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed p-2 rounded-full transition-colors"
                            >
                                <UserCog size={16} />
                            </button>
                        )}
                    </div>

                    <div
                        ref={scrollRef}
                        className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50"
                    >
                        {messages.map((msg, i) => (
                            <div
                                key={msg.id || `${msg.role}-${i}`}
                                className={`flex ${
                                    msg.role === 'user'
                                        ? 'justify-end'
                                        : msg.role === 'system'
                                            ? 'justify-center'
                                            : 'justify-start'
                                }`}
                            >
                                <div
                                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                                        msg.role === 'user'
                                            ? 'bg-ink text-white rounded-tr-none'
                                            : msg.role === 'system'
                                                ? 'bg-amber-100 text-amber-800 text-xs font-medium text-center'
                                                : msg.role === 'admin'
                                                    ? 'bg-emerald-100 text-emerald-900 rounded-tl-none border border-emerald-200'
                                                    : msg.role === 'error'
                                                        ? 'bg-red-50 text-red-800 border border-red-200 rounded-tl-none'
                                                        : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                                    }`}
                                >
                                    {msg.role === 'bot' && (
                                        <div className="text-[10px] font-bold text-slate-400 mb-1 uppercase">
                                            LUMÉ AI
                                        </div>
                                    )}

                                    {msg.role === 'admin' && (
                                        <div className="text-[10px] font-bold text-emerald-600 mb-1 uppercase">
                                            LUMÉ ADMIN
                                        </div>
                                    )}

                                    {msg.role === 'error' && (
                                        <div className="text-[10px] font-bold text-red-500 mb-1 uppercase">
                                            HỆ THỐNG
                                        </div>
                                    )}

                                    <p className="whitespace-pre-wrap">
                                        {msg.text}
                                    </p>

                                    {msg.products?.length > 0 && (
                                        <div className="mt-3 space-y-2">
                                            {msg.products.map(p => (
                                                <Link
                                                    key={p.id}
                                                    to={`/products/${p.id}`}
                                                    className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 hover:border-brand transition-colors text-slate-800"
                                                >
                                                    <span className="font-medium truncate mr-2">
                                                        {p.name}
                                                    </span>

                                                    <span className="text-brand-dark font-semibold whitespace-nowrap">
                                                        {Number(p.price || 0).toLocaleString('vi-VN')}đ
                                                    </span>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}

                        {isTyping && (
                            <div className="flex justify-start">
                                <div className="bg-slate-100 text-slate-500 rounded-2xl px-4 py-2 text-sm italic shadow-sm border border-slate-200">
                                    Đang soạn câu trả lời...
                                </div>
                            </div>
                        )}
                    </div>

                    <form
                        onSubmit={handleSend}
                        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            placeholder={
                                status === 'admin'
                                    ? 'Nhắn cho nhân viên...'
                                    : status === 'waiting'
                                        ? 'Nhắn thêm thông tin...'
                                        : 'Nhắn tin...'
                            }
                            className="flex-1 px-4 py-2.5 rounded-full bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-ink"
                        />

                        <button
                            type="submit"
                            disabled={!canSend}
                            className="w-10 h-10 rounded-full bg-ink text-white flex items-center justify-center hover:bg-slate-800 disabled:opacity-50"
                        >
                            <Send size={16} className="ml-[-2px]" />
                        </button>
                    </form>
                </div>
            )}
        </>
    );
}

export default ChatWidget;
