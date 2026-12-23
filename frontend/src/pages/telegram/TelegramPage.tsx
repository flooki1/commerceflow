import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { settingsApi } from '../../api/settings';
import { conversationsApi } from '../../api/conversations';
import { productsApi } from '../../api/products';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import {
  Bot,
  Users,
  Sparkles,
  Send,
  ShoppingBag,
  Clock,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Key,
  RefreshCw,
  ExternalLink,
  Eye,
  EyeOff,
  Link as LinkIcon,
  Save,
  Radio,
  MessageSquare,
  ChevronRight,
  ShieldCheck,
  Package,
  Layers,
  ArrowRight,
  Globe,
  Sliders,
  ChevronDown,
  ChevronUp,
  Activity,
  Zap,
  Server,
  Copy,
  Check,
  Megaphone,
  Bell,
  HelpCircle,
  Smartphone,
  SendHorizontal,
  Filter,
  Image as ImageIcon,
  CheckCheck,
  Info,
  SlidersHorizontal,
} from 'lucide-react';

export const TelegramPage: React.FC = () => {
  const queryClient = useQueryClient();

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'bot' | 'channel' | 'broadcast' | 'alerts_faq' | 'webapp' | 'userbot' | 'simulator' | 'activity'
  >('bot');

  // Server Topology & Deployment Mode (DevOps / Admin Infrastructure)
  const [serverLocation, setServerLocation] = useState<'foreign' | 'iran_tunnel'>('foreign');
  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [showNginxModal, setShowNginxModal] = useState(false);
  const [copiedNginx, setCopiedNginx] = useState(false);
  const [showDevopsInfra, setShowDevopsInfra] = useState(false);

  // Bot API State
  const [botEnabled, setBotEnabled] = useState(true);
  const [botToken, setBotToken] = useState('');
  const [botUsername, setBotUsername] = useState('');
  const [botTitle, setBotTitle] = useState('');
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [catalogEnabled, setCatalogEnabled] = useState(true);
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [showToken, setShowToken] = useState(false);

  // Proxy & Anti-Filter State
  const [proxyUrl, setProxyUrl] = useState('');
  const [bypassFilter, setBypassFilter] = useState(true);
  const [showProxySettings, setShowProxySettings] = useState(false);
  const [pingResult, setPingResult] = useState<{ status: 'success' | 'error'; message: string; latency?: number } | null>(null);

  // Channel & Auto-Post State
  const [channelId, setChannelId] = useState('');
  const [channelAutoPost, setChannelAutoPost] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [channelCustomCaption, setChannelCustomCaption] = useState('');
  const [channelPostResult, setChannelPostResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Broadcast & Marketing Campaign State
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastPhoto, setBroadcastPhoto] = useState('');
  const [broadcastBtnText, setBroadcastBtnText] = useState('');
  const [broadcastBtnUrl, setBroadcastBtnUrl] = useState('');
  const [broadcastFilter, setBroadcastFilter] = useState<'all' | 'with_orders' | 'abandoned_cart'>('all');
  const [broadcastResult, setBroadcastResult] = useState<any | null>(null);

  // Admin Alerts & Smart FAQ State
  const [adminChatId, setAdminChatId] = useState('');
  const [notifyAdminNewOrder, setNotifyAdminNewOrder] = useState(true);
  const [notifyAdminReceipt, setNotifyAdminReceipt] = useState(true);
  const [notifyAdminSupport, setNotifyAdminSupport] = useState(true);
  const [faqShipping, setFaqShipping] = useState('');
  const [faqReturns, setFaqReturns] = useState('');
  const [faqSizes, setFaqSizes] = useState('');
  const [faqContact, setFaqContact] = useState('');
  const [adminAlertResult, setAdminAlertResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Mini App (WebApp) State
  const [webappEnabled, setWebappEnabled] = useState(true);
  const [webappUrl, setWebappUrl] = useState('');

  // Userbot State
  const [userbotEnabled, setUserbotEnabled] = useState(false);
  const [userbotPhone, setUserbotPhone] = useState('');
  const [userbotConnected, setUserbotConnected] = useState(false);
  const [userbotAutoReply, setUserbotAutoReply] = useState(true);
  const [userbotWelcomeMessage, setUserbotWelcomeMessage] = useState('');
  const [userbotCode, setUserbotCode] = useState('');
  const [userbotCodeRequested, setUserbotCodeRequested] = useState(false);
  const [userbotPhoneCodeHash, setUserbotPhoneCodeHash] = useState('');
  const [userbotNeeds2FA, setUserbotNeeds2FA] = useState(false);
  const [userbotPassword2FA, setUserbotPassword2FA] = useState('');
  const [userbotApiId, setUserbotApiId] = useState('');
  const [userbotApiHash, setUserbotApiHash] = useState('');
  const [userbotUsername, setUserbotUsername] = useState('');
  const [userbotFirstName, setUserbotFirstName] = useState('');
  const [userbotUserId, setUserbotUserId] = useState<number | null>(null);
  const [showApiCredentials, setShowApiCredentials] = useState(false);
  const [userbotLoginMode, setUserbotLoginMode] = useState<'session' | 'phone'>('session');
  const [userbotSessionString, setUserbotSessionString] = useState('');

  // Direct Message Modal State
  const [directMsgOpen, setDirectMsgOpen] = useState(false);
  const [directMsgRecipient, setDirectMsgRecipient] = useState('');
  const [directMsgText, setDirectMsgText] = useState('');
  const [directMsgSenderType, setDirectMsgSenderType] = useState<'bot' | 'userbot'>('bot');
  const [directMsgSuccess, setDirectMsgSuccess] = useState(false);
  const [directMsgError, setDirectMsgError] = useState('');

  // Feedback States
  const [verifyResult, setVerifyResult] = useState<{ type: 'success' | 'error'; message: string; bot_info?: any } | null>(null);
  const [webhookResult, setWebhookResult] = useState<{ type: 'success' | 'error'; message: string; webhook_url?: string } | null>(null);
  const [commandsResult, setCommandsResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [userbotLoginResult, setUserbotLoginResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [userbotVerifyResult, setUserbotVerifyResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [userbotSessionResult, setUserbotSessionResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Live Simulator States
  const [simAction, setSimAction] = useState<string>('command_start');
  const [simCallbackData, setSimCallbackData] = useState<string>('');
  const [simText, setSimText] = useState<string>('');
  const [simResult, setSimResult] = useState<any | null>(null);

  // 1. Fetch Telegram Config
  const { data: telegramConfig, isLoading: isConfigLoading } = useQuery({
    queryKey: ['telegramConfig'],
    queryFn: async () => {
      const res = await settingsApi.getTelegramConfig();
      const cfg = res.data?.config || res.data || {};
      setServerLocation(cfg.server_location || 'foreign');
      setApiBaseUrl(cfg.api_base_url || '');
      setBotEnabled(cfg.bot_enabled ?? true);
      setBotToken(cfg.bot_token || '');
      setBotUsername(cfg.bot_username || '');
      setBotTitle(cfg.bot_title || '');
      setWelcomeMessage(cfg.welcome_message || '');
      setCatalogEnabled(cfg.catalog_enabled ?? true);
      setTrackingEnabled(cfg.order_tracking_enabled ?? true);

      setProxyUrl(cfg.proxy_url || '');
      setBypassFilter(cfg.bypass_filter ?? true);

      // Channel & Alerts & FAQs
      setChannelId(cfg.channel_id || '');
      setChannelAutoPost(cfg.channel_auto_post ?? false);
      setAdminChatId(cfg.admin_chat_id || '');
      setNotifyAdminNewOrder(cfg.notify_admin_new_order ?? true);
      setNotifyAdminReceipt(cfg.notify_admin_receipt ?? true);
      setNotifyAdminSupport(cfg.notify_admin_support ?? true);
      setFaqShipping(cfg.faq_shipping || '');
      setFaqReturns(cfg.faq_returns || '');
      setFaqSizes(cfg.faq_sizes || '');
      setFaqContact(cfg.faq_contact || '');
      setWebappEnabled(cfg.webapp_enabled ?? true);
      setWebappUrl(cfg.webapp_url || '');

      // Userbot
      setUserbotEnabled(cfg.userbot_enabled ?? false);
      setUserbotPhone(cfg.userbot_phone || '');
      setUserbotConnected(cfg.userbot_connected ?? false);
      setUserbotAutoReply(cfg.userbot_auto_reply ?? true);
      setUserbotWelcomeMessage(cfg.userbot_welcome_message || '');
      setUserbotApiId(cfg.userbot_api_id ? String(cfg.userbot_api_id) : '');
      setUserbotApiHash(cfg.userbot_api_hash || '');
      setUserbotUsername(cfg.userbot_username || '');
      setUserbotFirstName(cfg.userbot_first_name || '');
      setUserbotUserId(cfg.userbot_user_id || null);
      return cfg;
    },
  });

  // 2. Fetch Recent Telegram Conversations
  const { data: telegramConversations = [], isLoading: isConvsLoading } = useQuery({
    queryKey: ['telegramConversations'],
    queryFn: async () => {
      const res = await conversationsApi.list({ channel: 'telegram' });
      return res.data || [];
    },
  });

  // 3. Fetch Products Count (Connected Store Catalog)
  const { data: productsData } = useQuery({
    queryKey: ['telegramProducts'],
    queryFn: async () => {
      const res = await productsApi.list({ page_size: 100 });
      return res.data?.items || [];
    },
  });

  // Save Settings Mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      return settingsApi.updateTelegramConfig({
        server_location: serverLocation,
        api_base_url: serverLocation === 'iran_tunnel' ? apiBaseUrl : undefined,
        bot_enabled: botEnabled,
        bot_token: botToken,
        bot_username: botUsername,
        bot_title: botTitle,
        welcome_message: welcomeMessage,
        catalog_enabled: catalogEnabled,
        order_tracking_enabled: trackingEnabled,
        userbot_enabled: userbotEnabled,
        userbot_phone: userbotPhone,
        userbot_auto_reply: userbotAutoReply,
        userbot_welcome_message: userbotWelcomeMessage,
        proxy_url: proxyUrl,
        bypass_filter: bypassFilter,
        channel_id: channelId,
        channel_auto_post: channelAutoPost,
        admin_chat_id: adminChatId,
        notify_admin_new_order: notifyAdminNewOrder,
        notify_admin_receipt: notifyAdminReceipt,
        notify_admin_support: notifyAdminSupport,
        faq_shipping: faqShipping,
        faq_returns: faqReturns,
        faq_sizes: faqSizes,
        faq_contact: faqContact,
        webapp_enabled: webappEnabled,
        webapp_url: webappUrl,
      });
    },
    onSuccess: () => {
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
      queryClient.invalidateQueries({ queryKey: ['telegramConfig'] });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  // Ping Mutation
  const pingMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.pingTelegramApi({
        server_location: serverLocation,
        api_base_url: serverLocation === 'iran_tunnel' ? apiBaseUrl : undefined,
        proxy_url: proxyUrl || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      if (data.reachable) {
        setPingResult({
          status: 'success',
          message: data.message || `ارتباط برقرار است (${data.latency_ms}ms)`,
          latency: data.latency_ms,
        });
      } else {
        setPingResult({
          status: 'error',
          message: data.message || 'ارتباط با تلگرام برقرار نشد. در صورت اجرای سرور در ایران، آدرس تانل اروپا را بررسی کنید.',
        });
      }
    },
    onError: () => {
      setPingResult({
        status: 'error',
        message: 'خطا در بررسی ارتباط با سرور تلگرام / تانل اروپا.',
      });
    },
  });

  // Verify Bot Mutation
  const verifyBotMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.verifyTelegramBot({
        bot_token: botToken,
        server_location: serverLocation,
        api_base_url: serverLocation === 'iran_tunnel' ? apiBaseUrl : undefined,
        proxy_url: proxyUrl || undefined,
        bypass_filter: bypassFilter,
        bot_username: botUsername || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      if (data.valid) {
        setVerifyResult({
          type: 'success',
          message: data.message || `ربات @${data.bot_info?.username} با موفقیت تایید و متصل شد!`,
          bot_info: data.bot_info,
        });
        if (data.bot_info?.username) setBotUsername(data.bot_info.username);
        if (data.bot_info?.first_name) setBotTitle(data.bot_info.first_name);
        setBotEnabled(true);
        queryClient.invalidateQueries({ queryKey: ['telegramConfig'] });
        queryClient.invalidateQueries({ queryKey: ['settings'] });
      } else {
        setVerifyResult({
          type: 'error',
          message: data.error || data.message || 'توکن وارد شده نامعتبر است.',
        });
      }
    },
    onError: (err: any) => {
      const errMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        err?.message ||
        'خطا در برقراری ارتباط با سرورهای تلگرام. لطفاً گزینه «دور زدن فیلترینگ» را فعال کنید.';
      setVerifyResult({
        type: 'error',
        message: errMsg,
      });
    },
  });

  // Webhook Mutation
  const webhookMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.setupTelegramWebhook();
      return res.data;
    },
    onSuccess: (data) => {
      setWebhookResult({
        type: data.success ? 'success' : 'error',
        message: data.message || (data.success ? 'وب‌هوک با موفقیت روی سرورهای تلگرام فعال شد.' : 'خطا در ثبت وب‌هوک'),
        webhook_url: data.webhook_url,
      });
    },
    onError: (err: any) => {
      setWebhookResult({
        type: 'error',
        message: err?.response?.data?.detail || 'خطا در ثبت وب‌هوک تلگرام',
      });
    },
  });

  // Official Commands Menu Mutation
  const setCommandsMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.setTelegramCommands();
      return res.data;
    },
    onSuccess: (data) => {
      setCommandsResult({
        type: 'success',
        message: data.message || 'منوی رسمی دستورات ربات تلگرام با موفقیت فعال شد.',
      });
    },
    onError: (err: any) => {
      setCommandsResult({
        type: 'error',
        message: err?.response?.data?.detail || 'خطا در تنظیم منوی دستورات ربات',
      });
    },
  });

  // Post to Channel Mutation
  const postChannelMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.postTelegramChannel({
        product_id: selectedProductId,
        channel_id: channelId || undefined,
        custom_caption: channelCustomCaption || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setChannelPostResult({
        type: 'success',
        message: 'محصول با تصویر، قیمت و دکمه‌های خرید آنلاین با موفقیت در کانال تلگرام منتشر گردید.',
      });
      setTimeout(() => setChannelPostResult(null), 5000);
    },
    onError: (err: any) => {
      setChannelPostResult({
        type: 'error',
        message: err?.response?.data?.detail || err?.response?.data?.error || 'خطا در انتشار محصول در کانال تلگرام',
      });
    },
  });

  // Broadcast Mutation
  const broadcastMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.sendTelegramBroadcast({
        message_text: broadcastText,
        photo_url: broadcastPhoto || undefined,
        button_text: broadcastBtnText || undefined,
        button_url: broadcastBtnUrl || undefined,
        target_filter: broadcastFilter,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setBroadcastResult(data);
    },
    onError: (err: any) => {
      setBroadcastResult({
        success: false,
        message: err?.response?.data?.detail || 'خطا در ارسال پیام همگانی',
      });
    },
  });

  // Test Admin Alert Mutation
  const testAdminAlertMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.testTelegramAdminAlert({
        admin_chat_id: adminChatId || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setAdminAlertResult({
        type: 'success',
        message: data.message || 'پیام هشدار تستی با موفقیت به ادمین ارسال شد.',
      });
      setTimeout(() => setAdminAlertResult(null), 5000);
    },
    onError: (err: any) => {
      setAdminAlertResult({
        type: 'error',
        message: err?.response?.data?.detail || 'خطا در ارسال هشدار تستی به ادمین',
      });
    },
  });

  // Direct Message Mutation
  const sendDirectMsgMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.sendDirectTelegramMessage({
        chat_id: directMsgRecipient,
        text: directMsgText,
        sender_type: directMsgSenderType,
      });
      return res.data;
    },
    onSuccess: () => {
      setDirectMsgSuccess(true);
      setDirectMsgError('');
      setTimeout(() => {
        setDirectMsgOpen(false);
        setDirectMsgSuccess(false);
        setDirectMsgText('');
      }, 2000);
    },
    onError: (err: any) => {
      setDirectMsgError(err?.response?.data?.detail || 'خطا در ارسال پیام مستقیم');
    },
  });

  // Simulator Mutation
  const simulateMutation = useMutation({
    mutationFn: async (params?: { event_type?: string; callback_data?: string; text?: string }) => {
      const event_type = params?.event_type || simAction;
      const callback_data = params?.callback_data || simCallbackData;
      const res = await settingsApi.simulateTelegramEvent({
        event_type,
        callback_data: callback_data || undefined,
        text: params?.text || simText || undefined,
        username: 'telegram_customer',
        first_name: 'امیررضا',
      });
      return res.data;
    },
    onSuccess: (data) => {
      setSimResult(data);
      queryClient.invalidateQueries({ queryKey: ['telegramConversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  // Userbot Login & Verify Mutations
  const userbotLoginMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.loginUserbot({
        phone: userbotPhone,
        api_id: userbotApiId ? parseInt(userbotApiId) : undefined,
        api_hash: userbotApiHash || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setUserbotLoginResult({
        type: data.success ? 'success' : 'error',
        message: data.message,
      });
      if (data.success) {
        setUserbotCodeRequested(true);
        if (data.phone_code_hash) setUserbotPhoneCodeHash(data.phone_code_hash);
      }
    },
    onError: (err: any) => {
      setUserbotLoginResult({
        type: 'error',
        message: err?.response?.data?.detail || err?.response?.data?.error || 'خطا در ارسال کد به تلگرام',
      });
    },
  });

  const userbotVerifyMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.verifyUserbot({
        phone: userbotPhone,
        code: userbotCode,
        phone_code_hash: userbotPhoneCodeHash || undefined,
        password: userbotPassword2FA || undefined,
        api_id: userbotApiId ? parseInt(userbotApiId) : undefined,
        api_hash: userbotApiHash || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      if (data.needs_2fa) {
        setUserbotNeeds2FA(true);
        setUserbotVerifyResult({
          type: 'error',
          message: data.message || 'این حساب دارای رمز عبور دو مرحله‌ای (2FA) است.',
        });
        return;
      }
      if (data.success) {
        setUserbotVerifyResult({
          type: 'success',
          message: data.message || 'اکانت تلگرام با موفقیت متصل گردید.',
        });
        setUserbotConnected(true);
        setUserbotEnabled(true);
        setUserbotNeeds2FA(false);
        if (data.user?.username) setUserbotUsername(data.user.username);
        if (data.user?.first_name) setUserbotFirstName(data.user.first_name);
        if (data.user?.id) setUserbotUserId(data.user.id);
        queryClient.invalidateQueries({ queryKey: ['telegramConfig'] });
      }
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.detail || err?.response?.data?.error || 'کد وارد شده اشتباه یا منقضی است.';
      setUserbotVerifyResult({
        type: 'error',
        message: msg,
      });
    },
  });

  const userbotSessionMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.connectUserbotSession({
        session_string: userbotSessionString,
        api_id: userbotApiId ? parseInt(userbotApiId) : undefined,
        api_hash: userbotApiHash || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      setUserbotSessionResult({
        type: 'success',
        message: data.message || 'اکانت تلگرام با موفقیت متصل گردید.',
      });
      setUserbotConnected(true);
      setUserbotEnabled(true);
      if (data.user) {
        setUserbotUsername(data.user.username || '');
        setUserbotFirstName(data.user.first_name || '');
        setUserbotUserId(data.user.id || null);
        if (data.user.phone) setUserbotPhone(data.user.phone);
      }
      queryClient.invalidateQueries({ queryKey: ['telegramConfig'] });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (err: any) => {
      setUserbotSessionResult({
        type: 'error',
        message: err?.response?.data?.detail || err?.response?.data?.error || 'خطا در اعتبارسنجی رشته سشن',
      });
    },
  });

  const userbotDisconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await settingsApi.disconnectUserbot();
      return res.data;
    },
    onSuccess: (data) => {
      setUserbotConnected(false);
      setUserbotCodeRequested(false);
      setUserbotNeeds2FA(false);
      setUserbotCode('');
      setUserbotPassword2FA('');
      setUserbotLoginResult(null);
      setUserbotVerifyResult({
        type: 'success',
        message: data?.message || 'اتصال اکانت با موفقیت قطع گردید.',
      });
      queryClient.invalidateQueries({ queryKey: ['telegramConfig'] });
    },
    onError: () => {
      setUserbotVerifyResult({
        type: 'error',
        message: 'خطا در قطع ارتباط اکانت تلگرام.',
      });
    },
  });

  if (isConfigLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  const activeProductsCount = productsData?.length || 0;
  const totalTelegramChats = telegramConversations?.length || 0;
  const selectedProduct = productsData?.find((p: any) => p.id === selectedProductId) || productsData?.[0];

  return (
    <div className="space-y-6 pb-20 max-w-6xl mx-auto" dir="rtl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              مرکز اتوماسیون، کانال و فروشگاه تلگرام (Telegram Commerce OS)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-xs">
              OMNICHANNEL 3.0
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            ربات رسمی فروشگاه، منوهای شیشه‌ای اینلاین، انتشار خودکار در کانال، پیام همگانی، اعلان‌های ادمین و وب‌اپلیکیشن
          </p>
        </div>

        <div className="flex items-center gap-2">
          {botUsername && (
            <a
              href={`https://t.me/${botUsername}`}
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition-colors flex items-center gap-1.5"
            >
              <span>مشاهده ربات در تلگرام</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            type="button"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-md shadow-sky-600/20 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saveMutation.isPending ? 'در حال ذخیره...' : 'ذخیره کلیه تنظیمات'}</span>
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center gap-2 shadow-xs animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>کلیه تنظیمات تلگرام (ربات، کانال، پیام همگانی و اعلان‌ها) با موفقیت ذخیره گردید.</span>
        </div>
      )}

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Official Bot Card */}
        <div className="p-4 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500">ربات فروشگاهی (Bot API)</span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-slate-900">
              {botUsername ? `@${botUsername}` : 'غیرفعال'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span
              className={`w-2 h-2 rounded-full ${botUsername ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}
            />
            <span className={botUsername ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
              {botUsername ? 'آنلاین و آماده سفارش‌گیری' : 'نیاز به ثبت توکن'}
            </span>
          </div>
        </div>

        {/* 2. Channel Card */}
        <div className="p-4 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500">کانال فروشگاه تلگرام</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-slate-900">
              {channelId ? channelId : 'تنظیم نشده'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span
              className={`w-2 h-2 rounded-full ${channelId ? 'bg-purple-500' : 'bg-slate-300'}`}
            />
            <span className={channelId ? 'text-purple-700 font-semibold' : 'text-slate-400'}>
              {channelAutoPost ? 'ارسال خودکار فعال' : 'ارسال دستی و زمان‌بندی'}
            </span>
          </div>
        </div>

        {/* 3. Shared Catalog Products */}
        <div className="p-4 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500">کالاهای متصل به کاتالوگ</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold text-slate-900 font-mono">
              {activeProductsCount}
            </span>
            <span className="text-xs text-slate-400">محصول فعال</span>
          </div>
          <p className="text-[11px] text-slate-500 truncate">
            همگام با انبارداری و لینک‌های خرید اینلاین
          </p>
        </div>

        {/* 4. Telegram Interactions */}
        <div className="p-4 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500">مخاطبان و گفتگوها در Inbox</span>
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold text-slate-900 font-mono">
              {totalTelegramChats}
            </span>
            <span className="text-xs text-slate-400">مشتری</span>
          </div>
          <Link
            to="/inbox"
            className="text-[11px] text-sky-600 hover:underline flex items-center gap-1 font-semibold"
          >
            <span>مشاهده در صندوق پیام‌ها</span>
            <ChevronRight className="w-3 h-3 rotate-180" />
          </Link>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-100/80 rounded-2xl text-xs font-semibold overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('bot')}
          className={`py-2 px-3.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'bot'
              ? 'bg-white text-sky-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bot className="w-4 h-4" />
          <span>ربات فروشگاهی (Bot API)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('channel')}
          className={`py-2 px-3.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'channel'
              ? 'bg-white text-purple-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Megaphone className="w-4 h-4 text-purple-600" />
          <span>کانال و انتشار کالا (Channel Auto-Post)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('broadcast')}
          className={`py-2 px-3.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'broadcast'
              ? 'bg-white text-amber-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <SendHorizontal className="w-4 h-4 text-amber-600" />
          <span>پیام همگانی و کمپین (Broadcast)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('alerts_faq')}
          className={`py-2 px-3.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'alerts_faq'
              ? 'bg-white text-rose-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bell className="w-4 h-4 text-rose-600" />
          <span>اعلان‌های ادمین و پاسخ‌های FAQ</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('webapp')}
          className={`py-2 px-3.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'webapp'
              ? 'bg-white text-emerald-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Smartphone className="w-4 h-4 text-emerald-600" />
          <span>مینی‌اپ تلگرام (Mini App / WebApp)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('userbot')}
          className={`py-2 px-3.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'userbot'
              ? 'bg-white text-indigo-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4 text-indigo-600" />
          <span>یوزربات دستیار شخصی (Personal MTProto)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('simulator')}
          className={`py-2 px-3.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'simulator'
              ? 'bg-white text-sky-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>شبیه‌ساز زنده (Live Tester)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('activity')}
          className={`py-2 px-3.5 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            activeTab === 'activity'
              ? 'bg-white text-sky-700 shadow-xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>گفتگوها و پیام مستقیم ({totalTelegramChats})</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* --- TAB 1: Bot API Settings & Official Command Menu --- */}
      {/* ======================================================== */}
      {activeTab === 'bot' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">تنظیمات ربات رسمی تلگرام (Bot API & Keyboards)</h3>
                <p className="text-xs text-slate-400">اتصال با توکن رسمی ربات از BotFather برای منوهای شیشه‌ای و سفارشات</p>
              </div>
            </div>
          </div>

          {/* Server Deployment Topology Selector (DevOps Infrastructure Only) */}
          <div className="border border-slate-200/80 rounded-2xl overflow-hidden bg-slate-50/40">
            <button
              type="button"
              onClick={() => setShowDevopsInfra(!showDevopsInfra)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-600 hover:bg-slate-100/70 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Server className="w-3.5 h-3.5 text-slate-400" />
                <span>تنظیمات پیشرفته زیرساخت سرور و تانل اروپا (مخصوص مدیر سیستم / DevOps)</span>
                {serverLocation === 'iran_tunnel' && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-100 text-indigo-800 font-bold">
                    تانل فعال
                  </span>
                )}
              </div>
              {showDevopsInfra ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {showDevopsInfra && (
              <div className="p-4 border-t border-slate-200/80 bg-white space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Server className="w-4 h-4 text-sky-600" />
                    <span>موقعیت هاست و معماری ارتباط با تلگرام</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {serverLocation === 'foreign' ? 'اتصال مستقیم بدون واسطه' : 'عبور از ریورس‌پراکسی / تانل اروپا'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setServerLocation('foreign')}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      serverLocation === 'foreign'
                        ? 'bg-white border-sky-500 shadow-xs ring-1 ring-sky-500'
                        : 'bg-white/60 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-base">🌍</span>
                        <span className="text-xs font-bold text-slate-800">هاست خارجی (اروپا / بدون واسطه)</span>
                      </div>
                      {serverLocation === 'foreign' && (
                        <span className="w-2 h-2 rounded-full bg-sky-500 ring-4 ring-sky-100" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      سایت روی سرور خارج/اروپا مستقر است. اتصال مستقیم به <code className="text-sky-700 font-mono">api.telegram.org</code> <strong>بدون هیچ‌گونه پروکسی، VPN یا تاخیر</strong>.
                    </p>
                  </div>

                  <div
                    onClick={() => setServerLocation('iran_tunnel')}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      serverLocation === 'iran_tunnel'
                        ? 'bg-white border-indigo-500 shadow-xs ring-1 ring-indigo-500'
                        : 'bg-white/60 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-base">🇮🇷</span>
                        <span className="text-xs font-bold text-slate-800">هاست ایران + تانل به سرور اروپا</span>
                      </div>
                      {serverLocation === 'iran_tunnel' && (
                        <span className="w-2 h-2 rounded-full bg-indigo-500 ring-4 ring-indigo-100" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      سایت روی هاست ایران است و ترافیک تلگرام از طریق ریورس‌پراکسی سرور اروپای شما تانل می‌شود.
                    </p>
                  </div>
                </div>

                {serverLocation === 'iran_tunnel' && (
                  <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-100 space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-indigo-600" />
                        <span>آدرس تانل / ریورس‌پراکسی سرور اروپا (Custom API Base URL)</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowNginxModal(true)}
                        className="text-[11px] text-indigo-700 hover:text-indigo-900 bg-white px-2.5 py-1 rounded-lg border border-indigo-200 font-bold transition-colors flex items-center gap-1 shadow-2xs"
                      >
                        <span>مشاهده کانفیگ Nginx اروپا</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={apiBaseUrl}
                        onChange={(e) => setApiBaseUrl(e.target.value)}
                        placeholder="https://tg-mirror.yourdomain.com"
                        className="flex-1 px-3 py-2 border border-indigo-200 rounded-xl bg-white font-mono text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        dir="ltr"
                      />
                      <button
                        type="button"
                        onClick={() => pingMutation.mutate()}
                        disabled={pingMutation.isPending}
                        className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1 shrink-0"
                      >
                        <Activity className={`w-3.5 h-3.5 ${pingMutation.isPending ? 'animate-spin' : ''}`} />
                        <span>{pingMutation.isPending ? 'در حال پینگ...' : 'تست اتصال به تانل'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Token Input & Verify */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-slate-400" />
                <span>توکن ربات تلگرام (Telegram Bot Token) *</span>
              </label>
              <a
                href="https://t.me/BotFather"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-sky-600 hover:underline flex items-center gap-1 font-medium"
              >
                <span>دریافت توکن رسمی از BotFather@</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="relative">
              <input
                type={showToken ? 'text' : 'password'}
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder="123456789:ABCdefGHIjklMNOpqrSTUvwxYZ..."
                className="w-full px-3 py-2.5 pl-10 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white font-mono text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute left-3 top-3 text-slate-400 hover:text-slate-600"
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Anti-Filter Bypass Card */}
            <div className="p-3.5 bg-gradient-to-r from-sky-50/90 to-cyan-50/80 rounded-2xl border border-sky-100/90 flex items-start gap-3">
              <input
                type="checkbox"
                id="bypassFilterToggle"
                checked={bypassFilter}
                onChange={(e) => setBypassFilter(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
              />
              <label htmlFor="bypassFilterToggle" className="text-xs cursor-pointer flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sky-950 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-sky-600" />
                    <span>دور زدن خودکار فیلترینگ و اتصال تضمینی</span>
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-black bg-sky-200/80 text-sky-800">
                    فعال
                  </span>
                </div>
                <p className="text-[11px] text-sky-800/80 mt-1 leading-relaxed">
                  سیستم به صورت خودکار ارتباط با سرورهای تلگرام را برای پایداری و بدون قطعی تضمین می‌کند.
                </p>
              </label>
            </div>

            {/* Action Buttons: Verify, Webhook, Set Official Commands */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => verifyBotMutation.mutate()}
                disabled={verifyBotMutation.isPending || !botToken}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${verifyBotMutation.isPending ? 'animate-spin' : ''}`} />
                <span>{verifyBotMutation.isPending ? 'در حال بررسی...' : 'اعتبارسنجی و اتصال توکن'}</span>
              </button>

              <button
                type="button"
                onClick={() => webhookMutation.mutate()}
                disabled={webhookMutation.isPending || !botToken}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                <LinkIcon className="w-3.5 h-3.5 text-sky-600" />
                <span>{webhookMutation.isPending ? 'در حال فعال‌سازی...' : 'تنظیم وب‌هوک آنی'}</span>
              </button>

              <button
                type="button"
                onClick={() => setCommandsMutation.mutate()}
                disabled={setCommandsMutation.isPending || !botToken}
                className="px-4 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 hover:from-indigo-100 hover:to-purple-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                <span>{setCommandsMutation.isPending ? 'در حال تنظیم منو...' : 'ثبت منوی دستورات رسمی تلگرام (/)'}</span>
              </button>
            </div>

            {verifyResult && (
              <div
                className={`p-3.5 rounded-2xl text-xs flex items-start gap-2.5 ${
                  verifyResult.type === 'success'
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-rose-50 text-rose-900 border border-rose-200'
                }`}
              >
                {verifyResult.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-bold">{verifyResult.message}</span>
                    {verifyResult.type === 'success' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                        {verifyResult.bot_info?.username ? `@${verifyResult.bot_info.username}` : 'متصل'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {commandsResult && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  commandsResult.type === 'success'
                    ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>{commandsResult.message}</span>
              </div>
            )}
          </div>

          {/* Automation Rules Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={catalogEnabled}
                onChange={(e) => setCatalogEnabled(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
              />
              <div className="text-xs">
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-sky-600" />
                  <span>کاتالوگ محصولات شیشه‌ای (Inline Buttons)</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  خریدار می‌تواند بدون نیاز به خروج از تلگرام محصولات را ورق زده، رنگ و سایز را انتخاب کرده و پرداخت کند.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={trackingEnabled}
                onChange={(e) => setTrackingEnabled(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
              />
              <div className="text-xs">
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-sky-600" />
                  <span>استعلام و پیگیری خودکار سفارشات</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  مشتری فقط با ارسال شماره سفارش یا کد رهگیری، وضعیت فاکتور و موقعیت بسته پستی خود را مشاهده می‌کند.
                </p>
              </div>
            </label>
          </div>

          {/* Welcome Message Customizer */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              متن پیام خوش‌آمدگویی استارت ربات (/start)
            </label>
            <textarea
              rows={3}
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              placeholder="سلام {name} عزیز! به فروشگاه {shop} خوش آمدید..."
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-2xl bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none leading-relaxed text-slate-800"
            />
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* --- TAB 2: Channel Auto-Post & Publishing --- */}
      {/* ======================================================== */}
      {activeTab === 'channel' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                <Megaphone className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">کانال تلگرام و انتشار کالا (Channel Auto-Post)</h3>
                <p className="text-xs text-slate-400">ارسال خودکار و دستی محصولات فروشگاه به کانال تلگرام به همراه عکس و دکمه‌های خرید</p>
              </div>
            </div>
          </div>

          {/* Setup Guide Alert */}
          <div className="p-4 bg-purple-50/70 border border-purple-200/80 rounded-2xl text-xs text-purple-900 space-y-1.5 leading-relaxed">
            <p className="font-bold flex items-center gap-1.5 text-purple-800">
              <Info className="w-4 h-4 text-purple-600 shrink-0" />
              <span>نحوه اتصال ربات به کانال تلگرام فروشگاه:</span>
            </p>
            <ol className="list-decimal list-inside space-y-1 text-slate-700 pr-1 text-[11px]">
              <li>وارد کانال تلگرام خود شده و به بخش <strong>Administrators (مدیران)</strong> بروید.</li>
              <li>ربات خود (<code>@{botUsername || 'ربات_شما'}</code>) را به عنوان ادمین با دسترسی ارسال پیام (Post Messages) اضافه کنید.</li>
              <li>آیدی کانال خود را (مانند <code>@MyStoreChannel</code>) در کادر زیر وارد و دکمه ذخیره را بزنید.</li>
            </ol>
          </div>

          {/* Channel Settings Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                آیدی عمومی یا شناسه عددی کانال تلگرام *
              </label>
              <input
                type="text"
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                placeholder="@MyStoreChannel یا -1001234567890"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white font-mono text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                dir="ltr"
              />
            </div>

            <div className="flex items-center pt-6">
              <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer w-full">
                <input
                  type="checkbox"
                  checked={channelAutoPost}
                  onChange={(e) => setChannelAutoPost(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                />
                <div className="text-xs">
                  <p className="font-bold text-slate-800">ارسال خودکار محصولات جدید به کانال</p>
                  <p className="text-[10px] text-slate-500">هر کالای جدیدی که در فروشگاه ثبت شود، بلافاصله در کانال منتشر می‌گردد.</p>
                </div>
              </label>
            </div>
          </div>

          {/* Interactive Single Product Publisher */}
          <div className="p-5 rounded-3xl bg-slate-50/70 border border-slate-200/90 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-purple-600" />
              <span>انتشار کالا در کانال تلگرام (Publish to Channel)</span>
            </h4>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Product Selector Form */}
              <div className="lg:col-span-7 space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">انتخاب کالا از کاتالوگ فروشگاه</label>
                  <select
                    value={selectedProductId || (productsData?.[0]?.id ?? '')}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  >
                    {productsData?.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.price ? `${parseInt(p.price).toLocaleString()} تومان` : 'بدون قیمت'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">متن توضیحات سفارشی یا هشتگ‌ها (اختیاری)</label>
                  <textarea
                    rows={3}
                    value={channelCustomCaption}
                    onChange={(e) => setChannelCustomCaption(e.target.value)}
                    placeholder="کیفیت فوق‌العاده، دوخت تمیز، ارسال سریع به تمام نقاط ایران..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none leading-relaxed"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => postChannelMutation.mutate()}
                  disabled={postChannelMutation.isPending || !channelId}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-2 shadow-xs"
                >
                  <Send className={`w-3.5 h-3.5 ${postChannelMutation.isPending ? 'animate-spin' : ''}`} />
                  <span>{postChannelMutation.isPending ? 'در حال ارسال به کانال...' : 'انتشار مستقیم در کانال تلگرام'}</span>
                </button>

                {channelPostResult && (
                  <div
                    className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                      channelPostResult.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {channelPostResult.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>{channelPostResult.message}</span>
                  </div>
                )}
              </div>

              {/* Visual Telegram Post Preview */}
              <div className="lg:col-span-5">
                <div className="bg-slate-900 rounded-2xl p-3.5 text-white shadow-md border border-slate-800 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-[10px] text-slate-400">
                    <span>پیش‌نمایش پست در کانال</span>
                    <span className="font-mono text-purple-400">{channelId || '@YourChannel'}</span>
                  </div>

                  <div className="p-3 bg-slate-800/80 rounded-xl space-y-2 border border-slate-700/50">
                    <p className="font-bold text-sky-300">
                      🛍️ {selectedProduct?.name || 'تی‌شرت نخی اسپرت'}
                    </p>
                    <p className="text-[11px] text-emerald-300 font-mono font-bold">
                      💰 قیمت: {selectedProduct?.price ? `${parseInt(selectedProduct.price).toLocaleString()} تومان` : '۳۵۰,۰۰۰ تومان'}
                    </p>
                    <p className="text-[10px] text-slate-300 leading-relaxed whitespace-pre-line">
                      {channelCustomCaption || selectedProduct?.description || 'دوخت صنعتی با کیفیت، جنس پنبه صددرصد درجه یک، تن‌خور بسیار شیک'}
                    </p>
                    <p className="text-[10px] text-sky-400 font-mono">
                      🆔 {channelId || '@YourChannel'}
                    </p>
                  </div>

                  {/* Inline Buttons Mockup */}
                  <div className="space-y-1 pt-1">
                    <div className="p-2 rounded-xl bg-purple-600/30 border border-purple-500/40 text-purple-200 text-center font-bold text-[10px] flex items-center justify-center gap-1">
                      <span>🛒 خرید آنلاین و پرداخت</span>
                      <ExternalLink className="w-3 h-3" />
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <div className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 text-center text-[10px]">
                        🤖 انتخاب سایز در ربات
                      </div>
                      <div className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 text-center text-[10px]">
                        📦 پیگیری سفارشات
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* --- TAB 3: Broadcast & Marketing Campaigns --- */}
      {/* ======================================================== */}
      {activeTab === 'broadcast' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <SendHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">پیام همگانی و کمپین‌های بازاریابی (Broadcast Notifications)</h3>
                <p className="text-xs text-slate-400">ارسال کدهای تخفیف، جشنواره‌های فصلی و اطلاعیه‌ها به تمام مخاطبان تلگرام شما</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
              MARKETING 2.0
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Form */}
            <div className="lg:col-span-7 space-y-4 text-xs">
              {/* Audience Filter */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-amber-600" />
                  <span>جامعه هدف مخاطبان</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setBroadcastFilter('all')}
                    className={`py-2 px-3 rounded-xl border text-center transition-all ${
                      broadcastFilter === 'all'
                        ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    همه مخاطبان ربات
                  </button>
                  <button
                    type="button"
                    onClick={() => setBroadcastFilter('with_orders')}
                    className={`py-2 px-3 rounded-xl border text-center transition-all ${
                      broadcastFilter === 'with_orders'
                        ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    خریداران قطعی
                  </button>
                  <button
                    type="button"
                    onClick={() => setBroadcastFilter('abandoned_cart')}
                    className={`py-2 px-3 rounded-xl border text-center transition-all ${
                      broadcastFilter === 'abandoned_cart'
                        ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    سبدهای پرداخت‌نشده
                  </button>
                </div>
              </div>

              {/* Message Content */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  متن پیام اطلاعیه / تخفیف (پشتیبانی از HTML) *
                </label>
                <textarea
                  rows={4}
                  value={broadcastText}
                  onChange={(e) => setBroadcastText(e.target.value)}
                  placeholder="سلام {name} عزیز! 🌸 جشنواره پایان فصل شروع شد. با کد تخفیف SUMMER20 از ۲۰٪ تخفیف روی تمام کارها بهره‌مند شوید..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-2xl bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none leading-relaxed"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  متغیرها: {'{name}'} (نام خریدار)، {'{shop}'} (نام فروشگاه)
                </p>
              </div>

              {/* Optional Photo URL */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                  <span>آدرس تصویر بنر تخفیف (اختیاری)</span>
                </label>
                <input
                  type="text"
                  value={broadcastPhoto}
                  onChange={(e) => setBroadcastPhoto(e.target.value)}
                  placeholder="https://yourdomain.com/banner.jpg"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white font-mono text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  dir="ltr"
                />
              </div>

              {/* Call-to-action Button */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">عنوان دکمه شیشه‌ای (اختیاری)</label>
                  <input
                    type="text"
                    value={broadcastBtnText}
                    onChange={(e) => setBroadcastBtnText(e.target.value)}
                    placeholder="🎁 مشاهده حراج و خرید"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">لینک دکمه (URL)</label>
                  <input
                    type="text"
                    value={broadcastBtnUrl}
                    onChange={(e) => setBroadcastBtnUrl(e.target.value)}
                    placeholder="https://commerceflow.ir/shop/myshop"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white font-mono text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Broadcast Action Button */}
              <button
                type="button"
                onClick={() => broadcastMutation.mutate()}
                disabled={broadcastMutation.isPending || !broadcastText.trim()}
                className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-2 shadow-xs"
              >
                <Send className={`w-3.5 h-3.5 ${broadcastMutation.isPending ? 'animate-spin' : ''}`} />
                <span>{broadcastMutation.isPending ? 'در حال ارسال پیام‌ها...' : 'ارسال پیام همگانی به مخاطبان'}</span>
              </button>

              {broadcastResult && (
                <div
                  className={`p-3.5 rounded-2xl text-xs space-y-1.5 ${
                    broadcastResult.success
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                      : 'bg-rose-50 text-rose-900 border border-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {broadcastResult.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                    )}
                    <span>{broadcastResult.message}</span>
                  </div>
                  {broadcastResult.total_targets !== undefined && (
                    <div className="flex items-center gap-3 text-[11px] text-slate-600 pt-1">
                      <span>کل مخاطبان: <b>{broadcastResult.total_targets}</b></span>
                      <span className="text-emerald-700">ارسال موفق: <b>{broadcastResult.sent_count}</b></span>
                      {broadcastResult.failed_count > 0 && (
                        <span className="text-rose-600">ناموفق: <b>{broadcastResult.failed_count}</b></span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Live Visual Preview */}
            <div className="lg:col-span-5">
              <div className="bg-slate-900 rounded-2xl p-4 text-white shadow-md border border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-[10px] text-slate-400">
                  <span>پیش‌نمایش پیام دریافتی کاربر در تلگرام</span>
                  <span className="text-sky-400">Telegram Client</span>
                </div>

                <div className="p-3.5 bg-sky-600 rounded-2xl rounded-br-xs text-white text-xs space-y-2 shadow-sm leading-relaxed whitespace-pre-line">
                  <p>
                    {broadcastText.replace('{name}', 'سارا محمدی').replace('{shop}', 'فروشگاه ما') ||
                      'سلام سارا محمدی عزیز! 🌸 جشنواره تخفیف فصلی شروع شد.'}
                  </p>
                  <span className="text-[9px] text-sky-200 block text-left">18:40 ✓✓</span>
                </div>

                {broadcastBtnText && (
                  <div className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-center font-bold text-xs flex items-center justify-center gap-1.5 transition-colors">
                    <span>{broadcastBtnText}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* --- TAB 4: Admin Live Alerts & Smart FAQs --- */}
      {/* ======================================================== */}
      {activeTab === 'alerts_faq' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">سامانه اعلان‌های زنده ادمین و پاسخ‌های هوشمند (Smart FAQ)</h3>
                <p className="text-xs text-slate-400">دریافت لحظه‌ای پیام سفارشات در تلگرام ادمین و پاسخ خودکار به سوالات پرتکرار خریداران</p>
              </div>
            </div>
          </div>

          {/* Section 1: Admin Alert Setup */}
          <div className="p-5 rounded-2xl bg-rose-50/50 border border-rose-100 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-rose-600" />
                <span>تنظیم چت یا کانال اختصاصی ادمین (Admin Alert Chat)</span>
              </h4>
              <button
                type="button"
                onClick={() => testAdminAlertMutation.mutate()}
                disabled={testAdminAlertMutation.isPending || !adminChatId}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1 shadow-xs"
              >
                <Zap className={`w-3.5 h-3.5 ${testAdminAlertMutation.isPending ? 'animate-spin' : ''}`} />
                <span>{testAdminAlertMutation.isPending ? 'در حال ارسال تست...' : 'تست ارسال هشدار به ادمین'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  شناسه عددی اکانت یا کانال اختصاصی ادمین (Chat ID) *
                </label>
                <input
                  type="text"
                  value={adminChatId}
                  onChange={(e) => setAdminChatId(e.target.value)}
                  placeholder="مثال: 987654321 یا -1001987654321"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white font-mono text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
                  dir="ltr"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  💡 می‌توانید شناسه عددی تلگرام خود را از ربات <code>@userinfobot</code> در تلگرام دریافت کنید.
                </p>
              </div>

              {/* Alert Toggles */}
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyAdminNewOrder}
                    onChange={(e) => setNotifyAdminNewOrder(e.target.checked)}
                    className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500"
                  />
                  <span className="text-xs font-semibold text-slate-800">اعلان فوری ثبت سفارش خرید جدید</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyAdminReceipt}
                    onChange={(e) => setNotifyAdminReceipt(e.target.checked)}
                    className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500"
                  />
                  <span className="text-xs font-semibold text-slate-800">اعلان آپلود تصویر فیش کارت‌به‌کارت جدید</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyAdminSupport}
                    onChange={(e) => setNotifyAdminSupport(e.target.checked)}
                    className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500"
                  />
                  <span className="text-xs font-semibold text-slate-800">اعلان درخواست گفتگوی زنده با ادمین</span>
                </label>
              </div>
            </div>

            {adminAlertResult && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  adminAlertResult.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{adminAlertResult.message}</span>
              </div>
            )}
          </div>

          {/* Section 2: Smart FAQs Customizer */}
          <div className="space-y-4 pt-2">
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-sky-600" />
              <span>پاسخ‌های آماده هوشمند به سوالات متداول (FAQ Policy Engine)</span>
            </h4>
            <p className="text-[11px] text-slate-500">
              این متن‌ها هم در منوی شیشه‌ای ربات و هم در صورت پرسیدن کلمات کلیدی توسط خریدار در چت، به صورت خودکار پاسخ داده می‌شوند.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  🚚 هزینه و نحوه ارسال سفارش‌ها
                </label>
                <textarea
                  rows={3}
                  value={faqShipping}
                  onChange={(e) => setFaqShipping(e.target.value)}
                  placeholder="ارسال سفارش‌ها به سراسر کشور با پست پیشتاز و تیپاکس ظرف ۲ الی ۴ روز کاری..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none leading-relaxed"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  🔄 شرایط تعویض و مرجوعی کالا
                </label>
                <textarea
                  rows={3}
                  value={faqReturns}
                  onChange={(e) => setFaqReturns(e.target.value)}
                  placeholder="امکان تعویض سایز یا مدل تا ۴۸ ساعت پس از دریافت کالا وجود دارد..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none leading-relaxed"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  📏 راهنمای سایزبندی و انتخاب سایز
                </label>
                <textarea
                  rows={3}
                  value={faqSizes}
                  onChange={(e) => setFaqSizes(e.target.value)}
                  placeholder="تمامی محصولات دارای جدول اندازه‌گیری دقیق سانتی‌متر هستند..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none leading-relaxed"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  📍 ساعت کاری، آدرس و راه‌های ارتباطی
                </label>
                <textarea
                  rows={3}
                  value={faqContact}
                  onChange={(e) => setFaqContact(e.target.value)}
                  placeholder="پاسخگویی تلفنی از ۹ الی ۱۸، پشتیبانی تلگرام به صورت ۲۴ ساعته..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none leading-relaxed"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* --- TAB 5: Telegram Mini App / WebApp --- */}
      {/* ======================================================== */}
      {activeTab === 'webapp' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">مینی‌اپ تلگرام (Telegram Mini App / WebApp)</h3>
                <p className="text-xs text-slate-400">فروشگاه اختصاصی واکنش‌گرا که مستقیماً داخل پنجره تلگرام باز می‌شود</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              MINI APP 1.0
            </span>
          </div>

          <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl text-xs text-emerald-950 space-y-1.5 leading-relaxed">
            <p className="font-bold flex items-center gap-1.5 text-emerald-800">
              <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>تجربه خرید مدرن بدون نیاز به مرورگر خارجی:</span>
            </p>
            <p className="text-slate-700">
              با فعال‌سازی دکمه وب‌اپلیکیشن (WebApp)، کاربر وقتی روی دکمه «📱 وب‌اپلیکیشن فروشگاه» در ربات کلیک کند، کل ویترین و سبد خرید فروشگاه شما به شکل یک اپلیکیشن بومی در پایین تلگرام باز می‌شود و کاربر با نهایت سرعت خرید خود را نهایی می‌سازد.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                آدرس اختصاصی وب‌اپلیکیشن فروشگاه (URL)
              </label>
              <input
                type="text"
                value={webappUrl}
                onChange={(e) => setWebappUrl(e.target.value)}
                placeholder="https://commerceflow.ir/shop/myshop"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white font-mono text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                dir="ltr"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                در صورت خالی گذاشتن، آدرس پیش‌فرض فروشگاه اختصاصی شما در CommerceFlow قرار می‌گیرد.
              </p>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                لینک مستقیم استارت مینی‌اپ در کانال و استوری تلگرام
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={`https://t.me/${botUsername || 'YourBot'}?startapp=store`}
                  className="flex-1 px-3 py-2.5 border border-slate-200 rounded-xl bg-slate-100 font-mono text-xs text-slate-600"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`https://t.me/${botUsername || 'YourBot'}?startapp=store`);
                  }}
                  className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors"
                >
                  کپی لینک
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* --- TAB 6: Userbot Settings --- */}
      {/* ======================================================== */}
      {activeTab === 'userbot' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-slate-900">دستیار اکانت شخصی (Telegram Userbot - اتصال واقعی MTProto)</h2>
                <p className="text-[11px] text-slate-400">اتصال مستقیم شماره ادمین از طریق پروتکل رسمی MTProto به تلگرام و انتقال پیوی به اینباکس</p>
              </div>
            </div>
            {userbotConnected && (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>سشن فعال و تایید شده</span>
              </span>
            )}
          </div>

          <div className="p-4 bg-indigo-50/60 border border-indigo-200/80 rounded-2xl text-xs text-indigo-900 space-y-1.5 leading-relaxed">
            <p className="font-bold flex items-center gap-1.5 text-indigo-800">
              <Radio className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>اتصال رسمی اکانت شخصی تلگرام (بدون جعل و بدون شبیه‌سازی)</span>
            </p>
            <p className="text-slate-600">
              با اتصال اکانت شخصی، پیام‌های خریدارانی که مستقیماً به آیدی شخصی ادمین پیام می‌دهند، به صورت لحظه‌ای به <strong>صندوق پیام‌های متمرکز (Inbox)</strong> منتقل می‌شود.
            </p>
          </div>

          {userbotConnected ? (
            <div className="p-4 bg-gradient-to-r from-emerald-50/90 to-teal-50/80 border border-emerald-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                    {userbotFirstName ? userbotFirstName[0] : <Users className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-xs">{userbotFirstName || 'اکانت تلگرام'}</span>
                      {userbotUsername && (
                        <span className="text-[11px] text-sky-700 font-mono" dir="ltr">@{userbotUsername}</span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 font-mono" dir="ltr">{userbotPhone || 'شماره ثبت شده'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => userbotDisconnectMutation.mutate()}
                    disabled={userbotDisconnectMutation.isPending}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all disabled:opacity-50"
                  >
                    {userbotDisconnectMutation.isPending ? 'در حال خروج...' : 'قطع اتصال و خروج از اکانت'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex rounded-2xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setUserbotLoginMode('session')}
                  className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-2 ${
                    userbotLoginMode === 'session'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>ورود مستقیم با رشته سشن (StringSession)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUserbotLoginMode('phone')}
                  className={`flex-1 py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-2 ${
                    userbotLoginMode === 'phone'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>دریافت کد در تلگرام (شماره موبایل)</span>
                </button>
              </div>

              {userbotLoginMode === 'session' && (
                <div className="space-y-3.5 p-4 bg-slate-50/80 rounded-2xl border border-indigo-100 animate-in fade-in">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-indigo-600" />
                      <span>رشته سشن تلگرام (StringSession) *</span>
                    </label>
                    <textarea
                      rows={3}
                      value={userbotSessionString}
                      onChange={(e) => setUserbotSessionString(e.target.value)}
                      placeholder="رشته سشن خود را اینجا وارد کنید..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-mono text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      dir="ltr"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => userbotSessionMutation.mutate()}
                    disabled={userbotSessionMutation.isPending || !userbotSessionString.trim()}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 ${userbotSessionMutation.isPending ? 'animate-spin' : ''}`} />
                    <span>{userbotSessionMutation.isPending ? 'در حال اعتبارسنجی سشن...' : 'اتصال آنی با رشته سشن'}</span>
                  </button>
                </div>
              )}

              {userbotLoginMode === 'phone' && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">شماره موبایل تلگرام ادمین (فرمت بین‌المللی) *</label>
                      <input
                        type="text"
                        value={userbotPhone}
                        onChange={(e) => setUserbotPhone(e.target.value)}
                        placeholder="+989123456789"
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white text-left font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                        dir="ltr"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => userbotLoginMutation.mutate()}
                        disabled={userbotLoginMutation.isPending || !userbotPhone}
                        className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <Send className={`w-3.5 h-3.5 ${userbotLoginMutation.isPending ? 'animate-spin' : ''}`} />
                        <span>{userbotLoginMutation.isPending ? 'در حال ارسال کد...' : 'دریافت کد تایید از تلگرام'}</span>
                      </button>
                    </div>
                  </div>

                  {userbotCodeRequested && (
                    <div className="p-4 bg-slate-50 rounded-2xl border border-indigo-200 space-y-3.5 animate-in fade-in">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={userbotCode}
                          onChange={(e) => setUserbotCode(e.target.value)}
                          placeholder="کد ۵ رقمی تلگرام"
                          className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-center font-mono text-sm tracking-widest bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          dir="ltr"
                        />
                        <button
                          type="button"
                          onClick={() => userbotVerifyMutation.mutate()}
                          disabled={userbotVerifyMutation.isPending || !userbotCode}
                          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                        >
                          <span>{userbotVerifyMutation.isPending ? 'در حال اعتبارسنجی...' : 'تایید و اتصال به تلگرام'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* --- TAB 7: Live Simulator --- */}
      {/* ======================================================== */}
      {activeTab === 'simulator' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-bold text-sm text-slate-900">شبیه‌ساز زنده تعاملات ربات و دکمه‌های شیشه‌ای</h2>
              <p className="text-[11px] text-slate-400">تست کلیک روی دکمه‌های اینلاین، کاتالوگ، استعلام رهگیری، دیپ‌لینک و سوالات متداول</p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
              INTERACTIVE TEST
            </span>
          </div>

          {/* Quick Scenario Triggers */}
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setSimAction('command_start');
                simulateMutation.mutate({ event_type: 'command_start', text: '/start' });
              }}
              disabled={simulateMutation.isPending}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 font-bold transition-all flex items-center gap-1.5"
            >
              <span>🚀 دستور /start</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSimAction('callback_catalog');
                simulateMutation.mutate({ event_type: 'callback_catalog', callback_data: 'tg_action:catalog:0' });
              }}
              disabled={simulateMutation.isPending}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 font-bold transition-all flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-sky-600" />
              <span>🛍️ کاتالوگ شیشه‌ای</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSimAction('callback_faq');
                simulateMutation.mutate({ event_type: 'callback_faq', callback_data: 'tg_action:faq' });
              }}
              disabled={simulateMutation.isPending}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 font-bold transition-all flex items-center gap-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
              <span>ℹ️ سوالات متداول (FAQ)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSimAction('callback_orders');
                simulateMutation.mutate({ event_type: 'callback_orders', callback_data: 'tg_action:my_orders' });
              }}
              disabled={simulateMutation.isPending}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 font-bold transition-all flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>📦 پیگیری سفارشات</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSimAction('callback_payment');
                simulateMutation.mutate({ event_type: 'callback_payment', callback_data: 'tg_action:payment_info' });
              }}
              disabled={simulateMutation.isPending}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 font-bold transition-all flex items-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
              <span>💳 اطلاعات کارت</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSimAction('photo_receipt');
                simulateMutation.mutate({ event_type: 'photo_receipt', text: 'فیش واریزی بانک برای سفارش CF-1001' });
              }}
              disabled={simulateMutation.isPending}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-700 font-bold transition-all flex items-center gap-1.5"
            >
              <span>🧾 ارسال تصویر فیش</span>
            </button>
          </div>

          {/* Telegram Window Mockup */}
          <div className="bg-slate-900 rounded-3xl p-5 text-white shadow-xl border border-slate-800 space-y-4 max-w-2xl mx-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-sky-500 to-cyan-400 flex items-center justify-center font-bold text-white shadow-md">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-xs text-white">
                      {botTitle || 'ربات رسمی فروشگاه'}
                    </span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {botUsername ? `@${botUsername}` : 'آنلاین - bot'}
                  </span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-sky-400 font-mono">
                Live Simulator
              </span>
            </div>

            {/* Chat Bubbles */}
            <div className="space-y-3 min-h-[160px] flex flex-col justify-end">
              <div className="flex justify-end">
                <div className="max-w-[80%] bg-sky-600 text-white rounded-2xl rounded-br-xs px-3.5 py-2 text-xs shadow-sm">
                  <p>
                    {simAction === 'command_start'
                      ? '/start'
                      : simAction === 'callback_faq'
                      ? 'ℹ️ راهنمای خرید و سوالات متداول'
                      : simAction === 'photo_receipt'
                      ? '📷 [ارسال تصویر فیش واریز]'
                      : simAction.replace('callback_', 'گزینه: ')}
                  </p>
                  <span className="text-[9px] text-sky-200 block text-left mt-0.5">18:45 ✓✓</span>
                </div>
              </div>

              {simulateMutation.isPending ? (
                <div className="flex justify-start">
                  <div className="bg-slate-800 text-slate-300 rounded-2xl rounded-bl-xs px-4 py-2.5 text-xs flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
                    <span>ربات در حال پاسخگویی...</span>
                  </div>
                </div>
              ) : simResult ? (
                <div className="flex flex-col items-start gap-2 max-w-[90%]">
                  <div className="bg-slate-800 text-slate-100 rounded-2xl rounded-bl-xs px-4 py-3 text-xs shadow-sm leading-relaxed whitespace-pre-line border border-slate-700/60">
                    <p>{simResult.reply_text || simResult.reply_dm_text}</p>
                  </div>

                  {simResult.reply_markup?.inline_keyboard && (
                    <div className="w-full space-y-1.5 pt-1">
                      {simResult.reply_markup.inline_keyboard.map((row: any[], rIdx: number) => (
                        <div key={rIdx} className="grid grid-flow-col gap-1.5 auto-cols-fr">
                          {row.map((btn: any, bIdx: number) =>
                            btn.url || btn.web_app?.url ? (
                              <a
                                key={bIdx}
                                href={btn.url || btn.web_app?.url}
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
                                  simulateMutation.mutate({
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
                <div className="text-center py-8 text-slate-500 text-xs">
                  یکی از گزینه‌های بالا را انتخاب کنید تا پاسخ زنده ربات را در این بخش مشاهده فرمایید.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* --- TAB 8: Recent Activity & Direct Message --- */}
      {/* ======================================================== */}
      {activeTab === 'activity' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-bold text-sm text-slate-900">تعاملات و مخاطبان اخیر تلگرام</h2>
              <p className="text-[11px] text-slate-400">فهرست مخاطبان، پیام‌ها و امکان ارسال پیام مستقیم به خریدار</p>
            </div>
            <button
              type="button"
              onClick={() => setDirectMsgOpen(true)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>ارسال پیام مستقیم به مشتری</span>
            </button>
          </div>

          {telegramConversations.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs space-y-2">
              <Bot className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-semibold">هنوز پیامی از کانال تلگرام دریافت نشده است.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {telegramConversations.map((conv: any) => (
                <div key={conv.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                      {conv.channel === 'telegram_userbot' ? (
                        <Users className="w-4 h-4" />
                      ) : (
                        <Bot className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {conv.customer?.full_name || 'کاربر تلگرام'}
                        </span>
                        {conv.customer?.telegram_username && (
                          <span className="text-[10px] text-sky-600 font-mono" dir="ltr">
                            @{conv.customer.telegram_username}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            conv.channel === 'telegram_userbot'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {conv.channel === 'telegram_userbot' ? 'اکانت شخصی' : 'ربات رسمی'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-md">
                        {conv.last_message || 'مکالمه بدون پیام متنی'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDirectMsgRecipient(conv.customer?.telegram_chat_id || conv.customer?.phone || '');
                        setDirectMsgOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1"
                    >
                      <Send className="w-3 h-3 text-sky-600" />
                      <span>ارسال پیام</span>
                    </button>

                    <Link
                      to="/inbox"
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:text-sky-600 hover:border-sky-300 text-xs font-semibold transition-colors flex items-center gap-1 shrink-0"
                    >
                      <span>ورود به Inbox</span>
                      <ArrowRight className="w-3 h-3 rotate-180" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Direct Message Modal */}
      {directMsgOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-sky-600" />
                <h3 className="font-bold text-sm text-slate-900">ارسال پیام مستقیم در تلگرام</h3>
              </div>
              <button
                type="button"
                onClick={() => setDirectMsgOpen(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  شناسه چت یا شماره مخاطب (Chat ID / Phone) *
                </label>
                <input
                  type="text"
                  value={directMsgRecipient}
                  onChange={(e) => setDirectMsgRecipient(e.target.value)}
                  placeholder="مثال: 123456789 یا +98912..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white font-mono text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">ارسال از طریق</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDirectMsgSenderType('bot')}
                    className={`py-2 px-3 rounded-xl border text-center font-bold transition-all ${
                      directMsgSenderType === 'bot'
                        ? 'bg-sky-50 border-sky-300 text-sky-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    🤖 ربات رسمی فروشگاه
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirectMsgSenderType('userbot')}
                    className={`py-2 px-3 rounded-xl border text-center font-bold transition-all ${
                      directMsgSenderType === 'userbot'
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    👤 یوزربات اکانت شخصی
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">متن پیام *</label>
                <textarea
                  rows={4}
                  value={directMsgText}
                  onChange={(e) => setDirectMsgText(e.target.value)}
                  placeholder="متن پیام خود را برای مشتری بنویسید..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none leading-relaxed"
                />
              </div>

              {directMsgSuccess && (
                <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>پیام با موفقیت در تلگرام ارسال شد.</span>
                </div>
              )}

              {directMsgError && (
                <div className="p-3 bg-rose-50 text-rose-800 rounded-xl border border-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{directMsgError}</span>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDirectMsgOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => sendDirectMsgMutation.mutate()}
                disabled={sendDirectMsgMutation.isPending || !directMsgRecipient || !directMsgText}
                className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
              >
                <Send className={`w-3.5 h-3.5 ${sendDirectMsgMutation.isPending ? 'animate-spin' : ''}`} />
                <span>{sendDirectMsgMutation.isPending ? 'در حال ارسال...' : 'ارسال پیام'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Nginx Europe Tunnel Configuration Modal */}
      {showNginxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Server className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">کانفیگ Nginx سرور اروپا (تانل ریورس‌پراکسی به تلگرام)</h3>
                  <p className="text-[11px] text-slate-400">کافیست این چند خط را در فایل کانفیگ Nginx هاست اروپای خود قرار دهید</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowNginxModal(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="relative">
                <pre
                  dir="ltr"
                  className="p-4 bg-slate-900 text-slate-100 rounded-2xl font-mono text-[11px] leading-relaxed overflow-x-auto border border-slate-800"
                >
{`server {
    listen 80;
    listen 443 ssl;
    server_name tg-mirror.yourdomain.com;

    location / {
        proxy_pass https://api.telegram.org/;
        proxy_ssl_server_name on;
        proxy_set_header Host api.telegram.org;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_connect_timeout 30s;
        proxy_read_timeout 90s;
        proxy_send_timeout 90s;
    }
}`}
                </pre>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`server {
    listen 80;
    listen 443 ssl;
    server_name tg-mirror.yourdomain.com;

    location / {
        proxy_pass https://api.telegram.org/;
        proxy_ssl_server_name on;
        proxy_set_header Host api.telegram.org;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_connect_timeout 30s;
        proxy_read_timeout 90s;
        proxy_send_timeout 90s;
    }
}`);
                    setCopiedNginx(true);
                    setTimeout(() => setCopiedNginx(false), 2000);
                  }}
                  className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold flex items-center gap-1 transition-colors border border-slate-700"
                >
                  {copiedNginx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedNginx ? 'کپی شد!' : 'کپی کانفیگ'}</span>
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowNginxModal(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
              >
                بستن پنجره
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
