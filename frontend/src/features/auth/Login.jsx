import { GoogleLogin } from '@react-oauth/google';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { googleLogin, loginUser } from './api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

function Login() {
    const location = useLocation();
    const navigate = useNavigate();

    const [email, setEmail] = useState(location.state?.prefillEmail || '');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [facebookSubmitting, setFacebookSubmitting] = useState(false);
    const [lockInfo, setLockInfo] = useState(null);

    const { login } = useAuth();

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const facebookToken = params.get('facebook_token');
        const facebookError = params.get('facebook_error');

        if (facebookError) {
            setError(facebookError);
            window.history.replaceState({}, document.title, '/login');
            setFacebookSubmitting(false);
            return;
        }

        if (!facebookToken) return;

        let cancelled = false;

        const completeFacebookLogin = async () => {
            setError(null);
            setFacebookSubmitting(true);

            try {
                const loggedInUser = await login(facebookToken);

                // Xóa token khỏi URL ngay sau khi lưu vào localStorage.
                window.history.replaceState({}, document.title, '/login');

                if (!cancelled) {
                    navigate(loggedInUser?.role === 'admin' ? '/admin' : '/', {
                        replace: true,
                    });
                }
            } catch (err) {
                console.error('Facebook JWT login error:', err);
                if (!cancelled) {
                    setError('Đăng nhập Facebook thất bại khi tạo phiên đăng nhập.');
                    window.history.replaceState({}, document.title, '/login');
                }
            } finally {
                if (!cancelled) {
                    setFacebookSubmitting(false);
                }
            }
        };

        completeFacebookLogin();

        return () => {
            cancelled = true;
        };
    }, [location.search, login, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLockInfo(null);
        setSubmitting(true);

        try {
            const res = await loginUser({ email, password });
            const loggedInUser = await login(res.data.access_token);
            navigate(loggedInUser?.role === 'admin' ? '/admin' : '/');
        } catch (err) {
            if (err.response?.status === 403) {
                setLockInfo(err.response.data.detail);
            } else {
                setError('Email hoặc mật khẩu không đúng.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleGoogleSuccess = async (credentialResponse) => {
        setError(null);

        try {
            const res = await googleLogin({ token: credentialResponse.credential });
            const loggedInUser = await login(res.data.access_token);
            navigate(loggedInUser?.role === 'admin' ? '/admin' : '/');
        } catch (err) {
            console.error('Google login error:', err);
            setError('Đăng nhập Google thất bại.');
        }
    };

    const handleFacebookLogin = () => {
        if (facebookSubmitting) return;

        setError(null);
        setFacebookSubmitting(true);

        // Dùng OAuth Authorization Code ở backend.
        // Không còn gọi FB.login() từ react-facebook-login.
        window.location.assign(`${API_BASE_URL}/auth/facebook/start`);
    };

    if (lockInfo) {
        return (
            <div className="max-w-md mx-auto px-6 py-20 text-center">
                <div className="bg-red-50 text-red-700 p-6 rounded-2xl">
                    <h2 className="text-xl font-bold mb-2">Tài khoản bị khóa</h2>
                    <p className="mb-4">{lockInfo.message}</p>
                    <p className="text-sm bg-white/50 p-3 rounded-lg mb-6">
                        <strong>Lý do:</strong> {lockInfo.reason}
                    </p>
                    <button
                        onClick={() => navigate('/appeal', { state: { email: lockInfo.email } })}
                        className="w-full bg-red-600 text-white py-3 rounded-full font-medium hover:bg-red-700"
                    >
                        Kháng nghị / Báo cáo
                    </button>
                    <button
                        onClick={() => setLockInfo(null)}
                        className="w-full mt-3 text-red-700 font-medium py-3"
                    >
                        Quay lại đăng nhập
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-md mx-auto px-6 py-20">
            <h1 className="font-display text-3xl font-bold mb-2">Đăng nhập</h1>
            <p className="text-ink/60 mb-8">Chào mừng bạn quay lại LUMÉ.</p>

            {location.state?.registered && (
                <div className="bg-emerald-50 text-emerald-700 text-sm font-medium px-4 py-3 rounded-xl mb-6">
                    Đăng ký thành công! Vui lòng đăng nhập để tiếp tục.
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="text-sm font-medium block mb-1.5">Email</label>
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand"
                    />
                </div>
                <div>
                    <label className="text-sm font-medium block mb-1.5">Mật khẩu</label>
                    <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-base-alt focus:outline-none focus:ring-2 focus:ring-brand"
                    />
                </div>

                {error && <p className="text-sm text-red-500 font-medium">{error}</p>}

                <button
                    type="submit"
                    disabled={submitting || facebookSubmitting}
                    className="w-full bg-ink text-white py-3.5 rounded-full font-medium hover:bg-brand-dark transition-colors disabled:opacity-50"
                >
                    {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </button>
            </form>

            <div className="mt-8 flex items-center">
                <div className="flex-1 border-t border-base-alt"></div>
                <span className="px-4 text-sm text-ink/40">Hoặc tiếp tục với</span>
                <div className="flex-1 border-t border-base-alt"></div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
                <div className="w-full flex justify-center">
                    <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={() => setError('Đăng nhập Google thất bại.')}
                        theme="outline"
                        size="large"
                    />
                </div>

                <button
                    type="button"
                    onClick={handleFacebookLogin}
                    disabled={facebookSubmitting || submitting}
                    className="w-full bg-[#1877F2] text-white py-3 rounded-xl flex justify-center items-center gap-2 font-medium hover:brightness-95 disabled:opacity-50 transition"
                >
                    <span className="font-bold text-lg">f</span>
                    {facebookSubmitting
                        ? 'Đang chuyển tới Facebook...'
                        : 'Đăng nhập bằng Facebook'}
                </button>
            </div>

            <p className="text-sm text-ink/60 mt-6 text-center">
                Chưa có tài khoản?{' '}
                <Link to="/register" className="text-brand-dark font-medium hover:underline">
                    Đăng ký ngay
                </Link>
            </p>
        </div>
    );
}

export default Login;
