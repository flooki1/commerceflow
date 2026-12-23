import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../../api/settings';
import { PageHeader } from '../../components/shared/PageHeader';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import {
  Store,
  Instagram,
  Users,
  CheckCircle2,
  XCircle,
  Save,
  Link as LinkIcon,
  Unlink,
  Sparkles,
  Send,
  Zap,
  Clock,
  ExternalLink,
  HelpCircle,
  X,
  ChevronRight,
  Key,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  Lock,
  LogIn,
  Smartphone,
  Mail,
  CreditCard,
  Phone,
  Trash2,
  AlertTriangle,
  Bot,
  MessageSquare,
  ShoppingBag,
  Radio,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [storeName, setStoreName] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Purge & Live Mode State
  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [purgeNewStoreName, setPurgeNewStoreName] = useState('');
  const [purgeKeepProducts, setPurgeKeepProducts] = useState(false);
  const [purgeResult, setPurgeResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Instagram Settings State
  const [igUsername, setIgUsername] = useState('');
  const [autoReplyComments, setAutoReplyComments] = useState(true);
  const [autoOrderLink, setAutoOrderLink] = useState(true);
  const [delaySeconds, setDelaySeconds] = useState(2);
  const [igSaveSuccess, setIgSaveSuccess] = useState(false);

  // Connection Method Tab (Meta Graph API vs Direct Session)
  const [connectionTab, setConnectionTab] = useState<'meta' | 'direct'>('meta');

  // Meta Graph API State
  const [accessToken, setAccessToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [instagramAccountId, setInstagramAccountId] = useState('');
  const [tokenVerifyResult, setTokenVerifyResult] = useState<{ type: 'success' | 'error'; message: string; data?: any } | null>(null);
  const [syncResult, setSyncResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Direct Account Login State
  const [directLoginType, setDirectLoginType] = useState<'session' | 'password'>('session');
  const [directPassword, setDirectPassword] = useState('');
  const [directSessionId, setDirectSessionId] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [directLoginResult, setDirectLoginResult] = useState<{ type: 'success' | 'error'; message: string; data?: any } | null>(null);
  const [directSyncResult, setDirectSyncResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Gateways & Integrations State
  const [gatewayTab, setGatewayTab] = useState<'sms' | 'email' | 'payment'>('sms');
  // SMS
  const [smsProvider, setSmsProvider] = useState('kavenegar');
  const [smsApiKey, setSmsApiKey] = useState('');
  const [smsUsername, setSmsUsername] = useState('');
  const [smsPassword, setSmsPassword] = useState('');
  const [smsSenderNumber, setSmsSenderNumber] = useState('');
  const [smsPattern, setSmsPattern] = useState('commerceflow-otp');
  const [smsTrackingPattern, setSmsTrackingPattern] = useState('post-tracking');
  const [smsCartPattern, setSmsCartPattern] = useState('cart-recovery');
  const [showSmsGuide, setShowSmsGuide] = useState(false);
  const [testSmsPhone, setTestSmsPhone] = useState('');
  const [smsTestResult, setSmsTestResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Email / Gmail
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [emailHost, setEmailHost] = useState('smtp.gmail.com');
  const [emailPort, setEmailPort] = useState(587);
  const [emailUser, setEmailUser] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailSenderName, setEmailSenderName] = useState('');
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [emailTestResult, setEmailTestResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Payment Gateway
  const [paymentProvider, setPaymentProvider] = useState('zarinpal');
  const [paymentMerchantId, setPaymentMerchantId] = useState('');
  const [paymentSandbox, setPaymentSandbox] = useState(true);
  const [paymentTestResult, setPaymentTestResult] = useState<{ type: 'success' | 'error'; message: string; data?: any } | null>(null);
  const [gatewaysSaveSuccess, setGatewaysSaveSuccess] = useState(false);

  // Live Simulation Test State
  const [simComment, setSimComment] = useState('سلام قیمت این کار چنده؟ سایز ۳۸ دارید؟');
  const [simResult, setSimResult] = useState<any | null>(null);
  const [connectResult, setConnectResult] = useState<{ type: 'success' | 'error'; message: string; notice?: string } | null>(null);

  // Telegram Settings State
  const [tgTab, setTgTab] = useState<'bot' | 'userbot' | 'simulator'>('bot');
  const [tgBotEnabled, setTgBotEnabled] = useState(true);
  const [tgBotToken, setTgBotToken] = useState('');
  const [tgBotUsername, setTgBotUsername] = useState('');
  const [tgBotTitle, setTgBotTitle] = useState('');
  const [tgWelcomeMessage, setTgWelcomeMessage] = useState('');
  const [tgCatalogEnabled, setTgCatalogEnabled] = useState(true);
  const [tgTrackingEnabled, setTgTrackingEnabled] = useState(true);
  const [tgShowToken, setTgShowToken] = useState(false);

  // Userbot State
  const [tgUserbotEnabled, setTgUserbotEnabled] = useState(false);
  const [tgUserbotPhone, setTgUserbotPhone] = useState('');
  const [tgUserbotConnected, setTgUserbotConnected] = useState(false);
  const [tgUserbotAutoReply, setTgUserbotAutoReply] = useState(true);
  const [tgUserbotWelcomeMessage, setTgUserbotWelcomeMessage] = useState('');
  const [tgUserbotCode, setTgUserbotCode] = useState('');
  const [tgUserbotCodeRequested, setTgUserbotCodeRequested] = useState(false);

  // Status & Feedback State
  const [tgVerifyResult, setTgVerifyResult] = useState<{ type: 'success' | 'error'; message: string; bot_info?: any } | null>(null);
  const [tgWebhookResult, setTgWebhookResult] = useState<{ type: 'success' | 'error'; message: string; webhook_url?: string } | null>(null);
  const [tgUserbotLoginResult, setTgUserbotLoginResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [tgUserbotVerifyResult, setTgUserbotVerifyResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [tgSaveSuccess, setTgSaveSuccess] = useState(false);

  // Live Telegram Interactive Simulator State
  const [simTgAction, setSimTgAction] = useState<string>('command_start');
  const [simTgCallbackData, setSimTgCallbackData] = useState<string>('');
  const [simTgResult, setSimTgResult] = useState<any | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await settingsApi.get();
      setStoreName(res.data.workspace.name);
      setIgUsername(res.data.workspace.instagram_username || '');
      const cfg = res.data.workspace.instagram_config || {};
      setAutoReplyComments(cfg.auto_reply_comments ?? true);
      setAutoOrderLink(cfg.auto_order_link ?? true);
      setDelaySeconds(cfg.delay_seconds ?? 2);
      setAccessToken(cfg.access_token || '');
      setInstagramAccountId(cfg.instagram_account_id || '');
      if (cfg.connection_method === 'direct_login') {
        setConnectionTab('direct');
      }
      if (cfg.direct_session_id) {
        setDirectSessionId(cfg.direct_session_id);
      }
      return res.data;
    },
  });

  // Fetch gateways settings
  const { data: gatewaysData } = useQuery({
    queryKey: ['gatewaysSettings'],
    queryFn: async () => {
      const res = await settingsApi.getGateways();
      const g = res.data;
      if (g.sms) {
        setSmsProvider(g.sms.provider || 'kavenegar');
        setSmsApiKey(g.sms.api_key || '');
        setSmsUsername(g.sms.username || '');
        setSmsPassword(g.sms.password || '');
        setSmsSenderNumber(g.sms.sender_number || '');
        setSmsPattern(g.sms.pattern || 'commerceflow-otp');
        setSmsTrackingPattern(g.sms.tracking_pattern || 'post-tracking');
        setSmsCartPattern(g.sms.cart_pattern || 'cart-recovery');
      }
      if (g.email) {
        setEmailEnabled(g.email.enabled ?? false);
        setEmailHost(g.email.smtp_host || 'smtp.gmail.com');
        setEmailPort(g.email.smtp_port || 587);
        setEmailUser(g.email.smtp_user || '');
        setEmailPassword(g.email.smtp_password || '');
        setEmailSenderName(g.email.sender_name || '');
      }
      if (g.payment) {
        setPaymentProvider(g.payment.provider || 'zarinpal');
        setPaymentMerchantId(g.payment.merchant_id || '');
        setPaymentSandbox(g.payment.sandbox ?? true);
      }
      return g;
    },
  });

  // Fetch Telegram Config
  const { data: telegramData } = useQuery({
    queryKey: ['telegramSettings'],
    queryFn: async () => {
      const res = await settingsApi.getTelegramConfig();
      const cfg = res.data?.config || {};
      setTgBotEnabled(cfg.bot_enabled ?? true);
      setTgBotToken(cfg.bot_token || '');
      setTgBotUsername(cfg.bot_username || '');
      setTgBotTitle(cfg.bot_title || '');
      setTgWelcomeMessage(cfg.welcome_message || '');
      setTgCatalogEnabled(cfg.catalog_enabled ?? true);
      setTgTrackingEnabled(cfg.order_tracking_enabled ?? true);

      setTgUserbotEnabled(cfg.userbot_enabled ?? false);
      setTgUserbotPhone(cfg.userbot_phone || '');
      setTgUserbotConnected(cfg.userbot_connected ?? false);
      setTgUserbotAutoReply(cfg.userbot_auto_reply ?? true);
      setTgUserbotWelcomeMessage(cfg.userbot_welcome_message || '');
      return cfg;
    },
  });

  const saveTelegramMutation = useMutation({
    mutationFn: async () => {
      return settingsApi.updateTelegramConfig({
        bot_enabled: tgBotEnabled,
        bot_token: tgBotToken,
        bot_username: tgBotUsername,
        bot_title: tgBotTitle,
        welcome_message: tgWelcomeMessage,
        catalog_enabled: tgCatalogEnabled,
        order_tracking_enabled: tgTrackingEnabled,
        userbot_enabled: tgUserbotEnabled,
        userbot_phone: tgUserbotPhone,
        userbot_auto_reply: tgUserbotAutoReply,
        userbot_welcome_message: tgUserbotWelcomeMessage,
      });
    },
    onSuccess: () => {
      setTgSaveSuccess(true);
      setTimeout(() => setTgSaveSuccess(false), 3500);
      queryClient.invalidateQueries({ queryKey: ['telegramSettings'] });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  const verifyTelegramBotMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.verifyTelegramBot({ bot_token: tgBotToken });
      return res.data;
    },
    onSuccess: (data) => {
      if (data.valid) {
        setTgVerifyResult({
          type: 'success',
          message: data.message || `ربات @${data.bot_info?.username} با موفقیت تایید و متصل شد!`,
          bot_info: data.bot_info,
        });
        if (data.bot_info?.username) setTgBotUsername(data.bot_info.username);
        if (data.bot_info?.first_name) setTgBotTitle(data.bot_info.first_name);
        setTgBotEnabled(true);
        queryClient.invalidateQueries({ queryKey: ['telegramSettings'] });
      } else {
        setTgVerifyResult({
          type: 'error',
          message: data.message || 'توکن وارد شده نامعتبر است.',
        });
      }
    },
    onError: (err: any) => {
      setTgVerifyResult({
        type: 'error',
        message: err?.response?.data?.detail || 'خطا در برقراری ارتباط با سرورهای تلگرام',
      });
    },
  });

  const setupTelegramWebhookMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.setupTelegramWebhook();
      return res.data;
    },
    onSuccess: (data) => {
      setTgWebhookResult({
        type: data.success ? 'success' : 'error',
        message: data.message || (data.success ? 'وب‌هوک با موفقیت روی سرورهای تلگرام فعال شد.' : 'خطا در ثبت وب‌هوک'),
        webhook_url: data.webhook_url,
      });
    },
    onError: (err: any) => {
      setTgWebhookResult({
        type: 'error',
        message: err?.response?.data?.detail || 'خطا در ثبت وب‌هوک تلگرام',
      });
    },
  });

  const simulateTgMutation = useMutation({
    mutationFn: async (params?: { event_type?: string; callback_data?: string }) => {
      const event_type = params?.event_type || simTgAction;
      const callback_data = params?.callback_data || simTgCallbackData;
      const res = await settingsApi.simulateTelegramEvent({
        event_type,
        callback_data: callback_data || undefined,
        username: 'telegram_buyer',
        first_name: 'رضا',
      });
      return res.data;
    },
    onSuccess: (data) => {
      setSimTgResult(data);
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const userbotLoginMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.loginUserbot({ phone: tgUserbotPhone });
      return res.data;
    },
    onSuccess: (data) => {
      setTgUserbotLoginResult({
        type: data.success ? 'success' : 'error',
        message: data.message,
      });
      if (data.success) {
        setTgUserbotCodeRequested(true);
      }
    },
    onError: (err: any) => {
      setTgUserbotLoginResult({
        type: 'error',
        message: err?.response?.data?.detail || 'خطا در ارسال کد تایید به تلگرام',
      });
    },
  });

  const userbotVerifyMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.verifyUserbot({
        phone: tgUserbotPhone,
        code: tgUserbotCode,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setTgUserbotVerifyResult({
        type: data.success ? 'success' : 'error',
        message: data.message,
      });
      if (data.success) {
        setTgUserbotConnected(true);
        setTgUserbotEnabled(true);
        queryClient.invalidateQueries({ queryKey: ['telegramSettings'] });
      }
    },
    onError: (err: any) => {
      setTgUserbotVerifyResult({
        type: 'error',
        message: err?.response?.data?.detail || 'کد وارد شده صحیح نمی‌باشد.',
      });
    },
  });

  const saveGatewaysMutation = useMutation({
    mutationFn: async () => {
      return settingsApi.updateGateways({
        sms: {
          provider: smsProvider,
          api_key: smsApiKey,
          username: smsUsername,
          password: smsPassword,
          sender_number: smsSenderNumber,
          pattern: smsPattern,
          tracking_pattern: smsTrackingPattern,
          cart_pattern: smsCartPattern,
        },
        email: {
          enabled: emailEnabled,
          smtp_host: emailHost,
          smtp_port: emailPort,
          smtp_user: emailUser,
          smtp_password: emailPassword,
          sender_name: emailSenderName,
        },
        payment: {
          provider: paymentProvider,
          merchant_id: paymentMerchantId,
          sandbox: paymentSandbox,
        },
      });
    },
    onSuccess: () => {
      setGatewaysSaveSuccess(true);
      setTimeout(() => setGatewaysSaveSuccess(false), 3500);
      queryClient.invalidateQueries({ queryKey: ['gatewaysSettings'] });
    },
  });

  const testSmsMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.testSms(testSmsPhone);
      return res.data;
    },
    onSuccess: (data) => {
      setSmsTestResult({
        type: data.success ? 'success' : 'error',
        message: data.message,
      });
    },
    onError: (err: any) => {
      setSmsTestResult({
        type: 'error',
        message: err?.response?.data?.detail || 'خطا در برقراری ارتباط با سامانه پیامکی',
      });
    },
  });

  const testEmailMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.testEmail(testEmailAddress);
      return res.data;
    },
    onSuccess: (data) => {
      setEmailTestResult({
        type: data.success ? 'success' : 'error',
        message: data.message,
      });
    },
    onError: (err: any) => {
      setEmailTestResult({
        type: 'error',
        message: err?.response?.data?.detail || 'خطا در اتصال به سرور جیمیل',
      });
    },
  });

  const testPaymentMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.testPayment(10000);
      return res.data;
    },
    onSuccess: (data) => {
      setPaymentTestResult({
        type: data.success ? 'success' : 'error',
        message: data.success
          ? `اتصال به درگاه موفق بود. شناسه پرداخت: ${data.authority}`
          : (data.error || 'خطا در اتصال به درگاه'),
        data,
      });
    },
    onError: (err: any) => {
      setPaymentTestResult({
        type: 'error',
        message: err?.response?.data?.detail || 'خطا در ارتباط با درگاه پرداخت',
      });
    },
  });

  const updateStoreMutation = useMutation({
    mutationFn: async () => {
      return settingsApi.updateWorkspace({ name: storeName });
    },
    onSuccess: () => {
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  const verifyTokenMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.verifyInstagramToken({
        access_token: accessToken,
        instagram_account_id: instagramAccountId || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setTokenVerifyResult({
        type: 'success',
        message: data.message || 'توکن اینستاگرام با موفقیت تأیید شد و پیج متصل گردید.',
        data,
      });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      queryClient.invalidateQueries({ queryKey: ['comments'] });
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail || 'خطا در اعتبارسنجی توکن با سرورهای Meta';
      setTokenVerifyResult({
        type: 'error',
        message: detail,
      });
    },
  });

  const syncCommentsMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.syncLiveComments();
      return res.data;
    },
    onSuccess: (data) => {
      setSyncResult({
        type: 'success',
        message: data.message || `همگام‌سازی موفق: ${data.synced_count || 0} کامنت جدید دریافت شد.`,
      });
      queryClient.invalidateQueries({ queryKey: ['comments'] });
      setTimeout(() => setSyncResult(null), 5000);
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail || 'خطا در همگام‌سازی کامنت‌ها از Instagram API';
      setSyncResult({
        type: 'error',
        message: detail,
      });
    },
  });

  const directLoginMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.directLogin({
        username: igUsername,
        password: directLoginType === 'password' ? directPassword : undefined,
        session_id: directLoginType === 'session' ? directSessionId : undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setDirectLoginResult({
        type: 'success',
        message: data.message || `پیج @${igUsername} با موفقیت متصل شد.`,
        data: data.account,
      });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      queryClient.invalidateQueries({ queryKey: ['comments'] });
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail || 'خطا در اتصال مستقیم به اکانت اینستاگرام';
      setDirectLoginResult({ type: 'error', message: detail });
    },
  });

  const directSyncMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.syncDirectComments();
      return res.data;
    },
    onSuccess: (data) => {
      setDirectSyncResult({
        type: 'success',
        message: data.message || `همگام‌سازی مستقیم موفق: ${data.imported_count || 0} کامنت جدید دریافت شد.`,
      });
      queryClient.invalidateQueries({ queryKey: ['comments'] });
      setTimeout(() => setDirectSyncResult(null), 5000);
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail || 'خطا در همگام‌سازی کامنت‌ها از پیج مستقیم';
      setDirectSyncResult({ type: 'error', message: detail });
    },
  });

  const igSaveMutation = useMutation({
    mutationFn: async () => {
      return settingsApi.updateInstagram({
        username: igUsername,
        auto_reply_comments: autoReplyComments,
        auto_order_link: autoOrderLink,
        delay_seconds: delaySeconds,
        access_token: accessToken || undefined,
        instagram_account_id: instagramAccountId || undefined,
      });
    },
    onSuccess: () => {
      setIgSaveSuccess(true);
      setTimeout(() => setIgSaveSuccess(false), 3000);
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  const igToggleMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.toggleInstagram();
      return res.data;
    },
    onSuccess: (data) => {
      setConnectResult({
        type: 'success',
        message: data.message || (data.connected ? 'پیج متصل شد.' : 'اتصال قطع شد.'),
        notice: data.notice,
      });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail || 'خطا در اتصال به اینستاگرام';
      setConnectResult({ type: 'error', message: detail });
    },
  });

  const simulateMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.simulateInstagramEvent({
        username: 'buyer_test_user',
        comment_text: simComment,
        post_title: 'پست جدید کت پاییزه',
      });
      return res.data;
    },
    onSuccess: (data) => {
      setSimResult(data);
      queryClient.invalidateQueries({ queryKey: ['comments'] });
    },
  });

  const purgeMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.purgeDemoData({
        new_store_name: purgeNewStoreName.trim() || undefined,
        keep_products: purgeKeepProducts,
      });
      return res.data;
    },
    onSuccess: (resData) => {
      setPurgeResult({
        type: 'success',
        message: resData.message || 'فروشگاه با موفقیت از حالت دمو خارج شد و تمام داده‌های تستی پاکسازی شدند.',
      });
      if (resData.workspace_name) {
        setStoreName(resData.workspace_name);
      }
      setShowPurgeModal(false);
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['comments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail || 'خطا در خروج از حالت دمو و پاکسازی داده‌ها';
      setPurgeResult({ type: 'error', message: detail });
    },
  });

  if (isLoading) {
    return <LoadingSkeleton rows={5} />;
  }

  const workspace = data?.workspace;
  const team = data?.team || [];

  return (
    <div className="space-y-6 pb-16 max-w-4xl" dir="rtl">
      <PageHeader
        title="تنظیمات فروشگاه و یکپارچه‌سازی اینستاگرام"
        subtitle="پیکربندی هویت فروشگاه، اتصال پیج رسمی، قوانین پاسخگویی خودکار و اعضای تیم"
      />

      {/* Demo Status & Exit Demo Section */}
      <div
        className={`p-6 rounded-3xl border shadow-sm transition-all ${
          workspace?.settings?.is_demo === false
            ? 'bg-gradient-to-r from-emerald-50/70 to-teal-50/70 border-emerald-200'
            : 'bg-gradient-to-r from-amber-50/80 to-orange-50/80 border-amber-200'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                workspace?.settings?.is_demo === false
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200'
                  : 'bg-amber-500 text-white shadow-md shadow-amber-200'
              }`}
            >
              {workspace?.settings?.is_demo === false ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-sm text-slate-900">
                  {workspace?.settings?.is_demo === false
                    ? 'وضعیت فروشگاه: فعال و عملیاتی (آماده فروش واقعی)'
                    : 'وضعیت فروشگاه: حالت نمایشی (دمو)'}
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                    workspace?.settings?.is_demo === false
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-200 text-amber-900'
                  }`}
                >
                  {workspace?.settings?.is_demo === false ? 'PRODUCTION' : 'DEMO MODE'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {workspace?.settings?.is_demo === false
                  ? 'این فروشگاه از حالت آزمایشی خارج شده و داده‌های تستی پاکسازی شده‌اند. کلیه سفارش‌ها و مشتریان ثبت‌شده واقعی خواهند بود.'
                  : 'در حال حاضر سفارش‌ها، مشتریان و تعاملات نمونه در دیتابیس وجود دارند. برای شروع به کار واقعی، دکمه زیر را بزنید تا داده‌های ماک پاک شده و فروشگاه صفر کیلومتر شود.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setPurgeNewStoreName(storeName || workspace?.name || '');
              setShowPurgeModal(true);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
              workspace?.settings?.is_demo === false
                ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs'
                : 'bg-gradient-to-r from-rose-600 to-amber-600 hover:opacity-90 text-white shadow-md shadow-rose-200'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            <span>
              {workspace?.settings?.is_demo === false
                ? 'تنظیم مجدد و پاکسازی داده‌ها'
                : 'خروج از دمو و پاکسازی داده‌های تستی'}
            </span>
          </button>
        </div>

        {purgeResult && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs flex items-center gap-2 ${
              purgeResult.type === 'success'
                ? 'bg-emerald-100/80 text-emerald-800 border border-emerald-300'
                : 'bg-rose-100/80 text-rose-800 border border-rose-300'
            }`}
          >
            {purgeResult.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{purgeResult.message}</span>
          </div>
        )}
      </div>

      {/* Purge / Exit Demo Confirmation Modal */}
      {showPurgeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 w-full max-w-md p-6 sm:p-7 shadow-2xl relative">
            <button
              onClick={() => setShowPurgeModal(false)}
              className="absolute top-5 left-5 p-1.5 rounded-xl bg-slate-100 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">خروج کامل از حالت دمو و پاکسازی</h3>
                <p className="text-xs text-slate-400">آماده‌سازی آنلاین‌شاپ برای ثبت سفارش‌های واقعی</p>
              </div>
            </div>

            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl mb-4 space-y-1.5 leading-relaxed">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>توجه و هشدار مهم:</span>
              </p>
              <p>
                با تایید این مرحله، کلیه ۱۰۰ سفارش تستی، تراکنش‌ها، مشتریان ماک، پیام‌ها و کامنت‌های پیش‌فرض به‌طور کامل حذف خواهند شد تا جدول‌ها و داشبوردها برای کار واقعی صفر شوند.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">نام رسمی فروشگاه شما</label>
                <input
                  type="text"
                  value={purgeNewStoreName}
                  onChange={(e) => setPurgeNewStoreName(e.target.value)}
                  placeholder="مثلاً: آنلاین شاپ من"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 focus:bg-white text-slate-800"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100/60 transition-colors">
                <input
                  type="checkbox"
                  checked={purgeKeepProducts}
                  onChange={(e) => setPurgeKeepProducts(e.target.checked)}
                  className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <div>
                  <span className="font-bold text-slate-800 block">محصولات نمونه حفظ شوند</span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    در صورت عدم انتخاب، محصولات تستی نیز حذف شده و کاتالوگ برای تعریف محصولات واقعی خالی می‌شود.
                  </span>
                </div>
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowPurgeModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => purgeMutation.mutate()}
                disabled={purgeMutation.isPending}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50 shadow-md shadow-rose-200"
              >
                {purgeMutation.isPending ? (
                  <span>در حال پاکسازی...</span>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>تایید، خروج از دمو و پاکسازی</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. General Store Profile */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Store className="w-5 h-5 text-indigo-600" />
          <h2 className="font-bold text-sm text-slate-900">مشخصات عمومی فروشگاه</h2>
        </div>

        {saveSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>اطلاعات فروشگاه با موفقیت ذخیره شد.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">نام فروشگاه *</label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 focus:bg-white transition-all text-slate-800"
            />
          </div>
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">شناسه یکتای فروشگاه (Slug)</label>
            <input
              type="text"
              disabled
              value={workspace?.slug || 'demo'}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-slate-100 text-slate-500 font-mono"
              dir="ltr"
            />
          </div>
        </div>

        <button
          onClick={() => updateStoreMutation.mutate()}
          disabled={updateStoreMutation.isPending || !storeName}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50 shadow-xs"
        >
          <Save className="w-4 h-4" />
          <span>{updateStoreMutation.isPending ? 'در حال ذخیره...' : 'ذخیره مشخصات'}</span>
        </button>
      </div>

      {/* 2. Instagram Graph API & Automation Configuration */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center font-bold">
              <Instagram className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900">اتصال به اینستاگرام (Instagram Graph API)</h2>
              <p className="text-[11px] text-slate-400">تنظیمات وب‌هوک و دریافت خودکار کامنت‌ها و دایرکت‌های پیج</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5 transition-colors border border-slate-200"
            >
              <HelpCircle className="w-4 h-4 text-indigo-600" />
              <span>راهنمای ۳ مرحله‌ای اتصال پیج</span>
            </button>

            <button
              onClick={() => igToggleMutation.mutate()}
              disabled={igToggleMutation.isPending}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                workspace?.instagram_connected
                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                  : 'bg-gradient-to-r from-pink-500 to-indigo-600 text-white hover:opacity-90 shadow-sm shadow-pink-500/20'
              }`}
            >
              {workspace?.instagram_connected ? (
                <>
                  <Unlink className="w-4 h-4" />
                  <span>قطع اتصال پیج</span>
                </>
              ) : (
                <>
                  <LinkIcon className="w-4 h-4" />
                  <span>اتصال پیج اینستاگرام</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Modal: Step by Step Connection Guide */}
        {showGuideModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl border border-slate-200 w-full max-w-lg p-6 sm:p-8 shadow-2xl relative">
              <button
                onClick={() => setShowGuideModal(false)}
                className="absolute top-5 left-5 p-1.5 rounded-xl bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center">
                  <Instagram className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">چگونه پیج اینستاگرام خود را متصل کنیم؟</h3>
                  <p className="text-xs text-slate-500">راهنمای تصویری و ۳ مرحله‌ای اتصال به اتوماسیون CommerceFlow</p>
                </div>
              </div>

              <div className="space-y-4 text-xs text-slate-700 leading-relaxed mb-6">
                {/* Step 1 */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">۱</span>
                    <span>تبدیل پیج به Professional یا Business:</span>
                  </div>
                  <p className="text-slate-600 pr-7">
                    در اپلیکیشن اینستاگرام وارد پروفایل شده، به بخش <strong>Settings and privacy</strong> رفته، گزینه <strong>Account type and tools</strong> را بزنید و سپس <strong>Switch to professional account</strong> را انتخاب کنید (این کار کاملاً رایگان است).
                  </p>
                </div>

                {/* Step 2 */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">۲</span>
                    <span>اتصال پیج اینستاگرام به یک صفحه فیس‌بوک:</span>
                  </div>
                  <p className="text-slate-600 pr-7">
                    در تنظیمات پروفایل اینستاگرام روی <strong>Edit Profile</strong> و سپس <strong>Page</strong> بزنید و به یک Facebook Page ساده متصل شوید (شرکت متا برای وب‌هوک و ارسال دایرکت خودکار به این مورد نیاز دارد).
                  </p>
                </div>

                {/* Step 3 */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">۳</span>
                    <span>فعال‌سازی دسترسی خودکار به دایرکت‌ها:</span>
                  </div>
                  <p className="text-slate-600 pr-7">
                    در اینستاگرام به مسیر <strong>Settings → Messages and story replies → Message controls → Connected tools</strong> رفته و کلید <strong>Allow access to messages</strong> را روشن (ON) کنید.
                  </p>
                </div>

                {/* Final Step */}
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <p className="text-[11px] font-semibold">
                    حالا کافیست آیدی پیج خود را در کادر زیر وارد کرده و دکمه «اتصال پیج اینستاگرام» را بزنید!
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowGuideModal(false)}
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm"
              >
                متوجه شدم، رفتن به تنظیمات پیج
              </button>
            </div>
          </div>
        )}

        {/* Connection Result Feedback */}
        {connectResult && (
          <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
            connectResult.type === 'success'
              ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800'
              : 'bg-rose-50/60 border-rose-200 text-rose-800'
          }`}>
            <div className="flex-1 text-xs space-y-1">
              <p className="font-bold">{connectResult.message}</p>
              {connectResult.notice && (
                <p className="text-[11px] opacity-80 leading-relaxed">{connectResult.notice}</p>
              )}
            </div>
            <button
              onClick={() => setConnectResult(null)}
              className="text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Connection Status Banner */}
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
          workspace?.instagram_connected
            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800'
            : 'bg-amber-50/60 border-amber-200 text-amber-800'
        }`}>
          <div className="flex items-center gap-3">
            {workspace?.instagram_connected ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-amber-600 shrink-0" />
            )}
            <div className="text-xs">
              <p className="font-bold">
                {workspace?.instagram_connected
                  ? `پیج اینستاگرام @${workspace?.instagram_username || igUsername} متصل و فعال است.`
                  : 'اتصال پیج برقرار نیست — نام کاربری را وارد و ذخیره کرده، سپس دکمه «اتصال پیج» را بزنید.'}
              </p>
              <p className="text-[11px] opacity-80 mt-0.5">
                {workspace?.instagram_connected
                  ? (workspace?.instagram_config?.token_verified || accessToken
                      ? 'اتصال رسمی برقرار است؛ دریافت رویدادها و ارسال خودکار دایرکت فعال می‌باشد.'
                      : 'پیج متصل است. جهت دریافت آنی و ارسال دایرکت توسط اینستاگرام، توکن یا وب‌هوک را در بخش زیر فعال کنید.')
                  : 'مراحل اتصال: ۱. وارد کردن نام کاربری → ۲. ذخیره تنظیمات → ۳. زدن دکمه «اتصال پیج»'}
              </p>
            </div>
          </div>
        </div>

        {igSaveSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>تنظیمات اینستاگرام با موفقیت به‌روزرسانی شد.</span>
          </div>
        )}

        {/* Instagram Account Parameters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">نام کاربری پیج اینستاگرام</label>
            <div className="relative">
              <Instagram className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={igUsername}
                onChange={(e) => setIgUsername(e.target.value)}
                className="w-full pr-10 pl-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 focus:bg-white text-slate-800 font-mono"
                placeholder="boutique_shik"
                dir="ltr"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1.5">تأخیر انسانی پاسخگویی (ثانیه)</label>
            <div className="relative">
              <Clock className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="number"
                min={1}
                max={10}
                value={delaySeconds}
                onChange={(e) => setDelaySeconds(Number(e.target.value))}
                className="w-full pr-10 pl-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50 focus:bg-white text-slate-800"
              />
            </div>
            <span className="text-[10px] text-slate-400 mt-1 block">جهت جلوگیری از الگوریتم اسپم اینستاگرام</span>
          </div>
        </div>

        {/* Method Switcher Header */}
        <div className="bg-slate-100 p-1 rounded-2xl flex flex-col sm:flex-row gap-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setConnectionTab('meta')}
            className={`flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition-all ${
              connectionTab === 'meta'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Key className="w-4 h-4 text-indigo-600" />
            <span>روش اول: اتصال رسمی Meta Graph API (با وب‌هوک و فیسبوک)</span>
          </button>

          <button
            type="button"
            onClick={() => setConnectionTab('direct')}
            className={`flex-1 py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition-all ${
              connectionTab === 'direct'
                ? 'bg-white text-pink-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Instagram className="w-4 h-4 text-pink-600" />
            <span>روش دوم: اتصال مستقیم اکانت اینستاگرام (با Session ID یا رمز عبور)</span>
          </button>
        </div>

        {/* Tab 1: Meta Graph API & Access Token Section */}
        {connectionTab === 'meta' && (
          <div className="p-5 bg-gradient-to-br from-slate-50 to-indigo-50/40 rounded-2xl border border-indigo-100/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-indigo-100/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-slate-900 flex items-center gap-2">
                    <span>توکن دسترسی و یکپارچه‌سازی Meta Graph API</span>
                    {workspace?.instagram_config?.token_verified && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        توکن تأیید شده
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-slate-500">برای دریافت لحظه‌ای کامنت‌ها و ارسال واقعی دایرکت از طریق سرورهای رسمی متا</p>
                </div>
              </div>

              {/* Sync Live Comments Button if connected */}
              <button
                type="button"
                onClick={() => syncCommentsMutation.mutate()}
                disabled={syncCommentsMutation.isPending || !workspace?.instagram_connected}
                className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-indigo-200 text-indigo-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50"
                title="دریافت زنده کامنت‌ها از Instagram Graph API"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncCommentsMutation.isPending ? 'animate-spin' : ''}`} />
                <span>{syncCommentsMutation.isPending ? 'در حال همگام‌سازی...' : 'همگام‌سازی زنده کامنت‌ها'}</span>
              </button>
            </div>

            {tokenVerifyResult && (
              <div className={`p-3 rounded-xl text-xs border flex items-start gap-2 ${
                tokenVerifyResult.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {tokenVerifyResult.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                )}
                <div className="flex-1 space-y-1">
                  <p className="font-bold">{tokenVerifyResult.message}</p>
                  {tokenVerifyResult.data?.primary_instagram && (
                    <p className="text-[11px] font-mono text-emerald-700">
                      پیج متصل: @{tokenVerifyResult.data.primary_instagram.username} (ID: {tokenVerifyResult.data.primary_instagram.id})
                    </p>
                  )}
                </div>
                <button onClick={() => setTokenVerifyResult(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {syncResult && (
              <div className={`p-3 rounded-xl text-xs border flex items-center justify-between ${
                syncResult.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold">{syncResult.message}</span>
                </div>
                <button onClick={() => setSyncResult(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-slate-700 font-semibold mb-1">
                  Meta Graph API User / Page Access Token
                </label>
                <div className="relative">
                  <input
                    type={showToken ? 'text' : 'password'}
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    placeholder="EAA..."
                    dir="ltr"
                    className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken(!showToken)}
                    className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">توکن بلندمدت (Page Access Token) دریافت شده از Meta Developer Portal</span>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Instagram Business Account ID (اختیاری)
                </label>
                <input
                  type="text"
                  value={instagramAccountId}
                  onChange={(e) => setInstagramAccountId(e.target.value)}
                  placeholder="178414..."
                  dir="ltr"
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono text-xs text-slate-800"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">در صورت خالی بودن، به صورت خودکار از توکن استخراج می‌شود.</span>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => verifyTokenMutation.mutate()}
                  disabled={verifyTokenMutation.isPending || !accessToken.trim()}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{verifyTokenMutation.isPending ? 'در حال اعتبارسنجی با Meta...' : 'بررسی و اتصال با توکن Meta'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Direct Instagram Connection Section */}
        {connectionTab === 'direct' && (
          <div className="p-5 bg-gradient-to-br from-slate-50 to-pink-50/40 rounded-2xl border border-pink-100/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-pink-100/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-500 to-rose-600 text-white flex items-center justify-center shadow-xs">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-slate-900 flex items-center gap-2">
                    <span>اتصال مستقیم اکانت اینستاگرام (بدون نیاز به Facebook App)</span>
                    {workspace?.instagram_config?.connection_method === 'direct_login' && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        سشن مستقیم فعال
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-slate-500">مشتری می‌تواند مستقیماً با اطلاعات پیج یا Session ID پیج را متصل و کامنت‌ها را دریافت کند.</p>
                </div>
              </div>

              {/* Direct Sync Button */}
              <button
                type="button"
                onClick={() => directSyncMutation.mutate()}
                disabled={directSyncMutation.isPending || !workspace?.instagram_connected}
                className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-pink-200 text-pink-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50"
                title="دریافت زنده کامنت‌ها از پیج مستقیم اینستاگرام"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${directSyncMutation.isPending ? 'animate-spin' : ''}`} />
                <span>{directSyncMutation.isPending ? 'در حال دریافت کامنت‌ها...' : 'همگام‌سازی کامنت‌های پیج'}</span>
              </button>
            </div>

            {/* Direct Login Results */}
            {directLoginResult && (
              <div className={`p-3 rounded-xl text-xs border flex items-start gap-2 ${
                directLoginResult.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {directLoginResult.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                )}
                <div className="flex-1 space-y-1">
                  <p className="font-bold">{directLoginResult.message}</p>
                  {directLoginResult.data && (
                    <p className="text-[11px] text-emerald-700 font-mono">
                      نام اکانت: {directLoginResult.data.full_name || igUsername} | دنبال‌کنندگان: {directLoginResult.data.followers_count || 0}
                    </p>
                  )}
                </div>
                <button onClick={() => setDirectLoginResult(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {directSyncResult && (
              <div className={`p-3 rounded-xl text-xs border flex items-center justify-between ${
                directSyncResult.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold">{directSyncResult.message}</span>
                </div>
                <button onClick={() => setDirectSyncResult(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Direct Mode Selector: Session ID vs Password */}
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700">شیوه اتصال مستقیم:</span>
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setDirectLoginType('session')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all ${
                    directLoginType === 'session'
                      ? 'bg-pink-100 text-pink-800'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  کوکی Session ID (توصیه شده - پایدار و بدون مسدودیت)
                </button>
                <button
                  type="button"
                  onClick={() => setDirectLoginType('password')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all ${
                    directLoginType === 'password'
                      ? 'bg-pink-100 text-pink-800'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  ورود با رمز عبور اکانت
                </button>
              </div>
            </div>

            {directLoginType === 'session' ? (
              <div className="space-y-2 text-xs">
                <label className="block text-slate-700 font-semibold">
                  کوکی Session ID اینستاگرام
                </label>
                <input
                  type="password"
                  value={directSessionId}
                  onChange={(e) => setDirectSessionId(e.target.value)}
                  placeholder="684920...%3A..."
                  dir="ltr"
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:outline-none font-mono text-xs text-slate-800"
                />
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  💡 <strong>نحوه دریافت آسان کوکی Session ID:</strong> در کامپیوتر وارد سایت instagram.com شوید، دکمه F12 را بزنید، به تب <strong>Application &gt; Cookies</strong> بروید و مقدار کلید <code>sessionid</code> را کپی کرده و اینجا قرار دهید. این روش هرگز با چالش امنیتی یا درخواست کد تایید روبرو نمی‌شود.
                </p>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <label className="block text-slate-700 font-semibold">
                  رمز عبور پیج اینستاگرام (@{igUsername || 'اکانت'})
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={directPassword}
                    onChange={(e) => setDirectPassword(e.target.value)}
                    placeholder="رمز عبور اینستاگرام..."
                    dir="ltr"
                    className="w-full pl-10 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-pink-500 focus:outline-none font-mono text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => directLoginMutation.mutate()}
              disabled={directLoginMutation.isPending || (!directSessionId && !directPassword)}
              className="w-full py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:opacity-90 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-50 text-xs"
            >
              <LogIn className="w-4 h-4" />
              <span>{directLoginMutation.isPending ? 'در حال برقراری ارتباط مستقیم با اینستاگرام...' : `اتصال مستقیم به پیج @${igUsername || 'اینستاگرام'}`}</span>
            </button>
          </div>
        )}

        {/* Automation Toggles */}
        <div className="space-y-3 pt-2">
          <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer hover:bg-slate-100/60 transition-colors">
            <input
              type="checkbox"
              checked={autoReplyComments}
              onChange={(e) => setAutoReplyComments(e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
            />
            <div className="text-xs">
              <p className="font-bold text-slate-800">ارسال خودکار دایرکت به کامنت‌های حاوی کلمه کلیدی (قیمت، خرید، سایز)</p>
              <p className="text-[11px] text-slate-400">به محض کامنت گذاشتن کاربر، اطلاعات کالا در دایرکت برای او فرستاده می‌شود.</p>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 cursor-pointer hover:bg-slate-100/60 transition-colors">
            <input
              type="checkbox"
              checked={autoOrderLink}
              onChange={(e) => setAutoOrderLink(e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
            />
            <div className="text-xs">
              <p className="font-bold text-slate-800">درج لینک فاکتور اختصاصی و فرم آدرس در پیام پاسخ</p>
              <p className="text-[11px] text-slate-400">لینک صفحه عمومی خرید به صورت خودکار ضمیمه پیام دایرکت می‌شود.</p>
            </div>
          </label>
        </div>

        <button
          onClick={() => igSaveMutation.mutate()}
          disabled={igSaveMutation.isPending || !igUsername}
          className="px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50 shadow-xs"
        >
          <Save className="w-4 h-4" />
          <span>{igSaveMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تنظیمات اینستاگرام'}</span>
        </button>

        {/* 3. Live Webhook & Event Simulator Box */}
        <div className="pt-6 border-t border-slate-100 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-xs text-slate-900">تست و شبیه‌سازی زنده اتصال اینستاگرام</h3>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            یک کامنت آزمایشی ارسال کنید تا عملکرد آنی موتور اتوماسیون پیج خود را تست کنید:
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={simComment}
              onChange={(e) => setSimComment(e.target.value)}
              className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="متن کامنت تستی..."
            />
            <button
              onClick={() => simulateMutation.mutate()}
              disabled={simulateMutation.isPending || !simComment}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{simulateMutation.isPending ? 'در حال تست...' : 'تست ارسال کامنت به پیج'}</span>
            </button>
          </div>

          {/* Simulation Output Card */}
          {simResult && (
            <div className="p-4 bg-slate-900 text-slate-100 rounded-2xl space-y-2 text-xs border border-slate-800">
              <div className="flex items-center justify-between text-[11px] text-emerald-400 font-bold pb-1 border-b border-slate-800">
                <span>✅ رویداد وب‌هوک با موفقیت دریافت و پردازش شد</span>
                <span>قانون فعال شده: {simResult.triggered_rule || 'عمومی'}</span>
              </div>
              <p className="text-slate-300">
                <strong>کامنت دریافتی:</strong> «{simResult.comment_text}»
              </p>
              <div className="p-3 bg-slate-800 rounded-xl space-y-1 text-[11px]">
                <p className="font-bold text-pink-400">پیام ارسالی به دایرکت کاربر:</p>
                <p className="whitespace-pre-line text-slate-200">{simResult.reply_dm_text}</p>
              </div>
              {simResult.order_link && (
                <div className="pt-1 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">لینک فاکتور ارسال شده:</span>
                  <a
                    href={simResult.order_link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:underline flex items-center gap-1"
                    dir="ltr"
                  >
                    {simResult.order_link}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. Telegram Integration & Omnichannel Automation (Official Bot & Userbot) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-500 flex items-center justify-center font-bold">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-sm text-slate-900">یکپارچه‌سازی و اتوماسیون تلگرام (Bot & Userbot)</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800">
                  OMNICHANNEL 2.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                ربات رسمی با دکمه‌های شیشه‌ای اینلاین، کاتالوگ خودکار، پیگیری سفارش‌ها و یوزربات اکانت شخصی
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 ${
                tgBotUsername
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${tgBotUsername ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              <span>{tgBotUsername ? `@${tgBotUsername}` : 'ربات تنظیم نشده'}</span>
            </span>

            <span
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 ${
                tgUserbotConnected
                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${tgUserbotConnected ? 'bg-sky-500' : 'bg-slate-400'}`} />
              <span>{tgUserbotConnected ? 'یوزربات متصل' : 'یوزربات غیرفعال'}</span>
            </span>
          </div>
        </div>

        {tgSaveSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>تنظیمات تلگرام با موفقیت در سیستم ذخیره شد.</span>
          </div>
        )}

        {/* Telegram Mode Tabs */}
        <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-2xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTgTab('bot')}
            className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              tgTab === 'bot'
                ? 'bg-white text-sky-600 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>ربات رسمی تلگرام (Bot API)</span>
          </button>
          <button
            type="button"
            onClick={() => setTgTab('userbot')}
            className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              tgTab === 'userbot'
                ? 'bg-white text-sky-600 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>یوزربات (اکانت پشتیبان شخصی)</span>
          </button>
          <button
            type="button"
            onClick={() => setTgTab('simulator')}
            className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              tgTab === 'simulator'
                ? 'bg-white text-sky-600 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>شبیه‌ساز زنده تلگرام (Interactive Test)</span>
          </button>
        </div>

        {/* --- TAB 1: Official Bot API --- */}
        {tgTab === 'bot' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-100 space-y-4">
              <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tgBotEnabled}
                  onChange={(e) => setTgBotEnabled(e.target.checked)}
                  className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
                />
                <div className="text-xs">
                  <p className="font-bold text-slate-800">فعال‌سازی ربات رسمی تلگرام</p>
                  <p className="text-[11px] text-slate-400">
                    پاسخگویی آنی، منوهای شیشه‌ای اینلاین، ارسال فاکتور و کاتالوگ محصولات با Bot API
                  </p>
                </div>
              </label>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    <Key className="w-3.5 h-3.5 text-slate-400" />
                    <span>توکن ربات تلگرام (Bot Token) *</span>
                  </label>
                  <a
                    href="https://t.me/BotFather"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-sky-600 hover:underline flex items-center gap-1"
                  >
                    <span>دریافت توکن از BotFather@</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="relative">
                  <input
                    type={tgShowToken ? 'text' : 'password'}
                    value={tgBotToken}
                    onChange={(e) => setTgBotToken(e.target.value)}
                    placeholder="مثال: 123456789:ABCdefGHIjklMNOpqrSTUvwxYZ"
                    className="w-full px-3 py-2.5 pl-10 border border-slate-200 rounded-xl bg-white font-mono text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setTgShowToken(!tgShowToken)}
                    className="absolute left-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {tgShowToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Bot Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => verifyTelegramBotMutation.mutate()}
                  disabled={verifyTelegramBotMutation.isPending || !tgBotToken}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${verifyTelegramBotMutation.isPending ? 'animate-spin' : ''}`} />
                  <span>{verifyTelegramBotMutation.isPending ? 'در حال بررسی...' : 'اعتبارسنجی و اتصال به تلگرام'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setupTelegramWebhookMutation.mutate()}
                  disabled={setupTelegramWebhookMutation.isPending || !tgBotToken}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5"
                >
                  <LinkIcon className="w-3.5 h-3.5 text-sky-600" />
                  <span>{setupTelegramWebhookMutation.isPending ? 'در حال ثبت...' : 'تنظیم وب‌هوک خودکار'}</span>
                </button>

                {tgBotUsername && (
                  <a
                    href={`https://t.me/${tgBotUsername}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 bg-sky-50 text-sky-700 hover:bg-sky-100 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    <span>مشاهده ربات در تلگرام</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Verify / Webhook Results */}
              {tgVerifyResult && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    tgVerifyResult.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {tgVerifyResult.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{tgVerifyResult.message}</span>
                </div>
              )}

              {tgWebhookResult && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    tgWebhookResult.type === 'success'
                      ? 'bg-sky-50 text-sky-800 border border-sky-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {tgWebhookResult.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{tgWebhookResult.message}</span>
                </div>
              )}

              {/* Bot Features & Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tgCatalogEnabled}
                    onChange={(e) => setTgCatalogEnabled(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-slate-800 flex items-center gap-1">
                      <ShoppingBag className="w-3.5 h-3.5 text-sky-500" />
                      <span>کاتالوگ محصولات شیشه‌ای (Inline Buttons)</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      امکان مرور محصولات، سایزبندی و رنگ‌بندی با دکمه‌های شیشه‌ای و خرید مستقیم
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tgTrackingEnabled}
                    onChange={(e) => setTgTrackingEnabled(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-slate-800 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-sky-500" />
                      <span>پیگیری هوشمند سفارشات خریداران</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      استعلام آنی وضعیت بسته‌های ارسالی و فاکتورها فقط با زدن دکمه پیگیری در ربات
                    </p>
                  </div>
                </label>
              </div>

              {/* Welcome Message Template */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  متن پیام خوش‌آمدگویی استارت ربات (/start)
                </label>
                <textarea
                  rows={3}
                  value={tgWelcomeMessage}
                  onChange={(e) => setTgWelcomeMessage(e.target.value)}
                  placeholder="سلام {name} عزیز! به فروشگاه {shop} خوش آمدید..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none leading-relaxed text-slate-800"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  متغیرهای قابل استفاده: {'{name}'} (نام خریدار)، {'{shop}'} (نام فروشگاه)
                </span>
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 2: Userbot (Personal Account / Direct DM) --- */}
        {tgTab === 'userbot' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-100 space-y-4">
              <div className="p-3.5 bg-sky-50/70 border border-sky-200/80 rounded-2xl text-xs text-sky-900 space-y-1 leading-relaxed">
                <p className="font-bold flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>دستیار شخصی تلگرام (Telegram Userbot) چیست؟</span>
                </p>
                <p className="text-slate-600">
                  اگر مشتریان شما به جای ربات، مستقیماً به آیدی یا خط شخصی ادمین فروش پیام می‌دهند، یوزربات به عنوان دستیار روی اکانت شما سوار می‌شود. تمام چت‌ها در <strong>صندوق پیام‌های مشترک (Unified Inbox)</strong> ظاهر شده و پاسخ خودکار ارسال خواهد شد.
                </p>
              </div>

              <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tgUserbotEnabled}
                  onChange={(e) => setTgUserbotEnabled(e.target.checked)}
                  className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
                />
                <div className="text-xs">
                  <p className="font-bold text-slate-800">فعال‌سازی دستیار یوزربات</p>
                  <p className="text-[11px] text-slate-400">اتصال اکانت به وب‌سوکت و پردازش هوشمند پیام‌های دریافتی</p>
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">شماره موبایل اکانت تلگرام *</label>
                  <input
                    type="text"
                    value={tgUserbotPhone}
                    onChange={(e) => setTgUserbotPhone(e.target.value)}
                    placeholder="مثال: 989123456789+ یا 09123456789"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-left focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    dir="ltr"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => userbotLoginMutation.mutate()}
                    disabled={userbotLoginMutation.isPending || !tgUserbotPhone}
                    className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{userbotLoginMutation.isPending ? 'در حال ارسال کد...' : 'دریافت کد ورود از تلگرام'}</span>
                  </button>
                </div>
              </div>

              {tgUserbotLoginResult && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    tgUserbotLoginResult.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {tgUserbotLoginResult.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{tgUserbotLoginResult.message}</span>
                </div>
              )}

              {/* OTP Code Step */}
              {tgUserbotCodeRequested && (
                <div className="p-3.5 bg-white rounded-xl border border-sky-200 space-y-3">
                  <p className="text-xs font-bold text-slate-800">کد ۵ رقمی ارسال شده به اپلیکیشن تلگرام را وارد کنید:</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tgUserbotCode}
                      onChange={(e) => setTgUserbotCode(e.target.value)}
                      placeholder="کد تایید تلگرام (مثال: 54321)"
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-center font-mono text-sm tracking-widest focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() => userbotVerifyMutation.mutate()}
                      disabled={userbotVerifyMutation.isPending || !tgUserbotCode}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{userbotVerifyMutation.isPending ? 'در حال بررسی...' : 'تایید و اتصال نهایی'}</span>
                    </button>
                  </div>

                  {tgUserbotVerifyResult && (
                    <div
                      className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                        tgUserbotVerifyResult.type === 'success'
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-rose-50 text-rose-800'
                      }`}
                    >
                      {tgUserbotVerifyResult.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                      )}
                      <span>{tgUserbotVerifyResult.message}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Userbot Auto Reply */}
              <div className="pt-2 border-t border-slate-200/60 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tgUserbotAutoReply}
                    onChange={(e) => setTgUserbotAutoReply(e.target.checked)}
                    className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    ارسال پاسخ خودکار به پیام‌های اول دریافتی در پیوی
                  </span>
                </label>

                <textarea
                  rows={2}
                  value={tgUserbotWelcomeMessage}
                  onChange={(e) => setTgUserbotWelcomeMessage(e.target.value)}
                  placeholder="سلام! پیام شما در سامانه ثبت شد و در اولین فرصت بررسی می‌شود..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none leading-relaxed text-slate-800"
                />
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 3: Interactive Live Simulator --- */}
        {tgTab === 'simulator' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-xs text-slate-800">تست زنده تعاملات ربات و دکمه‌های شیشه‌ای تلگرام</h3>
                  <p className="text-[11px] text-slate-400">
                    یکی از سناریوها را انتخاب کنید و عملکرد واقعی منوهای شیشه‌ای اینلاین را تست فرمایید.
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                  LIVE INTERACTIVE
                </span>
              </div>

              {/* Quick Scenario Triggers */}
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSimTgAction('command_start');
                    simulateTgMutation.mutate({ event_type: 'command_start' });
                  }}
                  disabled={simulateTgMutation.isPending}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                >
                  <span>🚀 ارسال دستور /start</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSimTgAction('callback_catalog');
                    simulateTgMutation.mutate({ event_type: 'callback_catalog', callback_data: 'tg_action:catalog:0' });
                  }}
                  disabled={simulateTgMutation.isPending}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-sky-600" />
                  <span>🛍️ کاتالوگ شیشه‌ای اینلاین</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSimTgAction('callback_orders');
                    simulateTgMutation.mutate({ event_type: 'callback_orders', callback_data: 'tg_action:my_orders' });
                  }}
                  disabled={simulateTgMutation.isPending}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                >
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>📦 پیگیری سفارش‌ها</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSimTgAction('callback_payment');
                    simulateTgMutation.mutate({ event_type: 'callback_payment', callback_data: 'tg_action:payment_info' });
                  }}
                  disabled={simulateTgMutation.isPending}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                >
                  <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                  <span>💳 اطلاعات پرداخت و کارت</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSimTgAction('userbot_message');
                    simulateTgMutation.mutate({ event_type: 'userbot_message' });
                  }}
                  disabled={simulateTgMutation.isPending}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200 font-bold transition-all flex items-center gap-1.5 shadow-2xs"
                >
                  <Users className="w-3.5 h-3.5 text-indigo-600" />
                  <span>👤 پیام پیوی به یوزربات</span>
                </button>
              </div>

              {/* Telegram Phone/Window Simulation UI */}
              <div className="bg-slate-900 rounded-3xl p-4 sm:p-5 text-white shadow-xl border border-slate-800 space-y-4">
                {/* Telegram Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-sky-500 to-cyan-400 flex items-center justify-center font-bold text-white shadow-md">
                      <Bot className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-xs text-white">
                          {tgBotTitle || 'ربات رسمی فروشگاه'}
                        </span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {tgBotUsername ? `@${tgBotUsername}` : 'آنلاین - bot'}
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-sky-400 font-mono">
                    Telegram Preview
                  </span>
                </div>

                {/* Telegram Chat Bubbles */}
                <div className="space-y-3 min-h-[140px] flex flex-col justify-end">
                  {/* Incoming Simulated Customer Message */}
                  <div className="flex justify-end">
                    <div className="max-w-[80%] bg-sky-600 text-white rounded-2xl rounded-br-xs px-3.5 py-2 text-xs shadow-sm">
                      <p>
                        {simTgAction === 'command_start'
                          ? '/start'
                          : simTgAction === 'userbot_message'
                          ? 'سلام، موجودی کارهاتون رو کجا ببینم؟'
                          : simTgAction.replace('callback_', 'انتخاب گزینه: ')}
                      </p>
                      <span className="text-[9px] text-sky-200 block text-left mt-0.5">17:15 ✓✓</span>
                    </div>
                  </div>

                  {/* Outgoing Bot / Userbot Response Bubble */}
                  {simulateTgMutation.isPending ? (
                    <div className="flex justify-start">
                      <div className="bg-slate-800 text-slate-300 rounded-2xl rounded-bl-xs px-4 py-2.5 text-xs flex items-center gap-2">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
                        <span>ربات در حال پاسخگویی...</span>
                      </div>
                    </div>
                  ) : simTgResult ? (
                    <div className="flex flex-col items-start gap-2 max-w-[85%]">
                      <div className="bg-slate-800 text-slate-100 rounded-2xl rounded-bl-xs px-4 py-3 text-xs shadow-sm leading-relaxed whitespace-pre-line border border-slate-700/60">
                        <p>{simTgResult.reply_text || simTgResult.reply_dm_text}</p>
                        <span className="text-[9px] text-slate-400 block text-left mt-1">17:15</span>
                      </div>

                      {/* Interactive Inline Keyboard Buttons */}
                      {simTgResult.reply_markup?.inline_keyboard && (
                        <div className="w-full space-y-1.5 pt-1">
                          {simTgResult.reply_markup.inline_keyboard.map((row: any[], rIdx: number) => (
                            <div key={rIdx} className="grid grid-flow-col gap-1.5 auto-cols-fr">
                              {row.map((btn: any, bIdx: number) =>
                                btn.url ? (
                                  <a
                                    key={bIdx}
                                    href={btn.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="py-2 px-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-[11px] font-bold text-center flex items-center justify-center gap-1 transition-all"
                                  >
                                    <span>{btn.text}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                ) : (
                                  <button
                                    key={bIdx}
                                    type="button"
                                    onClick={() => {
                                      simulateTgMutation.mutate({
                                        event_type: 'callback_click',
                                        callback_data: btn.callback_data,
                                      });
                                    }}
                                    className="py-2 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-[11px] font-bold text-center transition-all flex items-center justify-center gap-1"
                                  >
                                    <span>{btn.text}</span>
                                  </button>
                                )
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-slate-500 text-xs">
                      برای مشاهده پیش‌نمایش چت تلگرام، یکی از دکمه‌های بالا را کلیک کنید.
                    </div>
                  )}
                </div>

                {/* Unified Inbox Notification */}
                {simTgResult?.conversation_id && (
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>گفتگو در صندوق پیام‌ها (صندوق واحد) ثبت شد.</span>
                    </span>
                    <a
                      href="/inbox"
                      className="text-sky-400 hover:underline flex items-center gap-1 font-bold"
                    >
                      <span>مشاهده در اینباکس</span>
                      <ChevronRight className="w-3 h-3 rotate-180" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Save Telegram Settings Button */}
        <button
          type="button"
          onClick={() => saveTelegramMutation.mutate()}
          disabled={saveTelegramMutation.isPending}
          className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50 shadow-xs"
        >
          <Save className="w-4 h-4" />
          <span>{saveTelegramMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تنظیمات تلگرام'}</span>
        </button>
      </div>

      {/* 4. Gateways & Integrations (SMS, Gmail SMTP, Payment Gateways) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900">اتصال سامانه پیامکی، جیمیل و درگاه پرداخت</h2>
              <p className="text-[11px] text-slate-400">
                پیکربندی ارسال کدهای تایید OTP، اطلاع‌رسانی سفارش‌ها و اتصال به شاپرک
              </p>
            </div>
          </div>
        </div>

        {gatewaysSaveSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>تنظیمات درگاه‌ها و سامانه‌های ارتباطی با موفقیت ذخیره شد.</span>
          </div>
        )}

        {/* Tabs for Gateways */}
        <div className="flex items-center gap-2 p-1.5 bg-slate-100 rounded-2xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setGatewayTab('sms')}
            className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              gatewayTab === 'sms'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>سامانه پیامکی (SMS)</span>
          </button>
          <button
            type="button"
            onClick={() => setGatewayTab('email')}
            className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              gatewayTab === 'email'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>ارسال به جیمیل (Gmail)</span>
          </button>
          <button
            type="button"
            onClick={() => setGatewayTab('payment')}
            className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
              gatewayTab === 'payment'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>درگاه پرداخت (شاپرک)</span>
          </button>
        </div>

        {/* --- TAB 1: SMS Gateway --- */}
        {gatewayTab === 'sms' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-100 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">ارائه‌دهنده سامانه پیامکی</label>
                  <select
                    value={smsProvider}
                    onChange={(e) => setSmsProvider(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="kavenegar">کاوه‌نگار (Kavenegar - وب‌سرویس و پترن)</option>
                    <option value="ippanel">فراز اس‌ام‌اس / IPPanel (ارسال با پترن)</option>
                    <option value="melipayamak">ملی‌پیامک (MeliPayamak)</option>
                    <option value="dev_console">شبیه‌ساز تستی (چاپ در کنسول بدون کسر شارژ)</option>
                  </select>
                </div>

                {smsProvider === 'kavenegar' && (
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1.5">کلید وب‌سرویس (API Key) کاوه‌نگار *</label>
                    <input
                      type="password"
                      value={smsApiKey}
                      onChange={(e) => setSmsApiKey(e.target.value)}
                      placeholder="مثال: 4A6F546747..."
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-left focus:outline-none"
                      dir="ltr"
                    />
                  </div>
                )}

                {(smsProvider === 'ippanel' || smsProvider === 'melipayamak') && (
                  <>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">نام کاربری پنل پیامک</label>
                      <input
                        type="text"
                        value={smsUsername}
                        onChange={(e) => setSmsUsername(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-left focus:outline-none"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">کلمه عبور پنل پیامک</label>
                      <input
                        type="password"
                        value={smsPassword}
                        onChange={(e) => setSmsPassword(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-left focus:outline-none"
                        dir="ltr"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">شماره خط اختصاصی فرستنده (Sender Number)</label>
                  <input
                    type="text"
                    value={smsSenderNumber}
                    onChange={(e) => setSmsSenderNumber(e.target.value)}
                    placeholder="مثال: +983000505 یا 1000..."
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-left focus:outline-none"
                    dir="ltr"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">خط خدماتی یا عمومی تعریف‌شده در پنل شما</span>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">کد قالب پیامک ورود (OTP)</label>
                  <input
                    type="text"
                    value={smsPattern}
                    onChange={(e) => setSmsPattern(e.target.value)}
                    placeholder="مثال: commerceflow-otp"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-left focus:outline-none"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">کد قالب رهگیری مرسولات پست</label>
                  <input
                    type="text"
                    value={smsTrackingPattern}
                    onChange={(e) => setSmsTrackingPattern(e.target.value)}
                    placeholder="مثال: post-tracking"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-left focus:outline-none"
                    dir="ltr"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">متغیرها: %token% (نام)، %token2% (شماره سفارش)، %token3% (کد رهگیری)</span>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">کد قالب یادآوری سبد خرید رها شده</label>
                  <input
                    type="text"
                    value={smsCartPattern}
                    onChange={(e) => setSmsCartPattern(e.target.value)}
                    placeholder="مثال: cart-recovery"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-left focus:outline-none"
                    dir="ltr"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">متغیرها: %token% (نام)، %token2% (کد تخفیف)</span>
                </div>
              </div>

              {/* Step-by-Step Service Line Guide Collapsible */}
              <div className="pt-2 border-t border-slate-200/60">
                <button
                  type="button"
                  onClick={() => setShowSmsGuide(!showSmsGuide)}
                  className="w-full py-2.5 px-3 bg-amber-50 hover:bg-amber-100/70 border border-amber-200/80 rounded-xl text-xs font-bold text-amber-900 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-amber-600" />
                    <span>راهنمای گام‌به‌گام راه‌اندازی و دریافت خط خدماتی پیامک (بدون مسدودی بلک‌لیست)</span>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-amber-600 transition-transform ${showSmsGuide ? 'rotate-90' : ''}`} />
                </button>

                {showSmsGuide && (
                  <div className="mt-2.5 p-4 bg-white rounded-xl border border-amber-200 text-xs text-slate-700 space-y-3 leading-relaxed animate-in fade-in">
                    <div className="p-2.5 bg-amber-50/50 rounded-lg border-r-2 border-amber-500 text-[11px]">
                      <strong>💡 چرا باید از وب‌سرویس الگو/پترن خدماتی استفاده کنیم؟</strong>
                      <p className="text-slate-600 mt-0.5">
                        بیش از ۷۰٪ کاربران ایرانی دریافت پیامک‌های تبلیغاتی را مسدود کرده‌اند (Blacklist). اگر پیامک ساده بفرستید، به دست خریدار نمی‌رسد. اما ارسال با پترن‌های وب‌سرویس خدماتی <strong>۱۰۰٪ تضمینی زیر ۵ ثانیه به تمام خطوط بلک‌لیست</strong> ارسال می‌شود.
                      </p>
                    </div>

                    <div className="space-y-1.5 text-[11px]">
                      <p className="font-bold text-slate-800">مراحل فعال‌سازی در ۳ دقیقه:</p>
                      <ol className="list-decimal list-inside space-y-1 text-slate-600 pr-1">
                        <li>در یکی از سامانه‌های پیامکی معتبر (<strong>کاوه‌نگار</strong> به نشانی kavenegar.com یا <strong>فراز اس‌ام‌اس</strong> به نشانی farazsms.com) ثبت‌نام کنید.</li>
                        <li>از بخش تنظیمات یا کلیدهای وب‌سرویس، مقدار <strong>API Key</strong> اختصاصی خود را کپی کرده و در فیلد بالا قرار دهید.</li>
                        <li>در منوی «اعتبارسنجی / پترن خدماتی»، الگوهای پیامک زیر را ایجاد کنید تا تایید شوند:</li>
                      </ol>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 font-mono text-[10px] space-y-1.5" dir="ltr">
                      <div className="text-right font-sans font-bold text-slate-800">نمونه پترن رهگیری پستی برای کاوه‌نگار:</div>
                      <div>سلام %token% عزیز، سفارش %token2% با کد رهگیری %token3% ارسال شد. tracking.post.ir</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Test SMS */}
              <div className="pt-3 border-t border-slate-200/60">
                <span className="text-xs font-bold text-slate-700 block mb-2">تست زنده ارسال پیامک:</span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={testSmsPhone}
                    onChange={(e) => setTestSmsPhone(e.target.value)}
                    placeholder="شماره موبایل برای تست (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)"
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-left"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => testSmsMutation.mutate()}
                    disabled={testSmsMutation.isPending || !testSmsPhone}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 shrink-0 flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{testSmsMutation.isPending ? 'در حال ارسال...' : 'ارسال پیامک تستی'}</span>
                  </button>
                </div>
                {smsTestResult && (
                  <div
                    className={`mt-2 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                      smsTestResult.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {smsTestResult.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                    )}
                    <span>{smsTestResult.message}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 2: Gmail & SMTP --- */}
        {gatewayTab === 'email' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-100 space-y-4">
              <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailEnabled}
                  onChange={(e) => setEmailEnabled(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <div className="text-xs">
                  <p className="font-bold text-slate-800">فعال‌سازی ارسال ایمیل و کد به جیمیل (Gmail)</p>
                  <p className="text-[11px] text-slate-400">کدهای ورود و صورت‌حساب‌ها به جیمیل خریدار نیز فرستاده می‌شود.</p>
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">آدرس جیمیل (Gmail Address) *</label>
                  <input
                    type="email"
                    value={emailUser}
                    onChange={(e) => setEmailUser(e.target.value)}
                    placeholder="مثال: myshop@gmail.com"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-left focus:outline-none"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">رمز برنامه جیمیل (App Password) *</label>
                  <input
                    type="password"
                    value={emailPassword}
                    onChange={(e) => setEmailPassword(e.target.value)}
                    placeholder="کد ۱۶ رقمی App Password جیمیل"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-left focus:outline-none"
                    dir="ltr"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    در تنظیمات امنیت جیمیل، بخش App Passwords را فعال کنید.
                  </span>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">سرور SMTP</label>
                  <input
                    type="text"
                    value={emailHost}
                    onChange={(e) => setEmailHost(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-left focus:outline-none"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">نام فرستنده ایمیل</label>
                  <input
                    type="text"
                    value={emailSenderName}
                    onChange={(e) => setEmailSenderName(e.target.value)}
                    placeholder="مثال: پوشاک زنانه شیک"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Live Test Email */}
              <div className="pt-3 border-t border-slate-200/60">
                <span className="text-xs font-bold text-slate-700 block mb-2">تست اتصال و ارسال ایمیل:</span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={testEmailAddress}
                    onChange={(e) => setTestEmailAddress(e.target.value)}
                    placeholder="جیمیل دریافت‌کننده تست..."
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-left"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => testEmailMutation.mutate()}
                    disabled={testEmailMutation.isPending || !testEmailAddress}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 shrink-0 flex items-center justify-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{testEmailMutation.isPending ? 'در حال ارسال...' : 'ارسال ایمیل تستی'}</span>
                  </button>
                </div>
                {emailTestResult && (
                  <div
                    className={`mt-2 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                      emailTestResult.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {emailTestResult.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                    )}
                    <span>{emailTestResult.message}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- TAB 3: Payment Gateway --- */}
        {gatewayTab === 'payment' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50/70 rounded-2xl border border-slate-100 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">درگاه پرداخت فعال</label>
                  <select
                    value={paymentProvider}
                    onChange={(e) => setPaymentProvider(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="zarinpal">زرین‌پال (ZarinPal - شاپرک رسمی)</option>
                    <option value="zibal">زیبال (Zibal - پرداخت سریع و آسان)</option>
                    <option value="mock">درگاه شبیه‌ساز آزمایشی (بدون تراکنش واقعی)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5">مرچنت کد درگاه (Merchant ID) *</label>
                  <input
                    type="text"
                    value={paymentMerchantId}
                    onChange={(e) => setPaymentMerchantId(e.target.value)}
                    placeholder="کد ۳۶ رقمی زرین‌پال یا مرچنت زیبال"
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-left focus:outline-none"
                    dir="ltr"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={paymentSandbox}
                  onChange={(e) => setPaymentSandbox(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <div className="text-xs">
                  <p className="font-bold text-slate-800">حالت آزمایشی شاپرک (Sandbox Mode)</p>
                  <p className="text-[11px] text-slate-400">
                    برای تست فنی بدون کسر پول واقعی از کارت مشتری فعال نگه دارید.
                  </p>
                </div>
              </label>

              {/* Live Test Payment */}
              <div className="pt-3 border-t border-slate-200/60">
                <span className="text-xs font-bold text-slate-700 block mb-2">تست اتصال و سلامت درگاه بانکی:</span>
                <button
                  type="button"
                  onClick={() => testPaymentMutation.mutate()}
                  disabled={testPaymentMutation.isPending}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{testPaymentMutation.isPending ? 'در حال برقراری اتصال...' : 'تست اتصال به درگاه شاپرک'}</span>
                </button>

                {paymentTestResult && (
                  <div
                    className={`mt-2 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                      paymentTestResult.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {paymentTestResult.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                    )}
                    <span>{paymentTestResult.message}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Save Gateways Button */}
        <button
          type="button"
          onClick={() => saveGatewaysMutation.mutate()}
          disabled={saveGatewaysMutation.isPending}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50 shadow-xs"
        >
          <Save className="w-4 h-4" />
          <span>{saveGatewaysMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تنظیمات درگاه‌ها'}</span>
        </button>
      </div>

      {/* 4. Team Members & Roles */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <Users className="w-5 h-5 text-indigo-600" />
          <h2 className="font-bold text-sm text-slate-900">اعضای تیم و دسترسی‌ها</h2>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {team.map((member: any) => (
            <div key={member.id} className="py-3 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900">{member.full_name}</p>
                <p className="text-slate-400 text-[11px]" dir="ltr">
                  {member.email || member.phone}
                </p>
              </div>
              <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg font-semibold">
                {member.role === 'owner'
                  ? 'مالک فروشگاه'
                  : member.role === 'sales'
                  ? 'ادمین فروش و دایرکت'
                  : 'پشتیبانی'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
