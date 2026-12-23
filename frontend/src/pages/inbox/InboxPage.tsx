import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { conversationsApi } from '../../api/conversations';
import { templatesApi } from '../../api/templates';
import { settingsApi } from '../../api/settings';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import {
  Send,
  Instagram,
  User,
  Phone,
  ShoppingBag,
  FileText,
  Search,
  CheckCheck,
  CheckCircle,
  MessageSquare,
  Clock,
  Sparkles,
  AlertTriangle,
  WifiOff,
  Database,
  Bot,
  ExternalLink,
  Tag,
  Plus,
  RefreshCw,
  Receipt,
  Check,
  X,
  CreditCard,
  Truck,
  Flame,
  HelpCircle,
  Sliders,
  DollarSign,
  Save,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const AVAILABLE_TAGS = [
  { key: 'hot_lead', label: '🔥 خریدار داغ', bg: 'bg-rose-100 text-rose-800 border-rose-200' },
  { key: 'pending_payment', label: '💳 منتظر فیش واریز', bg: 'bg-amber-100 text-amber-800 border-amber-200' },
  { key: 'tracking', label: '📦 پیگیری مرسوله', bg: 'bg-blue-100 text-blue-800 border-blue-200' },
  { key: 'urgent', label: '⚠️ اولویت بالا', bg: 'bg-red-100 text-red-800 border-red-200' },
  { key: 'pre_sale', label: '💬 مشاوره قبل خرید', bg: 'bg-purple-100 text-purple-800 border-purple-200' },
  { key: 'vip', label: '👑 مشتری طلایی VIP', bg: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
];

const SLASH_COMMANDS = [
  { cmd: '/card', title: 'شماره کارت بانکی', text: 'شماره کارت ۶۰۳۷-۹۹۷۵-۱۲۳۴-۵۶۷۸ (بانک ملی - فروشگاه). لطفاً پس از واریز تصویر فیش را ارسال فرمایید 🙏' },
  { cmd: '/shipping', title: 'هزینه و زمان ارسال پست', text: 'ارسال با پست پیشتاز به تمام نقاط کشور ظرف ۲ تا ۴ روز کاری، هزینه ثابت ۳۵,۰۰۰ تومان (برای خریدهای بالای ۸۰۰ هزار تومان رایگان است) 🚚' },
  { cmd: '/tracking', title: 'پیگیری مرسوله پستی', text: 'جهت پیگیری آنلاین بسته خود، کد ۲۴ رقمی ارسال‌شده را در سامانه رسمی شرکت ملی پست به آدرس tracking.post.ir وارد نمایید 📦' },
  { cmd: '/return', title: 'قوانین تعویض و مرجوعی', text: 'تا ۷ روز پس از دریافت، در صورت عدم استفاده و سالم بودن برچسب‌ها، امکان تعویض سایز یا عودت وجه با احترام فراهم است ✨' },
  { cmd: '/size', title: 'راهنمای انتخاب سایز', text: 'لطفاً قد و وزن تقریبی یا عرض سینه یکی از لباس‌های راحت خود را بفرمایید تا دقیق‌ترین سایز را خدمتتون پیشنهاد دهم 📏' },
];

export const InboxPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('open');
  const [channelFilter, setChannelFilter] = useState<'all' | 'instagram' | 'telegram'>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);
  const [showTagMenu, setShowTagMenu] = useState(false);
  const [showQuickOrderModal, setShowQuickOrderModal] = useState(false);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [sendNotice, setSendNotice] = useState<string | null>(null);
  const [staffNotes, setStaffNotes] = useState('');
  const [notesSavedToast, setNotesSavedToast] = useState(false);
  const [showCrmSidebar, setShowCrmSidebar] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth >= 1280 : true;
  });

  // Quick Order form state
  const [orderProductName, setOrderProductName] = useState('هودی کلاه‌دار پاییزه');
  const [orderVariantInfo, setOrderVariantInfo] = useState('مشکی / سایز L');
  const [orderPrice, setOrderPrice] = useState(450000);
  const [orderQty, setOrderQty] = useState(1);
  const [orderShipping, setOrderShipping] = useState(35000);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Check Instagram connection
  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await settingsApi.get();
      return res.data;
    },
  });
  const igConnected = settingsData?.workspace?.instagram_connected ?? false;

  // Fetch conversations
  const { data: conversations = [], isLoading: convsLoading } = useQuery({
    queryKey: ['conversations', { status: statusFilter === 'all' ? undefined : statusFilter, tag: tagFilter === 'all' ? undefined : tagFilter, search }],
    queryFn: async () => {
      const res = await conversationsApi.list({
        status: statusFilter === 'all' ? undefined : statusFilter,
        tag: tagFilter === 'all' ? undefined : tagFilter,
        search: search || undefined,
      });
      return res.data;
    },
    refetchInterval: 10000,
  });

  const filteredConversations = conversations.filter((c: any) => {
    if (channelFilter === 'instagram') return !c.channel || c.channel === 'instagram';
    if (channelFilter === 'telegram') return c.channel === 'telegram_bot' || c.channel === 'telegram_userbot';
    return true;
  });

  // Set default selected conversation if none selected (auto-select on desktop)
  useEffect(() => {
    if (!selectedConvId && filteredConversations.length > 0) {
      if (typeof window !== 'undefined' && window.innerWidth >= 768) {
        setSelectedConvId(filteredConversations[0].id);
      }
    }
  }, [filteredConversations, selectedConvId]);

  // Fetch active conversation detail
  const { data: activeConvData } = useQuery({
    queryKey: ['conversationDetail', selectedConvId],
    queryFn: async () => {
      if (!selectedConvId) return null;
      const res = await conversationsApi.get(selectedConvId);
      return res.data;
    },
    enabled: !!selectedConvId,
  });

  // Fetch messages for active conversation
  const { data: messages = [], isLoading: msgsLoading } = useQuery({
    queryKey: ['messages', selectedConvId],
    queryFn: async () => {
      if (!selectedConvId) return [];
      const res = await conversationsApi.getMessages(selectedConvId);
      return res.data;
    },
    enabled: !!selectedConvId,
    refetchInterval: 4000,
  });

  // Fetch message templates
  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const res = await templatesApi.list();
      return res.data;
    },
  });

  // Fetch AI Smart Reply suggestions
  const { data: aiSuggestionsData, refetch: refetchAiSuggestions, isFetching: aiFetching } = useQuery({
    queryKey: ['suggestReply', selectedConvId],
    queryFn: async () => {
      if (!selectedConvId) return null;
      const res = await conversationsApi.suggestReply(selectedConvId);
      return res.data;
    },
    enabled: !!selectedConvId,
  });

  // Initialize staff notes when customer changes
  useEffect(() => {
    if (activeConvData?.customer?.notes) {
      setStaffNotes(activeConvData.customer.notes);
    } else {
      setStaffNotes('');
    }
  }, [activeConvData]);

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!selectedConvId || !text.trim()) return;
      return conversationsApi.sendMessage(selectedConvId, text.trim());
    },
    onSuccess: () => {
      setMessageInput('');
      setShowSlashMenu(false);
      queryClient.invalidateQueries({ queryKey: ['messages', selectedConvId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      if (!igConnected) {
        setSendNotice('پیام لوکال ذخیره شد. برای ارسال واقعی به دایرکت اینستاگرام، پیج را از تنظیمات متصل کنید.');
        setTimeout(() => setSendNotice(null), 5000);
      }
    },
  });

  // Toggle status (open/resolved)
  const toggleStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      if (!selectedConvId) return;
      return conversationsApi.updateStatus(selectedConvId, newStatus);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversationDetail', selectedConvId] });
    },
  });

  // Update tags mutation
  const updateTagsMutation = useMutation({
    mutationFn: async (newTags: string[]) => {
      if (!selectedConvId) return;
      return conversationsApi.updateTags(selectedConvId, newTags);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversationDetail', selectedConvId] });
    },
  });

  // Save internal staff notes mutation
  const saveNotesMutation = useMutation({
    mutationFn: async (notes: string) => {
      if (!selectedConvId) return;
      return conversationsApi.updateInternalNotes(selectedConvId, notes);
    },
    onSuccess: () => {
      setNotesSavedToast(true);
      setTimeout(() => setNotesSavedToast(false), 3000);
      queryClient.invalidateQueries({ queryKey: ['conversationDetail', selectedConvId] });
    },
  });

  // Quick Order mutation
  const quickOrderMutation = useMutation({
    mutationFn: async () => {
      if (!selectedConvId) return;
      return conversationsApi.createQuickOrder(selectedConvId, {
        product_name: orderProductName,
        variant_info: orderVariantInfo,
        unit_price: orderPrice,
        quantity: orderQty,
        shipping_fee: orderShipping,
      });
    },
    onSuccess: () => {
      setShowQuickOrderModal(false);
      queryClient.invalidateQueries({ queryKey: ['messages', selectedConvId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversationDetail', selectedConvId] });
    },
  });

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const activeCustomer = activeConvData?.customer;
  const activeOrders = activeConvData?.recent_orders || [];
  const activeConv = activeConvData?.conversation;
  const currentTags: string[] = activeConv?.tags || [];

  const toggleTag = (tagKey: string) => {
    const exists = currentTags.includes(tagKey);
    const updated = exists ? currentTags.filter((t) => t !== tagKey) : [...currentTags, tagKey];
    updateTagsMutation.mutate(updated);
  };

  const handleInputChange = (val: string) => {
    setMessageInput(val);
    if (val.endsWith('/')) {
      setShowSlashMenu(true);
    } else if (showSlashMenu && !val.includes('/')) {
      setShowSlashMenu(false);
    }
  };

  const selectSlashCommand = (cmdText: string) => {
    setMessageInput(cmdText);
    setShowSlashMenu(false);
  };

  return (
    <div className="h-full w-full flex overflow-hidden bg-white" dir="rtl">
      {/* ================= COL 1: Conversation List ================= */}
      <div
        className={`${
          selectedConvId ? 'hidden md:flex' : 'flex'
        } w-full md:w-72 lg:w-80 shrink-0 border-l border-slate-200 flex-col bg-slate-50/50 h-full overflow-hidden`}
      >
        {/* Header & Search */}
        <div className="p-3 sm:p-4 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h1 className="font-black text-sm sm:text-base text-slate-900">صندوق هوشمند پیام‌ها</h1>
              <span className="text-[9px] sm:text-[10px] bg-indigo-600 text-white px-2 py-0.5 rounded-full font-bold">
                Super Inbox
              </span>
            </div>
            <span className="text-[11px] sm:text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
              {filteredConversations.length} گفتگو
            </span>
          </div>

          <div className="relative">
            <Search className="absolute right-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی نام یا آیدی مشتری..."
              className="w-full pr-8 pl-3 py-1.5 text-xs bg-slate-100 rounded-xl border border-transparent focus:bg-white focus:border-slate-300 focus:outline-none"
            />
          </div>

          {/* Channel filter tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs">
            {[
              { key: 'all', label: 'همه کانال‌ها' },
              { key: 'instagram', label: '📸 اینستا' },
              { key: 'telegram', label: '✈️ تلگرام' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setChannelFilter(tab.key as any)}
                className={`flex-1 py-1 text-center font-medium rounded-lg text-[10px] sm:text-[11px] transition-all ${
                  channelFilter === tab.key
                    ? 'bg-white text-indigo-700 shadow-xs font-bold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tag filters pill scroll */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px]">
            <button
              onClick={() => setTagFilter('all')}
              className={`px-2 py-0.5 rounded-lg whitespace-nowrap font-bold transition-colors ${
                tagFilter === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              همه تگ‌ها
            </button>
            {AVAILABLE_TAGS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTagFilter(tagFilter === t.key ? 'all' : t.key)}
                className={`px-2 py-0.5 rounded-lg whitespace-nowrap font-bold transition-all border ${
                  tagFilter === t.key
                    ? 'ring-2 ring-indigo-500 shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                } ${t.bg}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Status filter tabs */}
          <div className="flex items-center gap-1 bg-slate-200/60 p-0.5 rounded-lg text-[11px]">
            {[
              { key: 'open', label: 'باز' },
              { key: 'all', label: 'همه وضعیت‌ها' },
              { key: 'resolved', label: 'بسته شده' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key as any)}
                className={`flex-1 py-0.5 text-center font-medium rounded-md transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {convsLoading ? (
            <div className="p-4">
              <LoadingSkeleton rows={5} />
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">مکالمه‌ای یافت نشد.</div>
          ) : (
            filteredConversations.map((c: any) => {
              const isSelected = c.id === selectedConvId;
              const isTgBot = c.channel === 'telegram_bot';
              const isTgUser = c.channel === 'telegram_userbot';
              const convTags: string[] = c.tags || [];

              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedConvId(c.id)}
                  className={`w-full p-3.5 text-right flex items-start gap-3 transition-colors ${
                    isSelected ? 'bg-indigo-50/70 border-r-4 border-indigo-600' : 'hover:bg-slate-100/70'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 text-xs shrink-0 relative">
                    {c.customer?.full_name?.charAt(0) || 'م'}
                    {c.unread_count > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white rounded-full text-[10px] flex items-center justify-center font-bold ring-2 ring-white">
                        {c.unread_count}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 truncate">
                        {c.customer?.full_name || 'مشتری'}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {c.last_message_at ? formatDateTime(c.last_message_at).split(' ')[0] : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 mt-0.5">
                      {isTgBot && (
                        <span className="px-1.5 py-0.2 rounded-md bg-sky-100 text-sky-700 text-[10px] font-bold flex items-center gap-1">
                          <Bot className="w-2.5 h-2.5" />
                          بات تلگرام
                        </span>
                      )}
                      {isTgUser && (
                        <span className="px-1.5 py-0.2 rounded-md bg-blue-100 text-blue-800 text-[10px] font-bold flex items-center gap-1">
                          <User className="w-2.5 h-2.5" />
                          اکانت تلگرام
                        </span>
                      )}
                      {!isTgBot && !isTgUser && (
                        <span className="px-1.5 py-0.2 rounded-md bg-pink-100 text-pink-700 text-[10px] font-bold flex items-center gap-1">
                          <Instagram className="w-2.5 h-2.5" />
                          اینستاگرام
                        </span>
                      )}

                      {c.customer?.telegram_username && (
                        <span className="text-[10px] text-sky-600 truncate font-mono" dir="ltr">
                          @{c.customer.telegram_username}
                        </span>
                      )}
                      {!c.customer?.telegram_username && c.customer?.instagram_username && (
                        <span className="text-[10px] text-pink-600 truncate font-mono" dir="ltr">
                          @{c.customer.instagram_username}
                        </span>
                      )}
                    </div>

                    {/* Render active tags */}
                    {convTags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {convTags.slice(0, 2).map((tagKey) => {
                          const tagObj = AVAILABLE_TAGS.find((t) => t.key === tagKey);
                          return (
                            <span
                              key={tagKey}
                              className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                                tagObj ? tagObj.bg : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {tagObj ? tagObj.label : tagKey}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <p className="text-[11px] text-slate-500 truncate mt-1">
                      {c.last_message || 'پیامی ثبت نشده'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ================= COL 2: Active Chat Thread ================= */}
      <div
        className={`${
          !selectedConvId ? 'hidden md:flex' : 'flex'
        } flex-1 min-w-0 flex-col bg-slate-50 h-full overflow-hidden relative`}
      >
        {selectedConvId && activeCustomer ? (
          <>
            {/* Chat Top Bar */}
            <div className="h-16 px-3 sm:px-5 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Back button on mobile */}
                <button
                  onClick={() => setSelectedConvId(null)}
                  className="md:hidden p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors shrink-0"
                  title="بازگشت به لیست گفتگوها"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm shrink-0">
                  {activeCustomer.full_name?.charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-bold text-xs sm:text-sm text-slate-900 truncate">{activeCustomer.full_name}</h2>
                    {activeConv?.channel === 'telegram_bot' && (
                      <span className="px-1.5 py-0.2 bg-sky-100 text-sky-700 text-[9px] sm:text-[10px] font-bold rounded-full flex items-center gap-1 shrink-0">
                        <Bot className="w-2.5 h-2.5" />
                        ربات
                      </span>
                    )}
                    {activeConv?.channel === 'telegram_userbot' && (
                      <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 text-[9px] sm:text-[10px] font-bold rounded-full flex items-center gap-1 shrink-0">
                        <User className="w-2.5 h-2.5" />
                        تلگرام
                      </span>
                    )}
                    {(!activeConv?.channel || activeConv?.channel === 'instagram') && (
                      <span className="px-1.5 py-0.2 bg-pink-100 text-pink-700 text-[9px] sm:text-[10px] font-bold rounded-full flex items-center gap-1 shrink-0">
                        <Instagram className="w-2.5 h-2.5" />
                        اینستاگرام
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1 truncate" dir="ltr">
                    {activeCustomer.telegram_username ? (
                      <span className="text-sky-600 font-mono truncate">@{activeCustomer.telegram_username}</span>
                    ) : activeCustomer.instagram_username ? (
                      <span className="text-pink-600 font-mono truncate">@{activeCustomer.instagram_username}</span>
                    ) : (
                      <span className="truncate">{activeCustomer.phone || 'کاربر مهمان'}</span>
                    )}
                  </span>
                </div>
              </div>

              {/* Top Controls: Tags & Status & Quick Order & CRM Toggle */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Toggle CRM Sidebar Button */}
                <button
                  onClick={() => setShowCrmSidebar(!showCrmSidebar)}
                  className={`text-xs px-2 sm:px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 transition-all ${
                    showCrmSidebar
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                  title="نمایش/پنهان‌سازی پرونده مشتری"
                >
                  <User className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="hidden xl:inline">پرونده مشتری</span>
                </button>

                {/* Tag Dropdown Trigger */}
                <div className="relative">
                  <button
                    onClick={() => setShowTagMenu(!showTagMenu)}
                    className="text-xs px-2 sm:px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold flex items-center gap-1 transition-all"
                  >
                    <Tag className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="hidden sm:inline">برچسب‌ها</span>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded-full">
                      {currentTags.length}
                    </span>
                  </button>

                  {showTagMenu && (
                    <div className="absolute left-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-30 space-y-1 text-xs">
                      <div className="p-1 font-bold text-slate-400 text-[10px] border-b border-slate-100">
                        انتخاب برچسب‌های گفتگو:
                      </div>
                      {AVAILABLE_TAGS.map((t) => {
                        const isChecked = currentTags.includes(t.key);
                        return (
                          <button
                            key={t.key}
                            onClick={() => toggleTag(t.key)}
                            className="w-full text-right p-2 rounded-xl flex items-center justify-between hover:bg-slate-50 transition-colors"
                          >
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${t.bg}`}>
                              {t.label}
                            </span>
                            {isChecked && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Quick Order Trigger Button */}
                <button
                  onClick={() => setShowQuickOrderModal(true)}
                  className="text-xs px-2.5 sm:px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-bold flex items-center gap-1 shadow-xs transition-all shrink-0"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">صدور فاکتور</span>
                </button>

                {/* Toggle Status */}
                <button
                  onClick={() =>
                    toggleStatusMutation.mutate(activeConv?.status === 'open' ? 'resolved' : 'open')
                  }
                  className={`text-xs p-1.5 sm:px-3 sm:py-1.5 rounded-xl font-semibold transition-colors flex items-center gap-1 ${
                    activeConv?.status === 'open'
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                  }`}
                  title={activeConv?.status === 'open' ? 'بستن مکالمه' : 'بازگشایی مکالمه'}
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{activeConv?.status === 'open' ? 'بستن' : 'بازگشایی'}</span>
                </button>
              </div>
            </div>

            {/* Connection Notice */}
            {!igConnected && (
              <div className="mx-4 mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 flex items-center gap-2">
                <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>پیج اینستاگرام متصل نیست — پیام‌ها لوکال ذخیره می‌شوند و برای ارسال زنده پیج را وصل کنید.</span>
              </div>
            )}
            {sendNotice && (
              <div className="mx-4 mt-2 p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-800 flex items-center gap-2">
                <Database className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>{sendNotice}</span>
              </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3.5">
              {msgsLoading ? (
                <LoadingSkeleton rows={4} />
              ) : messages.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400">
                  پیامی در این گفتگو وجود ندارد.
                </div>
              ) : (
                messages.map((m: any) => {
                  const isStaff = m.sender_type === 'staff';
                  const isInvoice = m.message_type === 'order_invoice';

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isStaff ? 'items-start' : 'items-end'}`}
                    >
                      {isInvoice ? (
                        /* Special Styled Invoice Card Message */
                        <div className="max-w-md p-4 rounded-3xl bg-gradient-to-br from-indigo-900 to-slate-900 text-white shadow-md border border-indigo-500/40 space-y-2.5">
                          <div className="flex items-center justify-between pb-2 border-b border-white/15">
                            <span className="text-xs font-bold flex items-center gap-1.5 text-amber-300">
                              <Receipt className="w-4 h-4" />
                              فاکتور رسمی فروشگاه
                            </span>
                            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                              در انتظار پرداخت
                            </span>
                          </div>
                          <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed font-sans">
                            {m.content}
                          </p>
                          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">درگاه پرداخت امن شاپرک</span>
                            <span className="font-bold text-emerald-400">ارسال به دایرکت مشتری</span>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`max-w-md px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow-xs ${
                            isStaff
                              ? 'bg-indigo-600 text-white rounded-tr-xs'
                              : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-xs'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.content}</p>
                        </div>
                      )}
                      <span className="text-[10px] text-slate-400 mt-1 px-1">
                        {formatDateTime(m.sent_at)}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* AI Smart Reply Suggestions Bar */}
            <div className="px-3 sm:px-4 py-2 bg-gradient-to-r from-indigo-50/90 via-purple-50/70 to-indigo-50/90 border-t border-indigo-100 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                <span className="hidden sm:inline">پیشنهاد هوش مصنوعی:</span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto flex-1">
                {(aiSuggestionsData?.suggestions || []).map((sug: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setMessageInput(sug);
                    }}
                    className="px-2.5 py-1 bg-white hover:bg-indigo-600 hover:text-white border border-indigo-200 rounded-xl text-[11px] text-slate-700 font-medium whitespace-nowrap transition-all shadow-2xs max-w-xs truncate"
                    title={sug}
                  >
                    {sug}
                  </button>
                ))}
              </div>

              <button
                onClick={() => refetchAiSuggestions()}
                disabled={aiFetching}
                className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors shrink-0"
                title="تولید مجدد پیشنهادها"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${aiFetching ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Input & Quick Templates & Slash Commands */}
            <div className="p-3 sm:p-4 bg-white border-t border-slate-200 shrink-0 space-y-2 relative">
              {/* Slash Command Autocomplete Menu */}
              {showSlashMenu && (
                <div className="absolute bottom-16 right-4 left-4 bg-white border border-slate-200 rounded-2xl shadow-2xl p-2 z-40 max-h-56 overflow-y-auto space-y-1 text-xs">
                  <div className="flex items-center justify-between p-1.5 border-b border-slate-100 text-[11px] font-bold text-slate-400">
                    <span>میانبرهای سریع اسلش (Slash Commands):</span>
                    <button onClick={() => setShowSlashMenu(false)} className="text-slate-400 hover:text-slate-600">
                      بستن
                    </button>
                  </div>
                  {SLASH_COMMANDS.map((sc) => (
                    <button
                      key={sc.cmd}
                      onClick={() => selectSlashCommand(sc.text)}
                      className="w-full text-right p-2 hover:bg-indigo-50 rounded-xl flex items-center justify-between transition-colors group"
                    >
                      <div>
                        <span className="font-bold text-indigo-600 font-mono text-xs ml-2">{sc.cmd}</span>
                        <span className="font-bold text-slate-800 text-xs">{sc.title}</span>
                        <p className="text-[10px] text-slate-400 truncate max-w-md mt-0.5">{sc.text}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 group-hover:text-indigo-600">انتخاب ↵</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Quick Template Picker Modal/Dropdown */}
              {showTemplates && (
                <div className="absolute bottom-16 right-4 left-4 bg-white rounded-2xl border border-slate-200 shadow-2xl p-3 z-40 max-h-56 overflow-y-auto space-y-1.5">
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1 text-indigo-600">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>قالب‌های آماده پاسخ سریع</span>
                    </span>
                    <button
                      onClick={() => setShowTemplates(false)}
                      className="text-slate-400 hover:text-slate-600 text-[11px]"
                    >
                      بستن
                    </button>
                  </div>
                  {templates.length === 0 ? (
                    <p className="text-[11px] text-slate-400 py-2">هنوز قالبی ساخته نشده است.</p>
                  ) : (
                    templates.map((tpl: any) => (
                      <button
                        key={tpl.id}
                        onClick={() => {
                          setMessageInput(tpl.content);
                          setShowTemplates(false);
                        }}
                        className="w-full text-right p-2.5 hover:bg-white rounded-xl text-xs transition-colors border border-transparent hover:border-slate-200 space-y-1"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-800">{tpl.name}</span>
                          <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded-md">{tpl.category}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate leading-relaxed">{tpl.content.substring(0, 60)}...</p>
                      </button>
                    ))
                  )}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMutation.mutate(messageInput);
                }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => setShowTemplates(!showTemplates)}
                  className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors shrink-0"
                  title="استفاده از پاسخ‌های آماده"
                >
                  <FileText className="w-5 h-5" />
                </button>
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => handleInputChange(e.target.value)}
                    placeholder="پاسخ خود را بنویسید (یا برای میانبرها / تایپ کنید)..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="absolute left-3 top-2.5 text-[10px] text-slate-400 font-mono hidden sm:inline">
                    / میانبر
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={sendMutation.isPending || !messageInput.trim()}
                  className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4 rotate-180" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
            یک مکالمه را از لیست سمت راست انتخاب کنید.
          </div>
        )}
      </div>

      {/* ================= COL 3: Mini CRM Sidebar ================= */}
      {selectedConvId && activeCustomer && (
        <>
          {/* Mobile backdrop for CRM Drawer */}
          {showCrmSidebar && (
            <div
              className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-2xs lg:hidden"
              onClick={() => setShowCrmSidebar(false)}
            />
          )}

          <div
            className={`fixed lg:static inset-y-0 left-0 z-50 lg:z-auto w-80 lg:w-72 xl:w-80 border-r border-slate-200 bg-white p-4 sm:p-5 overflow-y-auto shrink-0 space-y-5 h-full shadow-2xl lg:shadow-none transition-all duration-200 ${
              showCrmSidebar ? 'block' : 'hidden'
            }`}
          >
            {/* Toast on notes save */}
            {notesSavedToast && (
              <div className="p-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs flex items-center gap-1.5 animate-in fade-in">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>یادداشت پرسنل با موفقیت ذخیره شد.</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    پرونده مشتری و CRM
                  </span>
                  <h3 className="font-bold text-base text-slate-900">{activeCustomer.full_name}</h3>
                </div>
                <button
                  onClick={() => setShowCrmSidebar(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
                  title="بستن پرونده مشتری"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <StatusBadge status={activeCustomer.status} type="customer" />
                {activeCustomer.status === 'vip' && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                    خرید بالا
                  </span>
                )}
              </div>
            </div>

          <div className="space-y-2.5 text-xs border-t border-slate-100 pt-3.5">
            {activeCustomer.telegram_username && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Bot className="w-3.5 h-3.5 text-sky-500" />
                  اکانت تلگرام:
                </span>
                <a
                  href={`https://t.me/${activeCustomer.telegram_username}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-sky-600 hover:underline flex items-center gap-1 font-mono"
                  dir="ltr"
                >
                  @{activeCustomer.telegram_username}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
            {activeCustomer.instagram_username && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Instagram className="w-3.5 h-3.5 text-pink-500" />
                  اینستاگرام:
                </span>
                <a
                  href={`https://instagram.com/${activeCustomer.instagram_username}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-pink-600 hover:underline flex items-center gap-1 font-mono"
                  dir="ltr"
                >
                  @{activeCustomer.instagram_username}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
            {activeCustomer.phone && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  شماره تماس:
                </span>
                <span className="font-medium text-slate-800" dir="ltr">
                  {activeCustomer.phone}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-slate-400">تعداد خرید:</span>
              <span className="font-bold text-slate-800">{activeCustomer.total_orders} سفارش</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">مجموع خرید:</span>
              <span className="font-bold text-emerald-600">
                {formatCurrency(activeCustomer.total_spent)}
              </span>
            </div>
          </div>

          {/* Internal Staff Confidential Notes */}
          <div className="border-t border-slate-100 pt-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                <span>یادداشت محرمانه پرسنل</span>
              </span>
              <span className="text-[10px] text-slate-400">مخفی از خریدار</span>
            </div>
            <textarea
              value={staffNotes}
              onChange={(e) => setStaffNotes(e.target.value)}
              rows={3}
              placeholder="نکات مشتری (مثلاً: حساس به زمان ارسال، سایز دقیق...)"
              className="w-full p-2.5 bg-amber-50/50 border border-amber-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            <button
              onClick={() => saveNotesMutation.mutate(staffNotes)}
              disabled={saveNotesMutation.isPending}
              className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all shadow-xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>ذخیره یادداشت همکاران</span>
            </button>
          </div>

          {/* Recent Orders in Direct */}
          <div className="border-t border-slate-100 pt-3.5 space-y-2.5">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4 text-indigo-600" />
              <span>سفارش‌های قبلی این مشتری</span>
            </span>

            {activeOrders.length === 0 ? (
              <p className="text-[11px] text-slate-400">هنوز سفارشی ثبت نشده است.</p>
            ) : (
              <div className="space-y-2">
                {activeOrders.map((ord: any) => (
                  <Link
                    key={ord.id}
                    to={`/orders/${ord.id}`}
                    className="block p-2.5 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-100 text-xs transition-colors"
                  >
                    <div className="flex justify-between font-bold text-slate-800">
                      <span dir="ltr">{ord.order_number}</span>
                      <span className="text-indigo-600">{formatCurrency(ord.total)}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                      <StatusBadge status={ord.status} type="order" />
                      <span>{formatDateTime(ord.created_at).split(' ')[0]}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Quick link to customer profile */}
          <Link
            to={`/customers/${activeCustomer.id}`}
            className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors block text-center"
          >
            <User className="w-3.5 h-3.5 inline ml-1" />
            <span>مشاهده پرونده کامل مشتری</span>
          </Link>
        </div>
      </>
    )}

      {/* ================= Quick Order Invoice Modal ================= */}
      {showQuickOrderModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <h3 className="font-black text-slate-900 text-base">صدور سریع فاکتور برای مشتری</h3>
              </div>
              <button
                onClick={() => setShowQuickOrderModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              فاکتور بلافاصله در سیستم ثبت شده و لینک پرداخت مستقیم شاپرک و شماره کارت به چت اینستاگرام/تلگرام مشتری ارسال می‌شود:
            </p>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">نام محصول:</label>
                <input
                  type="text"
                  value={orderProductName}
                  onChange={(e) => setOrderProductName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">رنگ و سایز:</label>
                  <input
                    type="text"
                    value={orderVariantInfo}
                    onChange={(e) => setOrderVariantInfo(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">تعداد:</label>
                  <input
                    type="number"
                    min={1}
                    value={orderQty}
                    onChange={(e) => setOrderQty(Number(e.target.value) || 1)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">قیمت واحد (تومان):</label>
                  <input
                    type="number"
                    value={orderPrice}
                    onChange={(e) => setOrderPrice(Number(e.target.value) || 0)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">هزینه پست پیشتاز:</label>
                  <input
                    type="number"
                    value={orderShipping}
                    onChange={(e) => setOrderShipping(Number(e.target.value) || 0)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 flex items-center justify-between font-bold text-emerald-900">
                <span>مبلغ کل فاکتور:</span>
                <span className="text-sm font-black">{formatCurrency(orderPrice * orderQty + orderShipping)}</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickOrderModal(false)}
                  className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl font-bold"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={() => quickOrderMutation.mutate()}
                  disabled={quickOrderMutation.isPending}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/25"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>صدور و ارسال به چت</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
