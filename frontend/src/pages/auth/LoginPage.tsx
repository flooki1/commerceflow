import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/auth';
import { authApi } from '../../api/auth';
import {
  Lock,
  Mail,
  ShoppingBag,
  AlertCircle,
  ArrowLeft,
  Smartphone,
  CheckCircle2,
  Clock,
  Sparkles,
  Store,
  User,
  ShieldCheck,
  ChevronRight,
  UserPlus,
  LogIn,
} from 'lucide-react';

interface LoginPageProps {
  initialMode?: 'login' | 'register';
}

export const LoginPage: React.FC<LoginPageProps> = ({ initialMode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();

  // Primary Mode: 'login' | 'register'
  const defaultMode = initialMode || (location.pathname === '/register' ? 'register' : 'login');
  const [mainMode, setMainMode] = useState<'login' | 'register'>(defaultMode);

  // Sub-Auth Mode:
  // In login: 'otp' | 'password'
  // In register: 'otp' | 'password'
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp');
  const [registerMethod, setRegisterMethod] = useState<'otp' | 'password'>('password');

  // Common User & Store Fields
  const [fullName, setFullName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');

  // OTP State (Used for both Login & Register)
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [needProfile, setNeedProfile] = useState(false);

  // Identifier (Phone or Email) & Password State
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Status & Feedback
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Google Auth Modal State
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');

  // Keep mainMode in sync if route prop changes
  useEffect(() => {
    if (initialMode) {
      setMainMode(initialMode);
    } else {
      setMainMode(location.pathname === '/register' ? 'register' : 'login');
    }
  }, [initialMode, location.pathname]);

  // Timer countdown for OTP
  useEffect(() => {
    let timer: any;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  // Switch between Login and Register tabs
  const handleSwitchMode = (mode: 'login' | 'register') => {
    setMainMode(mode);
    setError(null);
    setSuccessMsg(null);
    setOtpSent(false);
    setOtpCode('');
    setDevCode(null);
    window.history.replaceState(null, '', mode === 'register' ? '/register' : '/login');
  };

  // Send OTP
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleanPhone = phone.trim();
    if (!cleanPhone.match(/^09\d{9}$/)) {
      setError('لطفاً شماره موبایل ۱۱ رقمی معتبر وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)');
      return;
    }

    if (mainMode === 'register' && (!fullName.trim() || !workspaceName.trim())) {
      setError('لطفاً ابتدا نام خود و نام فروشگاهتان را وارد کنید.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.sendOtp(cleanPhone);
      setOtpSent(true);
      setDevCode(res.data.dev_code || null);
      setCountdown(res.data.wait_seconds || 60);
      setSuccessMsg(`کد تأیید ورود به شماره ${cleanPhone} ارسال شد.`);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'خطا در ارسال پیامک. لطفاً دقایقی دیگر مجدداً تلاش کنید.');
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const payload: any = {
        phone: phone.trim(),
        code: otpCode.trim(),
      };

      if (mainMode === 'register' || needProfile) {
        payload.full_name = fullName.trim();
        payload.workspace_name = workspaceName.trim();
      }

      const res = await authApi.verifyOtp(payload);

      if (res.data.need_profile) {
        setNeedProfile(true);
        setSuccessMsg('شماره تأیید شد. لطفاً اطلاعات نام و فروشگاه را برای تکمیل ثبت‌نام وارد کنید.');
        setLoading(false);
        return;
      }

      const { access_token, refresh_token } = res.data;
      setAuth(access_token, refresh_token);

      const meRes = await authApi.me();
      setAuth(access_token, refresh_token, meRes.data.user, meRes.data.workspace);

      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'کد وارد شده اشتباه یا منقضی شده است.');
    } finally {
      setLoading(false);
    }
  };

  // Password Login (Accepts Phone Number or Email)
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanIdent = identifier.trim();
    if (!cleanIdent) {
      setError('لطفاً شماره موبایل یا ایمیل خود را وارد نمایید.');
      return;
    }

    if (!password) {
      setError('لطفاً رمز عبور را وارد نمایید.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.login(cleanIdent, password);
      const { access_token, refresh_token } = res.data;
      setAuth(access_token, refresh_token);

      const meRes = await authApi.me();
      setAuth(access_token, refresh_token, meRes.data.user, meRes.data.workspace);

      navigate('/dashboard');
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.detail ||
        (Array.isArray(err.response?.data?.detail)
          ? err.response.data.detail[0]?.msg
          : null) ||
        'ایمیل/شماره یا رمز عبور اشتباه است.';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Direct Registration with Password (Accepts Phone Number or Email)
  const handlePasswordRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !workspaceName.trim()) {
      setError('لطفاً نام خود و نام فروشگاه را کامل وارد کنید.');
      return;
    }

    const cleanIdent = identifier.trim();
    if (!cleanIdent) {
      setError('لطفاً شماره موبایل یا ایمیل خود را وارد کنید.');
      return;
    }

    if (password.length < 6) {
      setError('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.register({
        full_name: fullName.trim(),
        workspace_name: workspaceName.trim(),
        email: cleanIdent,
        password,
      });
      const { access_token, refresh_token } = res.data;
      setAuth(access_token, refresh_token);

      const meRes = await authApi.me();
      setAuth(access_token, refresh_token, meRes.data.user, meRes.data.workspace);

      navigate('/dashboard');
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.detail ||
        (Array.isArray(err.response?.data?.detail)
          ? err.response.data.detail[0]?.msg
          : null) ||
        'ثبت‌نام ناموفق بود. لطفاً ورودی‌ها را بررسی فرمایید.';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Google Authentication
  const handleGoogleAuth = async (targetEmail: string, targetName?: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.googleAuth({
        email: targetEmail.trim(),
        full_name: targetName?.trim() || fullName.trim(),
        workspace_name: workspaceName.trim() || undefined,
      });
      const { access_token, refresh_token } = res.data;
      setAuth(access_token, refresh_token);

      const meRes = await authApi.me();
      setAuth(access_token, refresh_token, meRes.data.user, meRes.data.workspace);
      setGoogleModalOpen(false);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'خطا در احراز هویت با حساب گوگل.');
    } finally {
      setLoading(false);
    }
  };

  // Discreet Quick Admin Demo Login
  const handleQuickDemoLogin = async () => {
    setIdentifier('admin@demo.com');
    setPassword('Demo1234!');
    setError(null);
    setLoading(true);
    try {
      const res = await authApi.login('admin@demo.com', 'Demo1234!');
      const { access_token, refresh_token } = res.data;
      setAuth(access_token, refresh_token);

      const meRes = await authApi.me();
      setAuth(access_token, refresh_token, meRes.data.user, meRes.data.workspace);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'خطا در ورود ادمین.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative overflow-hidden font-sans antialiased selection:bg-indigo-500 selection:text-white" dir="rtl">
      {/* Background Cyber Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] bg-gradient-to-br from-indigo-600/20 via-purple-600/15 to-transparent rounded-full blur-[140px] animate-pulse" />
        <div className="absolute bottom-1/4 left-1/4 w-[450px] h-[450px] bg-gradient-to-tr from-pink-600/15 via-rose-600/10 to-transparent rounded-full blur-[150px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b0f_1px,transparent_1px),linear-gradient(to_bottom,#1e293b0f_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
      </div>

      <div className="w-full max-w-md relative z-10 my-8">
        {/* Top Back Link & Status Badge */}
        <div className="flex items-center justify-between mb-5 px-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors group px-3 py-1.5 rounded-full bg-slate-900/60 border border-slate-800/80 backdrop-blur-md"
          >
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            <span>بازگشت به لندینگ</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>سیستم آنلاین</span>
          </span>
        </div>

        {/* Main Auth Card */}
        <div className="bg-slate-900/85 border border-slate-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/70 backdrop-blur-2xl space-y-5 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

          {/* Logo & Header */}
          <div className="text-center pt-1">
            <Link to="/" className="inline-flex items-center justify-center w-13 h-13 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-pink-500 p-0.5 shadow-xl shadow-indigo-500/25 mb-3 group hover:scale-105 transition-all">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-white">
                <ShoppingBag className="w-6 h-6 text-indigo-400 group-hover:text-pink-400 transition-colors" />
              </div>
            </Link>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
              <span>{mainMode === 'login' ? 'ورود به پنل آنلاین‌شاپ' : 'افتتاح حساب فروشگاه جدید'}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold">
                PRO
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-1 font-medium">
              {mainMode === 'login'
                ? 'مدیریت سفارش‌ها، دایرکت‌ها، انبار و مرسولات پستی'
                : 'شروع تست ۱۴ روزه رایگان، بدون نیاز به کارت بانکی'}
            </p>
          </div>

          {/* PRIMARY SWITCHER: [ورود به حساب] vs [ثبت‌نام فروشگاه جدید] */}
          <div className="grid grid-cols-2 p-1.5 rounded-2xl bg-slate-950/90 border border-slate-800 shadow-inner">
            <button
              type="button"
              onClick={() => handleSwitchMode('login')}
              className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 ${
                mainMode === 'login'
                  ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-600/30 scale-[1.02]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>ورود به حساب</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('register')}
              className={`py-2.5 px-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 ${
                mainMode === 'register'
                  ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-lg shadow-purple-600/30 scale-[1.02]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>ثبت‌نام آنلاین‌شاپ</span>
            </button>
          </div>

          {/* Sub-Methods Switcher */}
          {mainMode === 'login' ? (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs font-bold gap-1">
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('otp');
                  setError(null);
                }}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  loginMethod === 'otp'
                    ? 'bg-slate-800 text-indigo-300 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>ورود با پیامک (OTP)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('password');
                  setError(null);
                }}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  loginMethod === 'password'
                    ? 'bg-slate-800 text-indigo-300 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>رمز عبور</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs font-bold gap-1">
              <button
                type="button"
                onClick={() => {
                  setRegisterMethod('password');
                  setError(null);
                }}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  registerMethod === 'password'
                    ? 'bg-slate-800 text-purple-300 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>ثبت‌نام با رمز عبور</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRegisterMethod('otp');
                  setError(null);
                }}
                className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  registerMethod === 'otp'
                    ? 'bg-slate-800 text-purple-300 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>ثبت‌نام پیامکی</span>
              </button>
            </div>
          )}

          {/* Feedback Alerts */}
          {error && (
            <div className="p-3.5 bg-rose-950/50 border border-rose-800/80 rounded-2xl flex items-center gap-2.5 text-rose-300 text-xs font-medium animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 bg-emerald-950/50 border border-emerald-800/80 rounded-2xl flex items-center gap-2.5 text-emerald-300 text-xs font-medium animate-in fade-in duration-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* OTP Code Display Helper */}
          {devCode && (
            <div className="p-2.5 bg-indigo-950/40 border border-indigo-500/30 rounded-xl text-indigo-300 text-xs flex items-center justify-between">
              <span>کد تأیید ارسالی به شماره شما:</span>
              <span className="font-mono font-bold text-sm bg-indigo-500/20 px-2 py-0.5 rounded text-white">
                {devCode}
              </span>
            </div>
          )}

          {/* -------------------- SECTION 1: LOGIN -------------------- */}
          {mainMode === 'login' && (
            <>
              {/* Method 1: SMS OTP Login */}
              {loginMethod === 'otp' && (
                <div className="space-y-4">
                  {!otpSent ? (
                    <form onSubmit={handleSendOtp} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-2">
                          شماره موبایل
                        </label>
                        <div className="relative">
                          <Smartphone className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full pr-10 pl-4 py-3 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-white placeholder-slate-600 text-left font-mono tracking-wider"
                            placeholder="09123456789"
                            dir="ltr"
                          />
                        </div>
                        <span className="text-[11px] text-slate-400 mt-1.5 block leading-relaxed">
                          کد ورود یک‌بارمصرف ۵ رقمی به شماره شما ارسال می‌شود.
                        </span>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <span>در حال ارسال پیامک...</span>
                        ) : (
                          <>
                            <span>ارسال کد تأیید ورود</span>
                            <ArrowLeft className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                      <div className="flex items-center justify-between text-xs pb-1">
                        <span className="text-slate-400">
                          کد ارسال شده به <strong className="text-indigo-400 font-mono" dir="ltr">{phone}</strong>:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setOtpSent(false);
                            setOtpCode('');
                            setNeedProfile(false);
                            setError(null);
                          }}
                          className="text-indigo-400 hover:text-indigo-300 hover:underline font-semibold"
                        >
                          تغییر شماره
                        </button>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-2">
                          کد ۵ رقمی را وارد کنید
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={5}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          className="w-full py-3 text-center text-2xl font-bold tracking-[0.6em] bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-white font-mono placeholder-slate-700"
                          placeholder="•••••"
                          dir="ltr"
                        />
                      </div>

                      {needProfile && (
                        <div className="p-4 bg-slate-950/90 rounded-2xl border border-slate-800 space-y-3 pt-3">
                          <p className="text-xs font-bold text-indigo-400">تکمیل اطلاعات اولیه فروشگاه شما:</p>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-300 mb-1">نام و نام خانوادگی</label>
                            <div className="relative">
                              <User className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                              <input
                                type="text"
                                required
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full pr-9 pl-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
                                placeholder="علی محمدی"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-300 mb-1">نام آنلاین‌شاپ</label>
                            <div className="relative">
                              <Store className="absolute right-3 top-2.5 w-4 h-4 text-slate-500" />
                              <input
                                type="text"
                                required
                                value={workspaceName}
                                onChange={(e) => setWorkspaceName(e.target.value)}
                                className="w-full pr-9 pl-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
                                placeholder="بوتیک مد و استایل"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={loading || otpCode.length < 5}
                        className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <span>در حال بررسی کد...</span>
                        ) : (
                          <>
                            <span>{needProfile ? 'تکمیل ثبت‌نام و ورود' : 'تأیید و ورود به پنل'}</span>
                            <ArrowLeft className="w-4 h-4" />
                          </>
                        )}
                      </button>

                      <div className="text-center pt-1">
                        {countdown > 0 ? (
                          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
                            <Clock className="w-3.5 h-3.5" />
                            <span>ارسال مجدد کد تا {countdown} ثانیه دیگر</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSendOtp()}
                            className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline font-semibold"
                          >
                            ارسال مجدد پیامک کد تأیید
                          </button>
                        )}
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Method 2: Identifier (Phone / Email) & Password Login */}
              {loginMethod === 'password' && (
                <form onSubmit={handlePasswordLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-2">
                      شماره موبایل یا ایمیل
                    </label>
                    <div className="relative">
                      <Mail className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        className="w-full pr-10 pl-4 py-3 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-white placeholder-slate-600 text-left font-mono"
                        placeholder="09123456789 یا info@myshop.ir"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-2">رمز عبور</label>
                    <div className="relative">
                      <Lock className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pr-10 pl-4 py-3 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-white placeholder-slate-600"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <span>در حال ورود...</span>
                    ) : (
                      <>
                        <span>ورود به حساب کاربری</span>
                        <ArrowLeft className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </>
          )}

          {/* -------------------- SECTION 2: REGISTER -------------------- */}
          {mainMode === 'register' && (
            <>
              {/* Register Method: Direct with Password (Phone or Email) */}
              {registerMethod === 'password' && (
                <form onSubmit={handlePasswordRegister} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      نام و نام خانوادگی مدیر
                    </label>
                    <div className="relative">
                      <User className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full pr-10 pl-4 py-2.5 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white placeholder-slate-600"
                        placeholder="مثال: علی رضایی"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      نام آنلاین‌شاپ / فروشگاه
                    </label>
                    <div className="relative">
                      <Store className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        required
                        value={workspaceName}
                        onChange={(e) => setWorkspaceName(e.target.value)}
                        className="w-full pr-10 pl-4 py-2.5 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white placeholder-slate-600"
                        placeholder="مثال: بوتیک شیک‌پوشان"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      شماره موبایل یا ایمیل
                    </label>
                    <div className="relative">
                      <Mail className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        className="w-full pr-10 pl-4 py-2.5 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white placeholder-slate-600 text-left font-mono"
                        placeholder="09123456789 یا info@myshop.ir"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      رمز عبور انتخابی (حداقل ۶ کاراکتر)
                    </label>
                    <div className="relative">
                      <Lock className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pr-10 pl-4 py-2.5 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white placeholder-slate-600"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
                  >
                    {loading ? (
                      <span>در حال افتتاح فروشگاه...</span>
                    ) : (
                      <>
                        <span>افتتاح حساب و شروع تست ۱۴ روزه</span>
                        <ArrowLeft className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Register Method: SMS OTP */}
              {registerMethod === 'otp' && (
                <div className="space-y-4">
                  {!otpSent ? (
                    <form onSubmit={handleSendOtp} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5">نام و نام خانوادگی</label>
                        <div className="relative">
                          <User className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                          <input
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="w-full pr-10 pl-4 py-2.5 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white placeholder-slate-600"
                            placeholder="علی رضایی"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5">نام آنلاین‌شاپ</label>
                        <div className="relative">
                          <Store className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                          <input
                            type="text"
                            required
                            value={workspaceName}
                            onChange={(e) => setWorkspaceName(e.target.value)}
                            className="w-full pr-10 pl-4 py-2.5 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white placeholder-slate-600"
                            placeholder="بوتیک شیک‌پوشان"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5">شماره موبایل</label>
                        <div className="relative">
                          <Smartphone className="absolute right-3.5 top-3 w-4 h-4 text-slate-500" />
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full pr-10 pl-4 py-2.5 text-sm bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white placeholder-slate-600 text-left font-mono tracking-wider"
                            placeholder="09123456789"
                            dir="ltr"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
                      >
                        {loading ? (
                          <span>در حال ارسال کد...</span>
                        ) : (
                          <>
                            <span>دریافت کد پیامکی و ساخت فروشگاه</span>
                            <ArrowLeft className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-2">
                          کد ۵ رقمی ارسال شده به {phone}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={5}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          className="w-full py-3 text-center text-2xl font-bold tracking-[0.6em] bg-slate-950/80 border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white font-mono placeholder-slate-700"
                          placeholder="•••••"
                          dir="ltr"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading || otpCode.length < 5}
                        className="w-full py-3.5 px-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <span>در حال افتتاح آنلاین‌شاپ...</span>
                        ) : (
                          <>
                            <span>تأیید و ورود به پنل</span>
                            <ArrowLeft className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </>
          )}

          {/* Alternative Google Login Button */}
          <div className="pt-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => setGoogleModalOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-2.5 border border-slate-800"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{mainMode === 'login' ? 'ورود سریع با حساب Google' : 'ثبت‌نام سریع با حساب Google'}</span>
            </button>
          </div>

          {/* Security Badge */}
          <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>احراز هویت امن رمزنگاری‌شده</span>
            </span>
            {/* Subtle, unobtrusive admin quick-fill link */}
            <button
              type="button"
              onClick={handleQuickDemoLogin}
              className="text-[10px] text-slate-600 hover:text-slate-400 transition-colors"
            >
              اکانت دمو ادمین
            </button>
          </div>
        </div>

        {/* Footer Navigation Switcher */}
        <p className="text-center text-xs text-slate-400 mt-5 font-medium">
          {mainMode === 'login' ? (
            <>
              هنوز حساب آنلاین‌شاپ ندارید؟{' '}
              <button
                type="button"
                onClick={() => handleSwitchMode('register')}
                className="text-indigo-400 font-bold hover:text-indigo-300 hover:underline"
              >
                ثبت‌نام و افتتاح فروشگاه جدید (۱۴ روز رایگان)
              </button>
            </>
          ) : (
            <>
              قبلاً ثبت‌نام کرده‌اید؟{' '}
              <button
                type="button"
                onClick={() => handleSwitchMode('login')}
                className="text-indigo-400 font-bold hover:text-indigo-300 hover:underline"
              >
                ورود به حساب کاربری
              </button>
            </>
          )}
        </p>
      </div>

      {/* Google Account Modal */}
      {googleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200" dir="rtl">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-sm w-full space-y-6 shadow-2xl relative">
            <button
              onClick={() => setGoogleModalOpen(false)}
              className="absolute top-4 left-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            >
              ✕
            </button>

            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white shadow-md p-2 mx-auto">
                <svg className="w-8 h-8" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
              <h2 className="text-lg font-black text-white">
                {mainMode === 'login' ? 'ورود با حساب گوگل (Google)' : 'ثبت‌نام با حساب گوگل (Google)'}
              </h2>
              <p className="text-xs text-slate-400">آدرس جیمیل خود را برای ورود سریع وارد نمایید</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">آدرس جیمیل شما</label>
                <input
                  type="email"
                  value={customGoogleEmail}
                  onChange={(e) => setCustomGoogleEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  dir="ltr"
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">نام شما (اختیاری)</label>
                <input
                  type="text"
                  value={customGoogleName}
                  onChange={(e) => setCustomGoogleName(e.target.value)}
                  placeholder="علی محمدی"
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <button
                type="button"
                disabled={!customGoogleEmail.includes('@') || loading}
                onClick={() => handleGoogleAuth(customGoogleEmail, customGoogleName)}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-200 text-slate-900 font-bold text-xs disabled:opacity-40 transition-all shadow-md"
              >
                {mainMode === 'login' ? 'ورود فوری با این جیمیل' : 'ساخت فروشگاه با این جیمیل'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
