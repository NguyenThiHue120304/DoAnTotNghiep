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

    // Safety timeout: tự động tắt isTyping nếu quá 25s để tránh treo UI
    useEffect(() => {
        if (!isTyping) return;
        const timer = setTimeout(() => {
            setIsTyping(false);
        }, 25000);
        return () => clearTimeout(timer);
    }, [isTyping]);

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

    const switchToBot = () => {
        if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
            return;
        }

        ws.current.send(JSON.stringify({ text: '/bot' }));
        setStatus('bot');
        setIsTyping(false);
    };

    return (
        <>
            <button
                onClick={() => setOpen(o => !o)}
                className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-ink text-white shadow-xl hover:shadow-2xl flex items-center justify-center hover:scale-108 active:scale-95 transition-all duration-300 ring-4 ring-white"
                aria-label={open ? 'Đóng chat' : 'Mở chat'}
            >
                {open ? <X size={24} /> : <MessageCircle size={24} className="text-brand" />}
            </button>

            {open && (
                <div className="fixed bottom-24 right-6 z-50 w-[380px] max-w-[92vw] h-[560px] max-h-[78vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200/90 animate-in slide-in-from-bottom-5 duration-300">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-ink via-slate-900 to-ink text-white px-5 py-4 flex items-center justify-between shadow-xs">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="relative">
                                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                                    <Sparkles size={18} className="text-brand" />
                                </div>
                                <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-ink ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                            </div>

                            <div className="min-w-0">
                                <p className="font-bold text-sm text-white">
                                    LUMÉ Concierge
                                </p>

                                <p className="text-[11px] text-slate-300 truncate">
                                    {status === 'admin'
                                        ? 'Nhân viên hỗ trợ đang chat'
                                        : status === 'waiting'
                                            ? 'Đang kết nối nhân viên...'
                                            : connected
                                                ? 'Trợ lý AI sẵn sàng'
                                                : 'Đang kết nối...'}
                                </p>
                            </div>
                        </div>

                        {status === 'bot' ? (
                            <button
                                onClick={requestAdmin}
                                disabled={!connected || isTyping}
                                title="Yêu cầu gặp nhân viên thật"
                                className="bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <UserCog size={14} className="text-brand" />
                                <span className="hidden sm:inline text-[11px]">Gặp NV</span>
                            </button>
                        ) : (
                            <button
                                onClick={switchToBot}
                                disabled={!connected}
                                title="Quay lại trò chuyện với Trợ lý AI"
                                className="bg-brand/20 hover:bg-brand/30 border border-brand/40 text-brand px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                                <Sparkles size={14} className="text-brand" />
                                <span className="text-[11px]">Về Bot AI</span>
                            </button>
                        )}
                    </div>

                    {/* Messages Body */}
                    <div
                        ref={scrollRef}
                        className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/80"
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
                                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm shadow-2xs ${
                                        msg.role === 'user'
                                            ? 'bg-ink text-white rounded-tr-none'
                                            : msg.role === 'system'
                                                ? 'bg-amber-100 text-amber-900 text-xs font-medium text-center rounded-xl py-2 px-3 border border-amber-200'
                                                : msg.role === 'admin'
                                                    ? 'bg-emerald-50 text-emerald-950 rounded-tl-none border border-emerald-200 shadow-xs'
                                                    : msg.role === 'error'
                                                        ? 'bg-red-50 text-red-900 border border-red-200 rounded-tl-none'
                                                        : 'bg-white text-slate-800 border border-slate-200/90 rounded-tl-none shadow-xs'
                                    }`}
                                >
                                    {msg.role === 'bot' && (
                                        <div className="text-[10px] font-bold text-brand-dark mb-1 uppercase tracking-wider flex items-center gap-1">
                                            <Sparkles size={10} />
                                            <span>LUMÉ AI</span>
                                        </div>
                                    )}

                                    {msg.role === 'admin' && (
                                        <div className="text-[10px] font-bold text-emerald-700 mb-1 uppercase tracking-wider">
                                            LUMÉ HỖ TRỢ VIÊN
                                        </div>
                                    )}

                                    {msg.role === 'error' && (
                                        <div className="text-[10px] font-bold text-red-500 mb-1 uppercase tracking-wider">
                                            HỆ THỐNG
                                        </div>
                                    )}

                                    <p className="whitespace-pre-wrap leading-relaxed">
                                        {msg.text}
                                    </p>

                                    {msg.products?.length > 0 && (
                                        <div className="mt-2.5 space-y-1.5">
                                            {msg.products.map(p => (
                                                <Link
                                                    key={p.id}
                                                    to={`/products/${p.id}`}
                                                    className="flex items-center justify-between bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl p-2 transition-colors text-slate-800 text-xs group"
                                                >
                                                    <div className="flex items-center gap-2 min-w-0 mr-2">
                                                        {p.image_url ? (
                                                            <img 
                                                                src={p.image_url.startsWith('http') ? p.image_url : `http://localhost:8000${p.image_url}`} 
                                                                alt={p.name}
                                                                className="w-8 h-8 rounded-lg object-cover shrink-0 border border-slate-200"
                                                            />
                                                        ) : (
                                                            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-400">
                                                                <Sparkles size={14} className="text-brand-dark" />
                                                            </div>
                                                        )}
                                                        <span className="font-semibold truncate group-hover:text-brand-dark transition-colors">
                                                            {p.name}
                                                        </span>
                                                    </div>

                                                    <span className="text-brand-dark font-bold whitespace-nowrap shrink-0">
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
                                <div className="bg-white text-slate-500 rounded-2xl rounded-tl-none px-4 py-2.5 text-xs italic shadow-xs border border-slate-200 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.4s]" />
                                    <span className="ml-1">Đang suy nghĩ...</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Chat Input */}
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
                                    ? 'Nhắn cho nhân viên hỗ trợ...'
                                    : status === 'waiting'
                                        ? 'Nhắn thêm thông tin...'
                                        : 'Nhắn cho trợ lý AI LUMÉ...'
                            }
                            className="flex-1 px-4 py-2.5 rounded-full bg-slate-100/90 text-xs sm:text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-dark/20 focus:border-brand-dark border border-transparent transition-all"
                        />

                        <button
                            type="submit"
                            disabled={!canSend}
                            className="w-9 h-9 rounded-full bg-ink text-white flex items-center justify-center hover:bg-slate-800 disabled:opacity-40 transition-colors shrink-0"
                            aria-label="Gửi tin nhắn"
                        >
                            <Send size={15} className="ml-[-1px]" />
                        </button>
                    </form>
                </div>
            )}
        </>
    );
}

export default ChatWidget;
