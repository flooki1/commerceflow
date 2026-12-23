import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { superAdminApi } from '../../api/superAdmin';
import { PageHeader } from '../../components/shared/PageHeader';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import {
  Shield,
  Lock,
  Unlock,
  Key,
  LifeBuoy,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  RefreshCw,
  Send,
  Plus,
  Store,
  Users,
  CreditCard,
  Instagram,
  Bot,
  UserCheck,
  Zap,
  Activity,
  Clock,
  Sliders,
  Phone,
  Mail,
  FileText,
  Check,
  AlertCircle,
  Server,
  Layers,
  X,
  Radio,
  ExternalLink,
  ChevronLeft,
  Headphones,
} from 'lucide-react';

export const SuperAdminPage: React.FC = () => {
  const queryClient = useQueryClient();

  // --- Master Security Gate State ---
  const [isVaultUnlocked, setIsVaultUnlocked] = useState<boolean>(() => {
    return localStorage.getItem('cf_master_vault_unlocked') === 'true';
  });
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPin, setAuthPin] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<'tickets' | 'diagnostics' | 'workspaces' | 'operator' | 'telemetry'>('tickets');

  // Global Notification
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // --- Support Tickets State ---
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState('all');
  const [ticketCategoryFilter, setTicketCategoryFilter] = useState('all');
  const [ticketPriorityFilter, setTicketPriorityFilter] = useState('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [replyNextStatus, setReplyNextStatus] = useState<string>('answered');
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [newTicketWorkspaceId, setNewTicketWorkspaceId] = useState('');
  const [newTicketSubject, setNewTicketSubject] = useState('');
  const [newTicketCategory, setNewTicketCategory] = useState('telegram_bot');
  const [newTicketPriority, setNewTicketPriority] = useState('normal');
  const [newTicketMessage, setNewTicketMessage] = useState('');

  // --- Diagnostics State ---
  const [diagWorkspaceId, setDiagWorkspaceId] = useState('');
  const [diagPhone, setDiagPhone] = useState('09120000000');
  const [smsDiagResult, setSmsDiagResult] = useState<any | null>(null);
  const [telegramDiagResult, setTelegramDiagResult] = useState<any | null>(null);

  // --- Workspaces State ---
  const [wsSearch, setWsSearch] = useState('');
  const [wsPlanFilter, setWsPlanFilter] = useState('all');
  const [selectedWorkspace, setSelectedWorkspace] = useState<any | null>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [newPlan, setNewPlan] = useState('pro');
  const [daysToAdd, setDaysToAdd] = useState(30);
  const [adminNotes, setAdminNotes] = useState('');

  // --- Operator Chat Takeover State ---
  const [selectedConversation, setSelectedConversation] = useState<any | null>(null);
  const [operatorInput, setOperatorInput] = useState('');
  const [operatorFilter, setOperatorFilter] = useState<'all' | 'needs_human' | 'bot_active'>('all');

  // ==========================================
  // Queries
  // ==========================================

  // 1. Overview metrics
  const { data: overview } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await superAdminApi.getOverview()).data,
    enabled: isVaultUnlocked,
  });

  // 2. Workspaces list
  const { data: workspacesData, isLoading: loadingWorkspaces } = useQuery({
    queryKey: ['admin-workspaces', wsSearch, wsPlanFilter],
    queryFn: async () => {
      const res = await superAdminApi.listWorkspaces({
        search: wsSearch || undefined,
        plan: wsPlanFilter !== 'all' ? wsPlanFilter : undefined,
      });
      return res.data;
    },
    enabled: isVaultUnlocked,
  });

  // 3. Support Tickets list
  const { data: ticketsData, isLoading: loadingTickets, refetch: refetchTickets } = useQuery({
    queryKey: ['admin-tickets', ticketStatusFilter, ticketCategoryFilter, ticketPriorityFilter, ticketSearch],
    queryFn: async () => {
      const res = await superAdminApi.listTickets({
        status_filter: ticketStatusFilter !== 'all' ? ticketStatusFilter : undefined,
        category: ticketCategoryFilter !== 'all' ? ticketCategoryFilter : undefined,
        priority: ticketPriorityFilter !== 'all' ? ticketPriorityFilter : undefined,
        search: ticketSearch || undefined,
      });
      return res.data;
    },
    enabled: isVaultUnlocked && activeTab === 'tickets',
    refetchInterval: 10000,
  });

  // 4. Ticket Detail
  const { data: ticketDetail, isLoading: loadingTicketDetail, refetch: refetchTicketDetail } = useQuery({
    queryKey: ['admin-ticket-detail', selectedTicketId],
    queryFn: async () => {
      if (!selectedTicketId) return null;
      const res = await superAdminApi.getTicketDetail(selectedTicketId);
      return res.data;
    },
    enabled: isVaultUnlocked && !!selectedTicketId,
    refetchInterval: 6000,
  });

  // 5. Operator Conversations
  const { data: operatorConversations, isLoading: loadingOperator } = useQuery({
    queryKey: ['admin-operator-conversations', operatorFilter],
    queryFn: async () => {
      const res = await superAdminApi.listOperatorConversations({
        filter_type: operatorFilter,
      });
      return res.data?.items || [];
    },
    enabled: isVaultUnlocked && activeTab === 'operator',
    refetchInterval: 5000,
  });

  // 6. Operator Messages
  const { data: conversationMessages, isLoading: loadingMessages } = useQuery({
    queryKey: ['admin-conversation-messages', selectedConversation?.id],
    queryFn: async () => {
      if (!selectedConversation) return [];
      const res = await superAdminApi.getConversationMessages(selectedConversation.id);
      return res.data || [];
    },
    enabled: isVaultUnlocked && !!selectedConversation && activeTab === 'operator',
    refetchInterval: 3000,
  });

  // 7. System Telemetry
  const { data: telemetryData, isLoading: loadingTelemetry, refetch: refetchTelemetry } = useQuery({
    queryKey: ['admin-telemetry'],
    queryFn: async () => (await superAdminApi.getSystemTelemetry()).data,
    enabled: isVaultUnlocked && (activeTab === 'telemetry' || activeTab === 'diagnostics'),
  });

  // ==========================================
  // Mutations
  // ==========================================

  // Unlock Master Vault
  const handleVaultUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsAuthenticating(true);
    try {
      const res = await superAdminApi.verifyMasterVault({
        username_or_email: authUsername,
        password: authPassword,
        security_pin: authPin,
      });
      if (res.data?.success) {
        localStorage.setItem('cf_master_vault_unlocked', 'true');
        if (res.data.token) {
          localStorage.setItem('access_token', res.data.token);
        }
        setIsVaultUnlocked(true);
        setActionNotice({ type: 'success', message: 'احراز هویت ارشد تایید شد. خوش آمدید مدیر کل.' });
        setTimeout(() => setActionNotice(null), 4000);
      }
    } catch (err: any) {
      setAuthError(err?.response?.data?.detail || 'رمز عبور، نام کاربری یا کلید امنیتی (PIN) نامعتبر است.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleVaultLock = () => {
    localStorage.removeItem('cf_master_vault_unlocked');
    setIsVaultUnlocked(false);
    setSelectedTicketId(null);
    setActionNotice({ type: 'info', message: 'پنل مدیریت ارشد و مرکز پشتیبانی مجدداً قفل شد.' });
    setTimeout(() => setActionNotice(null), 4000);
  };

  // Reply to Ticket
  const replyTicketMutation = useMutation({
    mutationFn: async () => {
      if (!selectedTicketId || !ticketReplyText.trim()) return;
      return superAdminApi.replyTicket(selectedTicketId, {
        content: ticketReplyText.trim(),
        new_status: replyNextStatus,
        is_internal_note: isInternalNote,
      });
    },
    onSuccess: () => {
      setTicketReplyText('');
      setIsInternalNote(false);
      refetchTicketDetail();
      refetchTickets();
      setActionNotice({ type: 'success', message: 'پاسخ با موفقیت به تیکت مشتری اضافه شد.' });
      setTimeout(() => setActionNotice(null), 4000);
    },
    onError: (err: any) => {
      setActionNotice({ type: 'error', message: err?.response?.data?.detail || 'خطا در ثبت پاسخ تیکت' });
    },
  });

  // Update Ticket Status / Priority
  const updateTicketStatusMutation = useMutation({
    mutationFn: async ({ status, priority, admin_notes }: { status?: string; priority?: string; admin_notes?: string }) => {
      if (!selectedTicketId) return;
      return superAdminApi.updateTicketStatus(selectedTicketId, { status, priority, admin_notes });
    },
    onSuccess: () => {
      refetchTicketDetail();
      refetchTickets();
      setActionNotice({ type: 'success', message: 'وضعیت تیکت به‌روزرسانی شد.' });
      setTimeout(() => setActionNotice(null), 3000);
    },
  });

  // Create Ticket
  const createTicketMutation = useMutation({
    mutationFn: async () => {
      return superAdminApi.createTicket({
        workspace_id: newTicketWorkspaceId,
        subject: newTicketSubject.trim(),
        category: newTicketCategory,
        priority: newTicketPriority,
        initial_message: newTicketMessage.trim(),
      });
    },
    onSuccess: (res) => {
      setShowNewTicketModal(false);
      setNewTicketSubject('');
      setNewTicketMessage('');
      refetchTickets();
      setSelectedTicketId(res.data?.ticket_id);
      setActionNotice({ type: 'success', message: res.data?.message || 'تیکت جدید با موفقیت ثبت شد.' });
      setTimeout(() => setActionNotice(null), 5000);
    },
    onError: (err: any) => {
      setActionNotice({ type: 'error', message: err?.response?.data?.detail || 'خطا در ایجاد تیکت' });
    },
  });

  // Diagnostics: Test SMS
  const testSmsMutation = useMutation({
    mutationFn: async () => {
      return superAdminApi.testSmsDiagnostic({
        workspace_id: diagWorkspaceId || (workspacesData?.items?.[0]?.id ?? '1'),
        phone: diagPhone,
      });
    },
    onSuccess: (res) => {
      setSmsDiagResult(res.data);
    },
    onError: (err: any) => {
      setSmsDiagResult({ status: 'failed', details: err?.response?.data?.detail || 'خطا در اتصال به سامانه پیامک' });
    },
  });

  // Diagnostics: Test Telegram Bot
  const testTelegramMutation = useMutation({
    mutationFn: async () => {
      return superAdminApi.testTelegramBotDiagnostic({
        workspace_id: diagWorkspaceId || (workspacesData?.items?.[0]?.id ?? '1'),
      });
    },
    onSuccess: (res) => {
      setTelegramDiagResult(res.data);
    },
    onError: (err: any) => {
      setTelegramDiagResult({ reachable: false, message: err?.response?.data?.detail || 'خطا در پینگ سرور تلگرام' });
    },
  });

  // Workspaces: Toggle Active / Suspend
  const toggleActiveMutation = useMutation({
    mutationFn: async (wsId: string) => {
      return superAdminApi.toggleWorkspaceActive(wsId);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-workspaces'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      setActionNotice({ type: 'success', message: res.data?.message || 'وضعیت فروشگاه تغییر یافت.' });
      setTimeout(() => setActionNotice(null), 4000);
    },
  });

  // Workspaces: Impersonate
  const impersonateMutation = useMutation({
    mutationFn: async (workspaceId: string) => {
      return (await superAdminApi.impersonate(workspaceId)).data;
    },
    onSuccess: (data) => {
      if (data.access_token) {
        localStorage.setItem('access_token', data.access_token);
        window.open('/', '_blank');
        setActionNotice({
          type: 'success',
          message: `ورود با هویت فروشگاه «${data.impersonated_user?.workspace_name}» در تب جدید باز شد.`,
        });
        setTimeout(() => setActionNotice(null), 6000);
      }
    },
    onError: (err: any) => {
      setActionNotice({ type: 'error', message: err?.response?.data?.detail || 'خطا در ورود به پنل مشتری' });
    },
  });

  // Workspaces: Reset Instagram
  const resetInstagramMutation = useMutation({
    mutationFn: async (workspaceId: string) => {
      return (await superAdminApi.resetInstagram(workspaceId)).data;
    },
    onSuccess: (data) => {
      setActionNotice({ type: 'success', message: data.message || 'اتصال اینستاگرام ریست شد.' });
      queryClient.invalidateQueries({ queryKey: ['admin-workspaces'] });
      setTimeout(() => setActionNotice(null), 4000);
    },
  });

  // Workspaces: Update Subscription
  const updateSubscriptionMutation = useMutation({
    mutationFn: async () => {
      if (!selectedWorkspace) return;
      return superAdminApi.updateSubscription(selectedWorkspace.id, {
        plan: newPlan,
        days_to_add: Number(daysToAdd),
        notes: adminNotes || undefined,
      });
    },
    onSuccess: (res) => {
      setActionNotice({ type: 'success', message: res?.data?.message || 'اشتراک با موفقیت به‌روزرسانی شد.' });
      setShowSubscriptionModal(false);
      queryClient.invalidateQueries({ queryKey: ['admin-workspaces'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      setTimeout(() => setActionNotice(null), 5000);
    },
    onError: (err: any) => {
      setActionNotice({ type: 'error', message: err?.response?.data?.detail || 'خطا در تغییر اشتراک' });
    },
  });

  // Operator Takeover
  const takeoverMutation = useMutation({
    mutationFn: async ({ convId, botActive }: { convId: string; botActive: boolean }) => {
      return (await superAdminApi.takeoverConversation(convId, botActive)).data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-operator-conversations'] });
      if (selectedConversation) {
        setSelectedConversation({ ...selectedConversation, bot_active: data.bot_active });
      }
    },
  });

  // Operator Send Message
  const sendMessageMutation = useMutation({
    mutationFn: async () => {
      if (!selectedConversation || !operatorInput.trim()) return;
      return (await superAdminApi.sendOperatorMessage(selectedConversation.id, operatorInput.trim())).data;
    },
    onSuccess: () => {
      setOperatorInput('');
      queryClient.invalidateQueries({ queryKey: ['admin-conversation-messages', selectedConversation?.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-operator-conversations'] });
    },
  });

  // Quick Preset Templates for Support
  const applyPresetTemplate = (template: string) => {
    setTicketReplyText(template);
  };

  // Helper labels
  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'telegram_bot':
        return { label: 'ربات تلگرام', color: 'bg-sky-50 text-sky-700 border-sky-200', icon: Bot };
      case 'sms_gateway':
        return { label: 'سامانه پیامک', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Phone };
      case 'instagram':
        return { label: 'اینستاگرام', color: 'bg-pink-50 text-pink-700 border-pink-200', icon: Instagram };
      case 'payment':
        return { label: 'پرداخت و تسویه', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: CreditCard };
      case 'billing':
        return { label: 'اشتراک و تمدید', color: 'bg-purple-50 text-purple-700 border-purple-200', icon: Clock };
      case 'bug':
        return { label: 'باگ فنی سیستم', color: 'bg-rose-50 text-rose-700 border-rose-200', icon: AlertTriangle };
      default:
        return { label: 'عمومی و راهنمایی', color: 'bg-slate-100 text-slate-700 border-slate-200', icon: LifeBuoy };
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return { label: 'باز (در انتظار بررسی)', color: 'bg-blue-100 text-blue-800' };
      case 'in_progress':
        return { label: 'در حال بررسی توسط فنی', color: 'bg-amber-100 text-amber-800' };
      case 'answered':
        return { label: 'پاسخ داده شد', color: 'bg-emerald-100 text-emerald-800' };
      case 'resolved':
        return { label: 'حل شده ✅', color: 'bg-teal-100 text-teal-800' };
      case 'closed':
        return { label: 'بسته شده', color: 'bg-slate-100 text-slate-600' };
      default:
        return { label: status, color: 'bg-slate-100 text-slate-700' };
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return { label: 'فوری ⚡', color: 'bg-rose-500 text-white animate-pulse' };
      case 'high':
        return { label: 'بالا', color: 'bg-rose-100 text-rose-800' };
      case 'normal':
        return { label: 'عادی', color: 'bg-slate-100 text-slate-700' };
      case 'low':
        return { label: 'کم', color: 'bg-slate-50 text-slate-500' };
      default:
        return { label: priority, color: 'bg-slate-100 text-slate-700' };
    }
  };

  // ==========================================
  // RENDER: SECURITY VAULT LOCK SCREEN
  // ==========================================
  if (!isVaultUnlocked) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4" dir="rtl">
        <div className="w-full max-w-lg bg-white border border-slate-200/90 rounded-3xl p-8 shadow-2xl space-y-6 relative overflow-hidden">
          {/* Top Decorative Header */}
          <div className="absolute top-0 inset-x-0 h-2 bg-linear-to-r from-indigo-600 via-purple-600 to-rose-600"></div>

          <div className="text-center space-y-2 pt-2">
            <div className="w-16 h-16 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <Shield className="w-8 h-8 text-indigo-600" />
            </div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              مرکز فرماندهی و گیت امنیتی مدیر کل پلتفرم
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
              این بخش صرفاً برای کنترل سایت، رفع مشکلات فنی فروشگاه‌ها و مرکز پشتیبانی اختصاصی طراحی شده و نیازمند کلید امنیتی (Master PIN) است.
            </p>
          </div>

          {authError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleVaultUnlock} className="space-y-4 text-xs font-bold">
            <div>
              <label className="block text-slate-700 mb-1">نام کاربری یا ایمیل مدیر ارشد</label>
              <div className="relative">
                <input
                  type="text"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  placeholder="admin@commerceflow.ir"
                  required
                  className="w-full p-3 pr-10 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 mb-1">رمز عبور اختصاصی مدیر</label>
              <div className="relative">
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full p-3 pr-10 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-700">کلید امنیتی مستر (Master Security PIN)</label>
                <span className="text-[10px] text-slate-400 font-mono">احراز هویت دو‌مرحله‌ای</span>
              </div>
              <div className="relative">
                <input
                  type="password"
                  value={authPin}
                  onChange={(e) => setAuthPin(e.target.value)}
                  placeholder="کلید امنیتی مدیر کل"
                  required
                  className="w-full p-3 pr-10 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono tracking-wider"
                />
                <Key className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" />
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all disabled:opacity-60 cursor-pointer"
              >
                {isAuthenticating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>در حال ارزیابی امضای امنیتی...</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    <span>گشایش قفل مرکز پشتیبانی و کنترل پلتفرم</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="text-[10px] text-center text-slate-400 border-t border-slate-100 pt-3">
            <span>سیستم احراز هویت دوسطحی CommerceFlow • کلیه رخدادها با آدرس IP ثبت می‌شوند</span>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: UNLOCKED MASTER ADMIN CONTROL ROOM
  // ==========================================
  return (
    <div className="space-y-6 pb-20 max-w-7xl mx-auto" dir="rtl">
      {/* Top Header */}
      <PageHeader
        title="مرکز فرماندهی پلتفرم و پشتیبانی اختصاصی مشتریان"
        subtitle="میز کار مدیر کل: نظارت بر سلامت سرورها، حل سریع مشکلات مشتریان و کنترل کامل فروشگاه‌ها"
        action={
          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs">
              <Shield className="w-4 h-4 text-indigo-600" />
              دسترسی مدیر ارشد تایید شد
            </span>

            <button
              type="button"
              onClick={handleVaultLock}
              className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="قفل مجدد جهت خروج امن"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>قفل مجدد پنل</span>
            </button>
          </div>
        }
      />

      {/* Global Action Notification */}
      {actionNotice && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between shadow-xs transition-all ${
            actionNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : actionNotice.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {actionNotice.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            {actionNotice.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600" />}
            {actionNotice.type === 'info' && <Shield className="w-4 h-4 text-blue-600" />}
            <span>{actionNotice.message}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="p-1 hover:opacity-70">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Tabs Navigation */}
      <div className="flex items-center gap-2 bg-slate-100/80 p-1.5 rounded-2xl w-fit text-xs font-bold border border-slate-200/60 shadow-xs flex-wrap">
        <button
          type="button"
          onClick={() => setActiveTab('tickets')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'tickets'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Headphones className="w-4 h-4" />
          <span>مرکز تیکت‌ها و پشتیبانی اختصاصی</span>
          {ticketsData?.stats?.open_count ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-mono">
              {ticketsData.stats.open_count}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('diagnostics')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'diagnostics'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>جعبه‌ابزار عیب‌یابی ۱ کلیکی مشتریان</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('workspaces')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'workspaces'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>مدیریت فروشگاه‌ها و مشتریان ({overview?.total_workspaces || 0})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('operator')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'operator'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>کنسول مداخله زنده در چت‌ها</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('telemetry')}
          className={`px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'telemetry'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>سلامت زیرساخت و تله‌متری سرور</span>
        </button>
      </div>

      {/* ========================================================
          TAB 1: DEDICATED SUPPORT TICKETING & HELPDESK
          ======================================================== */}
      {activeTab === 'tickets' && (
        <div className="space-y-6">
          {/* Support KPI Counters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">تیکت‌های باز و فعال</span>
                <Clock className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{ticketsData?.stats?.open_count || 0}</span>
                <span className="text-xs text-blue-600 font-bold">نیازمند پاسخ اپراتور</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">تیکت‌های فوری (Urgent)</span>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-rose-600">{ticketsData?.stats?.urgent_count || 0}</span>
                <span className="text-xs text-rose-600 font-bold">اولویت بحرانی</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">مشکلات حل شده</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{ticketsData?.stats?.resolved_count || 0}</span>
                <span className="text-xs text-emerald-600 font-bold">رفع شده با رضایت</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-xs font-semibold">ثبت تیکت جدید توسط ادمین</span>
                <Plus className="w-4 h-4 text-indigo-600" />
              </div>
              <button
                type="button"
                onClick={() => setShowNewTicketModal(true)}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>ایجاد تیکت برای مشتری</span>
              </button>
            </div>
          </div>

          {/* Ticket Filter Bar */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={ticketSearch}
                onChange={(e) => setTicketSearch(e.target.value)}
                placeholder="جستجو بر اساس شماره تیکت، نام مشتری، ایمیل یا موضوع..."
                className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={ticketStatusFilter}
                onChange={(e) => setTicketStatusFilter(e.target.value)}
                className="p-2 border border-slate-200 rounded-xl bg-slate-50 font-bold"
              >
                <option value="all">همه وضعیت‌ها</option>
                <option value="open">باز (Open)</option>
                <option value="in_progress">در حال بررسی</option>
                <option value="answered">پاسخ داده شده</option>
                <option value="resolved">حل شده</option>
                <option value="closed">بسته شده</option>
              </select>

              <select
                value={ticketCategoryFilter}
                onChange={(e) => setTicketCategoryFilter(e.target.value)}
                className="p-2 border border-slate-200 rounded-xl bg-slate-50 font-bold"
              >
                <option value="all">همه دسته‌بندی‌ها</option>
                <option value="telegram_bot">ربات تلگرام</option>
                <option value="sms_gateway">سامانه پیامک</option>
                <option value="instagram">اینستاگرام</option>
                <option value="payment">پرداخت و فاکتور</option>
                <option value="billing">پلن و اشتراک</option>
                <option value="bug">باگ فنی</option>
              </select>

              <select
                value={ticketPriorityFilter}
                onChange={(e) => setTicketPriorityFilter(e.target.value)}
                className="p-2 border border-slate-200 rounded-xl bg-slate-50 font-bold"
              >
                <option value="all">همه اولویت‌ها</option>
                <option value="urgent">فوری ⚡</option>
                <option value="high">بالا</option>
                <option value="normal">عادی</option>
                <option value="low">کم</option>
              </select>

              <button
                type="button"
                onClick={() => refetchTickets()}
                className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
                title="تازه سازی لیست"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Ticket Master - Detail Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[640px]">
            {/* Tickets Left List */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <span className="font-bold text-xs text-slate-900">
                  لیست تیکت‌ها ({ticketsData?.total || 0})
                </span>
                <span className="text-[11px] text-slate-400">به‌روزرسانی زنده</span>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 text-xs">
                {loadingTickets ? (
                  <div className="p-4 space-y-3">
                    <LoadingSkeleton rows={4} />
                  </div>
                ) : !ticketsData?.items || ticketsData.items.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 space-y-2">
                    <LifeBuoy className="w-10 h-10 mx-auto opacity-30 text-indigo-600" />
                    <p className="font-bold text-slate-700">تیکت پشتیبانی فعالی یافت نشد</p>
                    <p className="text-[11px] text-slate-400">
                      هر مشکلی که کاربران داشته باشند یا شما برایشان ثبت کنید در اینجا نمایش داده می‌شود.
                    </p>
                  </div>
                ) : (
                  ticketsData.items.map((t: any) => {
                    const cat = getCategoryBadge(t.category);
                    const st = getStatusBadge(t.status);
                    const pr = getPriorityBadge(t.priority);
                    const isSelected = selectedTicketId === t.id;

                    return (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTicketId(t.id)}
                        className={`p-4 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-50/90 border-r-4 border-indigo-600'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-mono text-[11px] font-bold text-indigo-700 bg-indigo-100/60 px-2 py-0.5 rounded-md">
                            {t.ticket_number}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${pr.color}`}>
                            {pr.label}
                          </span>
                        </div>

                        <h4 className="font-bold text-slate-900 text-xs line-clamp-1 mb-1">
                          {t.subject}
                        </h4>

                        <div className="flex items-center gap-2 mb-2">
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] border font-bold flex items-center gap-1 ${cat.color}`}>
                            <cat.icon className="w-3 h-3" />
                            {cat.label}
                          </span>
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${st.color}`}>
                            {st.label}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100/60">
                          <span className="truncate">فروشگاه: <b className="text-slate-700">{t.workspace?.name}</b></span>
                          <span className="font-mono text-[10px]">{t.message_count} پیام</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Ticket Right Detail Pane */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
              {selectedTicketId && ticketDetail ? (
                <>
                  {/* Ticket Header & Customer Profile */}
                  <div className="p-4 border-b border-slate-100 bg-slate-50/60 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-md">
                            {ticketDetail.ticket_number}
                          </span>
                          <h3 className="font-bold text-sm text-slate-900">{ticketDetail.subject}</h3>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          مالک: <b>{ticketDetail.user?.full_name}</b> ({ticketDetail.user?.phone || ticketDetail.user?.email}) • فروشگاه: <b>{ticketDetail.workspace?.name}</b>
                        </p>
                      </div>

                      {/* Quick Impersonate (God Mode) */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => impersonateMutation.mutate(ticketDetail.workspace?.id)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                          title="ورود با دسترسی کامل به پنل این مشتری جهت رفع مشکل"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>ورود به فروشگاه (God Mode)</span>
                        </button>
                      </div>
                    </div>

                    {/* Fast Status / Priority Controls */}
                    <div className="flex items-center gap-2 text-xs flex-wrap bg-white p-2.5 rounded-2xl border border-slate-200">
                      <span className="text-slate-500 font-bold">تغییر وضعیت:</span>
                      <select
                        value={ticketDetail.status}
                        onChange={(e) => updateTicketStatusMutation.mutate({ status: e.target.value })}
                        className="p-1.5 border border-slate-200 rounded-lg bg-slate-50 font-bold"
                      >
                        <option value="open">باز (Open)</option>
                        <option value="in_progress">در حال بررسی فنی</option>
                        <option value="answered">پاسخ داده شده</option>
                        <option value="resolved">حل شد ✅</option>
                        <option value="closed">بسته شد</option>
                      </select>

                      <span className="text-slate-500 font-bold mr-2">اولویت:</span>
                      <select
                        value={ticketDetail.priority}
                        onChange={(e) => updateTicketStatusMutation.mutate({ priority: e.target.value })}
                        className="p-1.5 border border-slate-200 rounded-lg bg-slate-50 font-bold"
                      >
                        <option value="low">کم</option>
                        <option value="normal">عادی</option>
                        <option value="high">بالا</option>
                        <option value="urgent">فوری ⚡</option>
                      </select>
                    </div>
                  </div>

                  {/* Messages Timeline Thread */}
                  <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-50/30">
                    {ticketDetail.messages?.map((msg: any) => {
                      const isAdmin = msg.sender_type === 'admin';
                      const isInternal = msg.is_internal_note;

                      if (isInternal) {
                        return (
                          <div key={msg.id} className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl text-xs space-y-1">
                            <div className="flex items-center justify-between text-amber-800 font-bold text-[11px]">
                              <span className="flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5" />
                                <span>یادداشت محرمانه داخلی (فقط مدیران ارشد)</span>
                              </span>
                              <span className="text-[10px] font-mono text-amber-600">{msg.created_at?.slice(0, 16)}</span>
                            </div>
                            <p className="text-slate-800 leading-relaxed font-sans">{msg.content}</p>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isAdmin ? 'justify-start' : 'justify-end'}`}
                        >
                          <div
                            className={`max-w-[80%] p-4 rounded-3xl text-xs leading-relaxed space-y-1 ${
                              isAdmin
                                ? 'bg-indigo-600 text-white rounded-tr-xs shadow-sm'
                                : 'bg-white border border-slate-200 text-slate-900 rounded-tl-xs shadow-xs'
                            }`}
                          >
                            <div className={`flex items-center justify-between gap-4 text-[10px] font-bold pb-1 border-b ${
                              isAdmin ? 'border-indigo-500/60 text-indigo-200' : 'border-slate-100 text-slate-400'
                            }`}>
                              <span>{isAdmin ? `🛡️ پشتیبانی ارشد (${msg.sender_name})` : `👤 ${msg.sender_name}`}</span>
                              <span className="font-mono">{msg.created_at?.slice(11, 16)}</span>
                            </div>
                            <p className="pt-1 whitespace-pre-wrap">{msg.content}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Fast Support Presets & Reply Box */}
                  <div className="p-4 border-t border-slate-200 bg-white space-y-3">
                    {/* Quick Preset Buttons */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 text-[11px] font-bold scrollbar-none">
                      <span className="text-slate-400 shrink-0">پاسخ‌های آماده:</span>
                      <button
                        type="button"
                        onClick={() => applyPresetTemplate('سلام و احترام، وب‌هوک ربات تلگرام شما به دلیل خطای اتصال مجدداً ریست شد. لطفاً دستور /start را مجدداً به ربات ارسال فرمایید.')}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg shrink-0 transition-all"
                      >
                        ⚡ رفع اختلال ربات تلگرام
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetTemplate('سلام و درود، خط پیامک شما در حالت بلک‌لیست مخابراتی قرار داشت. پیامک تستی تایید گردید و مسیر ارسال خدماتی فعال شد.')}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg shrink-0 transition-all"
                      >
                        ⚡ رفع بلک‌لیست پیامک
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetTemplate('سلام وقت بخیر، توکن اتصال پیج اینستاگرام شما از سمت متا منقضی شده بود که ریست شد. اکنون می‌توانید از بخش تنظیمات مجدداً روی اتصال کلیک نمایید.')}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg shrink-0 transition-all"
                      >
                        ⚡ تمدید توکن اینستاگرام
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetTemplate('سلام و عرض ادب، مشکل با موفقیت برطرف شد و تمامی تست‌های اتصال پاس شدند. در صورت نیاز به راهنمایی بیشتر در خدمت شما هستیم.')}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg shrink-0 transition-all"
                      >
                        ⚡ اعلام حل مشکل
                      </button>
                    </div>

                    <textarea
                      value={ticketReplyText}
                      onChange={(e) => setTicketReplyText(e.target.value)}
                      rows={3}
                      placeholder="متن پاسخ تخصصی به مشتری یا درج یادداشت داخلی..."
                      className="w-full p-3 border border-slate-200 rounded-2xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />

                    <div className="flex items-center justify-between gap-3 text-xs flex-wrap">
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 font-bold select-none">
                          <input
                            type="checkbox"
                            checked={isInternalNote}
                            onChange={(e) => setIsInternalNote(e.target.checked)}
                            className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                          />
                          <span>ثبت به عنوان یادداشت داخلی (مشتری نمی‌بیند) 🔒</span>
                        </label>

                        {!isInternalNote && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-500">
                            <span>وضعیت پس از ارسال:</span>
                            <select
                              value={replyNextStatus}
                              onChange={(e) => setReplyNextStatus(e.target.value)}
                              className="p-1 border border-slate-200 rounded-lg bg-slate-50 font-bold"
                            >
                              <option value="answered">پاسخ داده شد</option>
                              <option value="resolved">حل شد ✅</option>
                              <option value="in_progress">در حال بررسی</option>
                              <option value="closed">بستن تیکت</option>
                            </select>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => replyTicketMutation.mutate()}
                        disabled={replyTicketMutation.isPending || !ticketReplyText.trim()}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>{replyTicketMutation.isPending ? 'در حال ثبت...' : 'ارسال پاسخ تیکت'}</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="m-auto text-center p-12 text-slate-400 space-y-2">
                  <MessageSquare className="w-12 h-12 mx-auto opacity-30 text-indigo-600" />
                  <p className="font-bold text-sm text-slate-800">هیچ تیکتی انتخاب نشده است</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    از ستون سمت راست یک تیکت را انتخاب کنید تا تاریخچه پیام‌ها، اطلاعات فروشگاه و ابزارهای مداخله سریع را مشاهده نمایید.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 2: CUSTOMER DIAGNOSTICS & TROUBLESHOOTING TOOLBOX
          ======================================================== */}
      {activeTab === 'diagnostics' && (
        <div className="space-y-6">
          <div className="bg-linear-to-r from-indigo-900 to-slate-900 text-white p-6 rounded-3xl shadow-xl space-y-2">
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold">
              <Zap className="w-4 h-4" />
              <span>جعبه‌ابزار عیب‌یابی ۱ کلیکی پشت صحنه</span>
            </div>
            <h3 className="text-lg font-black">مرکز تست سلامت و رفع عیب اختصاصی برای مشتریان</h3>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              اگر مشتری با ربات تلگرام، دریافت پیامک احراز هویت یا اتصال پیج اینستاگرام به مشکل خورد، نیازی به لاگین در هاست نیست؛ از این بخش مستقیماً وضعیت را شبیه‌سازی و تست فرمایید.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Diagnostic 1: Live Telegram Bot Probe */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">تست زنده ربات تلگرام مشتری</h4>
                    <p className="text-[11px] text-slate-400">بررسی سلامت توکن و ارتباط با سرورهای Bot API</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">انتخاب فروشگاه مشتری</label>
                  <select
                    value={diagWorkspaceId}
                    onChange={(e) => setDiagWorkspaceId(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 font-bold"
                  >
                    <option value="">انتخاب از بین فروشگاه‌ها...</option>
                    {workspacesData?.items?.map((ws: any) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name} ({ws.slug})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => testTelegramMutation.mutate()}
                  disabled={testTelegramMutation.isPending || !diagWorkspaceId}
                  className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  {testTelegramMutation.isPending ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                  <span>ارسال پینگ و استعلام وضعیت ربات تلگرام</span>
                </button>

                {telegramDiagResult && (
                  <div className={`p-4 rounded-2xl border ${
                    telegramDiagResult.reachable
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}>
                    <div className="flex items-center gap-2 font-bold mb-1">
                      {telegramDiagResult.reachable ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600" />
                      )}
                      <span>
                        {telegramDiagResult.reachable ? 'ربات آنلاین و پاسخگو است' : 'اختلال در ربات مشتری'}
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px]">
                      {telegramDiagResult.bot_username && (
                        <p>نام کاربری ربات: <b className="font-mono">@{telegramDiagResult.bot_username}</b></p>
                      )}
                      <p>وضعیت: {telegramDiagResult.message || telegramDiagResult.status}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Diagnostic 2: Live SMS Gateway Probe */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 text-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">تست درگاه پیامک و بلک‌لیست</h4>
                    <p className="text-[11px] text-slate-400">ارسال پیامک تستی مستقیم به شماره همراه مشتری</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">شماره همراه تستی</label>
                  <input
                    type="text"
                    value={diagPhone}
                    onChange={(e) => setDiagPhone(e.target.value)}
                    placeholder="0912..."
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-mono text-left"
                    dir="ltr"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => testSmsMutation.mutate()}
                  disabled={testSmsMutation.isPending || !diagPhone}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  {testSmsMutation.isPending ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Phone className="w-4 h-4" />
                  )}
                  <span>تست زنده ارسال پیامک به خط مشتری</span>
                </button>

                {smsDiagResult && (
                  <div className={`p-4 rounded-2xl border ${
                    smsDiagResult.status === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}>
                    <div className="flex items-center gap-2 font-bold mb-1">
                      {smsDiagResult.status === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600" />
                      )}
                      <span>
                        {smsDiagResult.status === 'ok' ? 'پیامک با موفقیت تحویل مخابرات شد' : 'خطا در ارسال پیامک'}
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px]">
                      {smsDiagResult.latency_ms && (
                        <p>زمان تاخیر سرور: <b className="font-mono">{smsDiagResult.latency_ms} ms</b></p>
                      )}
                      <p>پروایدر پیامک: <b className="font-mono">{smsDiagResult.provider || 'Dev Console'}</b></p>
                      <p className="text-[10px] text-slate-500">{smsDiagResult.details}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 3: TENANTS & WORKSPACES MANAGEMENT
          ======================================================== */}
      {activeTab === 'workspaces' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-1 min-w-[260px]">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={wsSearch}
                onChange={(e) => setWsSearch(e.target.value)}
                placeholder="جستجوی فروشگاه بر اساس نام، اسلاگ، ایمیل مالک..."
                className="w-full p-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={wsPlanFilter}
                onChange={(e) => setWsPlanFilter(e.target.value)}
                className="p-2 border border-slate-200 rounded-xl bg-slate-50 font-bold"
              >
                <option value="all">همه پلن‌ها</option>
                <option value="free">رایگان (Free)</option>
                <option value="pro">حرفه‌ای (Pro)</option>
                <option value="enterprise">سازمانی (Enterprise)</option>
              </select>
            </div>
          </div>

          {/* Workspaces Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-bold">
                  <tr>
                    <th className="p-4">فروشگاه</th>
                    <th className="p-4">پلن اشتراک</th>
                    <th className="p-4">مالک و تماس</th>
                    <th className="p-4">سفارشات / مشتریان</th>
                    <th className="p-4">وضعیت</th>
                    <th className="p-4 text-center">عملیات مداخله و عیب‌یابی</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {loadingWorkspaces ? (
                    <tr>
                      <td colSpan={6} className="p-6">
                        <LoadingSkeleton rows={4} />
                      </td>
                    </tr>
                  ) : workspacesData?.items?.map((ws: any) => (
                    <tr key={ws.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-slate-900">{ws.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">/{ws.slug}</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                          ws.plan === 'enterprise'
                            ? 'bg-purple-100 text-purple-800'
                            : ws.plan === 'pro'
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {ws.plan?.toUpperCase()}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-slate-800">{ws.owner?.full_name || '—'}</div>
                        <div className="text-[10px] text-slate-400">{ws.owner?.email || ws.owner?.phone}</div>
                      </td>
                      <td className="p-4 font-mono">
                        <div>{ws.orders_count || 0} سفارش</div>
                        <div className="text-[10px] text-slate-400">{ws.customers_count || 0} خریدار</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          ws.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}>
                          {ws.is_active ? 'فعال' : 'معلق / مسدود'}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          {/* Impersonate */}
                          <button
                            type="button"
                            onClick={() => impersonateMutation.mutate(ws.id)}
                            className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-bold transition-all"
                            title="ورود با هویت فروشگاه (God Mode)"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>

                          {/* Toggle Active / Suspend */}
                          <button
                            type="button"
                            onClick={() => toggleActiveMutation.mutate(ws.id)}
                            className={`p-1.5 rounded-lg font-bold transition-all ${
                              ws.is_active
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                            title={ws.is_active ? 'تعلیق موقت فروشگاه' : 'فعال‌سازی مجدد فروشگاه'}
                          >
                            {ws.is_active ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          </button>

                          {/* Change Subscription */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedWorkspace(ws);
                              setNewPlan(ws.plan || 'pro');
                              setShowSubscriptionModal(true);
                            }}
                            className="p-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg font-bold transition-all"
                            title="تغییر اشتراک دستی"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>

                          {/* Reset Instagram */}
                          <button
                            type="button"
                            onClick={() => resetInstagramMutation.mutate(ws.id)}
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-bold transition-all"
                            title="ریست اتصال اینستاگرام"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 4: LIVE OPERATOR TAKEOVER
          ======================================================== */}
      {activeTab === 'operator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[620px]">
          {/* Left Chat List */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-xs text-slate-900">مکالمات زنده خریداران</h3>
              </div>

              <select
                value={operatorFilter}
                onChange={(e: any) => setOperatorFilter(e.target.value)}
                className="text-[10px] border border-slate-200 rounded-lg p-1 bg-slate-50 font-bold"
              >
                <option value="all">همه</option>
                <option value="needs_human">نیاز به اپراتور ⚠️</option>
                <option value="bot_active">ربات خودکار 🤖</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 text-xs">
              {loadingOperator ? (
                <div className="p-4 space-y-3">
                  <LoadingSkeleton rows={4} />
                </div>
              ) : operatorConversations.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <Bot className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>مکالمه فعالی یافت نشد.</p>
                </div>
              ) : (
                operatorConversations.map((conv: any) => (
                  <div
                    key={conv.id}
                    onClick={() => setSelectedConversation(conv)}
                    className={`p-3.5 cursor-pointer transition-colors ${
                      selectedConversation?.id === conv.id ? 'bg-indigo-50/80 border-r-4 border-indigo-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-900">{conv.customer?.name || 'مشتری اینستاگرام'}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        conv.bot_active ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {conv.bot_active ? '🤖 ربات فعال' : '👤 دسترسی اپراتور'}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 truncate mb-1">
                      {conv.last_message?.content || 'مکالمه بدون پیام'}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>فروشگاه: {conv.workspace_name}</span>
                      {conv.customer?.instagram_username && (
                        <span className="font-mono">@{conv.customer.instagram_username}</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Chat Window */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
            {selectedConversation ? (
              <>
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900 flex items-center gap-2">
                      <span>{selectedConversation.customer?.name}</span>
                      {selectedConversation.customer?.instagram_username && (
                        <span className="text-pink-600 font-mono">(@{selectedConversation.customer.instagram_username})</span>
                      )}
                    </h4>
                    <p className="text-[10px] text-slate-400">فروشگاه: {selectedConversation.workspace_name}</p>
                  </div>

                  {/* HUMAN TAKEOVER TOGGLE */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => takeoverMutation.mutate({
                        convId: selectedConversation.id,
                        botActive: !selectedConversation.bot_active,
                      })}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                        selectedConversation.bot_active
                          ? 'bg-amber-500 hover:bg-amber-600 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {selectedConversation.bot_active ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>توقف ربات و چت دستی اپراتور</span>
                        </>
                      ) : (
                        <>
                          <Bot className="w-3.5 h-3.5" />
                          <span>اتمام کار اپراتور و بازگشت به ربات</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/30">
                  {loadingMessages ? (
                    <LoadingSkeleton rows={3} />
                  ) : conversationMessages.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      پیامی در این گفتگو ثبت نشده است.
                    </div>
                  ) : (
                    conversationMessages.map((msg: any) => {
                      const isStaff = msg.sender_type === 'staff' || msg.sender_type === 'system';
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isStaff ? 'justify-start' : 'justify-end'}`}
                        >
                          <div
                            className={`max-w-[70%] p-3 rounded-2xl text-xs leading-relaxed ${
                              isStaff
                                ? 'bg-indigo-600 text-white rounded-tr-xs'
                                : 'bg-white border border-slate-200 text-slate-800 rounded-tl-xs shadow-xs'
                            }`}
                          >
                            <p>{msg.content}</p>
                            <span className={`block text-[9px] mt-1 ${isStaff ? 'text-indigo-200' : 'text-slate-400'}`}>
                              {isStaff ? '👤 اپراتور پشتیبان' : 'خریدار'}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="p-3 border-t border-slate-100 flex items-center gap-2 bg-white">
                  <input
                    type="text"
                    value={operatorInput}
                    onChange={(e) => setOperatorInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendMessageMutation.mutate()}
                    placeholder="پاسخ مستقیم اپراتور به مشتری..."
                    className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => sendMessageMutation.mutate()}
                    disabled={sendMessageMutation.isPending || !operatorInput.trim()}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ارسال پیام</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="m-auto text-center p-8 text-slate-400">
                <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30 text-indigo-600" />
                <p className="font-bold text-sm text-slate-700">میز کار اپراتور زنده</p>
                <p className="text-xs text-slate-400 mt-1">یک مکالمه را از ستون کناری انتخاب کنید تا پیام‌ها را دیده و در صورت نیاز وارد گفتگو شوید.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 5: DEVOPS TELEMETRY & SYSTEM HEALTH
          ======================================================== */}
      {activeTab === 'telemetry' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-500 block mb-1">سرعت پایگاه‌داده (Database Latency)</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900 font-mono">
                  {telemetryData?.database?.latency_ms || 1} ms
                </span>
                <span className="text-xs text-emerald-600 font-bold">بسیار عالی</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-500 block mb-1">تانل اتصال به تلگرام (Telegram Gateway)</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-emerald-600 font-mono">
                  {telemetryData?.telegram_tunnel?.reachable ? 'متصل ✅' : 'دسترسی ابری'}
                </span>
                <span className="text-xs text-slate-500">پروکسی مستقیم</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-500 block mb-1">تعداد فروشگاه‌های آنلاین</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-indigo-600 font-mono">
                  {telemetryData?.database?.total_tenants || overview?.total_workspaces || 0}
                </span>
                <span className="text-xs text-indigo-600 font-bold">فروشگاه فعال</span>
              </div>
            </div>
          </div>

          {/* Activity Logs */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600" />
                <span>لاگ‌های زنده رخدادهای سیستم (DevOps Live Log)</span>
              </h4>
              <button
                type="button"
                onClick={() => refetchTelemetry()}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {telemetryData?.recent_logs?.length === 0 ? (
                <div className="py-8 text-center text-slate-400">لاگی در این بازه ثبت نشده است.</div>
              ) : (
                telemetryData?.recent_logs?.map((l: any) => (
                  <div key={l.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 ml-2">{l.action}</span>
                      <span className="text-slate-500">{l.description || l.entity_type}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{l.created_at?.slice(0, 19)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: CREATE NEW SUPPORT TICKET
          ========================================== */}
      {showNewTicketModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Headphones className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  ثبت تیکت پشتیبانی جدید برای فروشگاه
                </h3>
              </div>
              <button onClick={() => setShowNewTicketModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs font-bold">
              <div>
                <label className="block text-slate-700 mb-1">انتخاب فروشگاه مشتری</label>
                <select
                  value={newTicketWorkspaceId}
                  onChange={(e) => setNewTicketWorkspaceId(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50"
                  required
                >
                  <option value="">انتخاب فروشگاه...</option>
                  {workspacesData?.items?.map((ws: any) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name} ({ws.owner?.full_name || ws.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">موضوع تیکت</label>
                <input
                  type="text"
                  value={newTicketSubject}
                  onChange={(e) => setNewTicketSubject(e.target.value)}
                  placeholder="مثال: قطعی وب‌هوک ربات تلگرام یا عدم دریافت پیامک"
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">دسته‌بندی موضوع</label>
                  <select
                    value={newTicketCategory}
                    onChange={(e) => setNewTicketCategory(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50"
                  >
                    <option value="telegram_bot">ربات تلگرام</option>
                    <option value="sms_gateway">سامانه پیامک</option>
                    <option value="instagram">اینستاگرام</option>
                    <option value="payment">پرداخت و فاکتور</option>
                    <option value="billing">پلن و اشتراک</option>
                    <option value="bug">باگ فنی</option>
                    <option value="other">سایر موارد</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1">میزان اولویت</label>
                  <select
                    value={newTicketPriority}
                    onChange={(e) => setNewTicketPriority(e.target.value)}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50"
                  >
                    <option value="normal">عادی</option>
                    <option value="high">بالا</option>
                    <option value="urgent">فوری ⚡</option>
                    <option value="low">کم</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">متن پیام یا شرح گزارش مشکل</label>
                <textarea
                  value={newTicketMessage}
                  onChange={(e) => setNewTicketMessage(e.target.value)}
                  rows={4}
                  placeholder="شرح کامل خطای پیش‌آمده یا گزارش مشکل مشتری..."
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => createTicketMutation.mutate()}
                disabled={createTicketMutation.isPending || !newTicketWorkspaceId || !newTicketSubject.trim() || !newTicketMessage.trim()}
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {createTicketMutation.isPending ? 'در حال ثبت...' : 'ایجاد و بازگشایی تیکت'}
              </button>
              <button
                type="button"
                onClick={() => setShowNewTicketModal(false)}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: OVERRIDE SUBSCRIPTION
          ========================================== */}
      {showSubscriptionModal && selectedWorkspace && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  تغییر و اعطای اشتراک: {selectedWorkspace.name}
                </h3>
              </div>
              <button onClick={() => setShowSubscriptionModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">پلن اشتراک</label>
                <select
                  value={newPlan}
                  onChange={(e) => setNewPlan(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 font-bold"
                >
                  <option value="free">رایگان (Free)</option>
                  <option value="pro">حرفه‌ای (Pro)</option>
                  <option value="enterprise">سازمانی ویژه (Enterprise)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">افزودن روزهای اعتبار (هدیه به مشتری)</label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {[14, 30, 90, 365].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDaysToAdd(d)}
                      className={`py-1.5 rounded-lg border font-bold cursor-pointer ${
                        daysToAdd === d ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      +{d} روز
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  value={daysToAdd}
                  onChange={(e) => setDaysToAdd(Number(e.target.value))}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                  min={1}
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">یادداشت مدیریت ارشد (اختیاری)</label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={2}
                  placeholder="مثال: اعطای اشتراک ۳ ماهه پرو جهت تست مشتری VIP..."
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => updateSubscriptionMutation.mutate()}
                disabled={updateSubscriptionMutation.isPending}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {updateSubscriptionMutation.isPending ? 'در حال اعمال...' : 'ثبت و فعال‌سازی اشتراک'}
              </button>
              <button
                type="button"
                onClick={() => setShowSubscriptionModal(false)}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
