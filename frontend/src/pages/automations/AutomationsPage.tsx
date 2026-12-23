import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { automationsApi } from '../../api/automations';
import { templatesApi } from '../../api/templates';
import { PageHeader } from '../../components/shared/PageHeader';
import { EmptyState } from '../../components/shared/EmptyState';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import {
  Zap,
  Plus,
  Play,
  Pause,
  Trash2,
  CheckCircle2,
  X,
  Sliders,
  Sparkles,
  Edit3,
  MessageCircle,
  Send,
  Link2,
  HelpCircle,
  ExternalLink,
  Bot,
  Layers,
  Smartphone,
  ChevronDown,
  Info,
} from 'lucide-react';

interface QuickButton {
  id: string;
  title: string;
  url: string;
}

export const AutomationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');
  const [showTriggerHelp, setShowTriggerHelp] = useState(false);

  // Form states
  const [ruleName, setRuleName] = useState('');
  const [ruleDesc, setRuleDesc] = useState('');
  const [triggerType, setTriggerType] = useState('comment_received');

  // Comment targeting & conditions
  const [postTarget, setPostTarget] = useState<'all' | 'specific'>('all');
  const [specificPostUrl, setSpecificPostUrl] = useState('');
  const [keywordOperator, setKeywordOperator] = useState('contains');
  const [keywordValue, setKeywordValue] = useState('');

  // Action fields
  const [actionType, setActionType] = useState('send_dm');
  const [dmMessage, setDmMessage] = useState('');
  const [dmLinkUrl, setDmLinkUrl] = useState('');
  const [dmLinkTitle, setDmLinkTitle] = useState('مشاهده و خرید محصول 🛍️');
  const [publicCommentReply, setPublicCommentReply] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  // Interactive buttons (for DM chatbot / quick replies)
  const [quickButtons, setQuickButtons] = useState<QuickButton[]>([
    { id: '1', title: 'مشاهده و ثبت سفارش 🛒', url: 'http://localhost:5173/pay/ord-101' },
  ]);

  // Fetch automations list
  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['automations'],
    queryFn: async () => {
      const res = await automationsApi.list();
      return res.data;
    },
  });

  // Fetch metadata
  const { data: meta } = useQuery({
    queryKey: ['automationMeta'],
    queryFn: async () => {
      const res = await automationsApi.meta();
      return res.data;
    },
  });

  // Fetch templates for actions
  const { data: templates = [] } = useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const res = await templatesApi.list();
      return res.data;
    },
  });

  // Toggle rule active status
  const toggleMutation = useMutation({
    mutationFn: async (id: string) => automationsApi.toggle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['automations'] });
    },
  });

  // Delete rule
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => automationsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['automations'] });
    },
  });

  // Save (Create or Update)
  const saveMutation = useMutation({
    mutationFn: async () => {
      const conditions: any[] = [];

      // If comment_received: add post target condition
      if (triggerType === 'comment_received') {
        if (postTarget === 'specific' && specificPostUrl.trim()) {
          conditions.push({
            field: 'post_url',
            operator: 'contains',
            value: specificPostUrl.trim(),
          });
        }
      }

      // Add keyword condition if defined
      if (keywordOperator === 'any') {
        conditions.push({
          field: 'text',
          operator: 'any',
          value: '',
        });
      } else if (keywordValue.trim()) {
        conditions.push({
          field: 'text',
          operator: keywordOperator,
          value: keywordValue.trim(),
        });
      }

      // Prepare action payload
      const actionPayload: any = {
        type: actionType,
        params: {
          message: dmMessage.trim() || undefined,
          link_url: dmLinkUrl.trim() || undefined,
          link_title: dmLinkTitle.trim() || undefined,
          public_comment_reply: publicCommentReply.trim() || undefined,
          buttons: quickButtons.filter((b) => b.title.trim()),
          template_id: selectedTemplateId || undefined,
        },
      };

      const payload = {
        name: ruleName.trim(),
        description: ruleDesc.trim() || undefined,
        trigger_type: triggerType,
        conditions,
        actions: [actionPayload],
        is_active: true,
      };

      if (editingRuleId) {
        return automationsApi.update(editingRuleId, payload);
      } else {
        return automationsApi.create(payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['automations'] });
      closeBuilder();
    },
  });

  const openCreateBuilder = (initialTrigger: string = 'comment_received') => {
    setEditingRuleId(null);
    setRuleName('');
    setRuleDesc('');
    setTriggerType(initialTrigger);
    setPostTarget('all');
    setSpecificPostUrl('');
    setKeywordOperator('contains');
    setKeywordValue(initialTrigger === 'comment_received' ? 'قیمت' : '');
    setActionType('send_dm');
    setDmMessage(
      initialTrigger === 'comment_received'
        ? 'سلام عزیزم! 🌸 ممنون از کامنت قشنگتون.\nاطلاعات کامل محصول به همراه لینک سفارش مستقیم براتون ارسال شد:'
        : 'سلام دوست عزیز! به آنلاین‌شاپ ما خوش اومدید. چطور می‌تونم راهنماییتون کنم؟'
    );
    setDmLinkUrl('http://localhost:5173/pay/ord-101');
    setDmLinkTitle('مشاهده محصول و خرید آنلاین 🛍️');
    setPublicCommentReply('دایرکت براتون فرستاده شد عزیزم 📩🌸');
    setSelectedTemplateId('');
    setQuickButtons([
      { id: '1', title: 'خرید و ثبت سفارش آنلاین 🛒', url: 'http://localhost:5173/pay/ord-101' },
      { id: '2', title: 'ارتباط با پشتیبان 👩‍💼', url: 'support' },
    ]);
    setIsBuilderOpen(true);
  };

  const openEditBuilder = (rule: any) => {
    setEditingRuleId(rule.id);
    setRuleName(rule.name || '');
    setRuleDesc(rule.description || '');
    setTriggerType(rule.trigger_type || 'comment_received');

    // Parse conditions
    const conditions = rule.conditions || [];
    const postCond = conditions.find((c: any) => c.field === 'post_url' || c.field === 'post');
    if (postCond) {
      setPostTarget('specific');
      setSpecificPostUrl(postCond.value || '');
    } else {
      setPostTarget('all');
      setSpecificPostUrl('');
    }

    const textCond = conditions.find((c: any) => c.field === 'text' || !c.field);
    if (textCond) {
      setKeywordOperator(textCond.operator || 'contains');
      setKeywordValue(textCond.value || '');
    } else {
      setKeywordOperator('contains');
      setKeywordValue('');
    }

    // Parse actions
    const firstAction = (rule.actions && rule.actions[0]) || {};
    setActionType(firstAction.type || 'send_dm');
    const params = firstAction.params || firstAction;
    setDmMessage(params.message || '');
    setDmLinkUrl(params.link_url || '');
    setDmLinkTitle(params.link_title || 'مشاهده و ثبت سفارش');
    setPublicCommentReply(params.public_comment_reply || '');
    setSelectedTemplateId(params.template_id || '');

    if (params.buttons && Array.isArray(params.buttons) && params.buttons.length > 0) {
      setQuickButtons(
        params.buttons.map((b: any, idx: number) => ({
          id: String(idx + 1),
          title: b.title || '',
          url: b.url || b.payload || '',
        }))
      );
    } else {
      setQuickButtons([]);
    }

    setIsBuilderOpen(true);
  };

  const closeBuilder = () => {
    setIsBuilderOpen(false);
    setEditingRuleId(null);
  };

  const addQuickButton = () => {
    setQuickButtons((prev) => [
      ...prev,
      { id: Date.now().toString(), title: 'دکمه جدید', url: 'http://' },
    ]);
  };

  const removeQuickButton = (id: string) => {
    setQuickButtons((prev) => prev.filter((b) => b.id !== id));
  };

  const updateQuickButton = (id: string, field: 'title' | 'url', val: string) => {
    setQuickButtons((prev) =>
      prev.map((b) => (b.id === id ? { ...b, [field]: val } : b))
    );
  };

  const triggersList = meta?.triggers || [
    { key: 'comment_received', label: 'دریافت کامنت در پست یا ریلز اینستاگرام', category: 'instagram' },
    { key: 'message_received', label: 'دریافت پیام در دایرکت اینستاگرام', category: 'instagram' },
    { key: 'direct_quick_reply', label: 'کلیک مشتری روی دکمه‌های شیشه‌ای دایرکت', category: 'instagram' },
    { key: 'order_created', label: 'ثبت سفارش جدید در فروشگاه', category: 'order' },
    { key: 'order_status_changed', label: 'تغییر وضعیت سفارش (مثلاً پرداخت شده)', category: 'order' },
    { key: 'stock_low', label: 'هشدار کسری موجودی کالا در انبار', category: 'inventory' },
    { key: 'days_since_last_purchase', label: 'گذشت زمان از آخرین خرید (یادآوری مشتری)', category: 'marketing' },
  ];

  const filteredRules = rules.filter((r: any) => {
    if (activeCategoryFilter === 'all') return true;
    if (activeCategoryFilter === 'comment') return r.trigger_type === 'comment_received';
    if (activeCategoryFilter === 'direct')
      return r.trigger_type === 'message_received' || r.trigger_type === 'direct_quick_reply';
    if (activeCategoryFilter === 'store')
      return !['comment_received', 'message_received', 'direct_quick_reply'].includes(r.trigger_type);
    return true;
  });

  return (
    <div className="space-y-6 pb-12" dir="rtl">
      {/* Page Header */}
      <PageHeader
        title="مرکز اتوماسیون هوشمند اینستاگرام (Instagram Flows)"
        subtitle="مدیریت خودکار کامنت به دایرکت، پاسخگویی ۲۴ ساعته دایرکت با کلمات کلیدی و دکمه‌های تعاملی"
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => openCreateBuilder('comment_received')}
              className="flex items-center gap-1.5 bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              <span>اتوماسیون کامنت به دایرکت</span>
            </button>
            <button
              onClick={() => openCreateBuilder('message_received')}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition-all"
            >
              <Bot className="w-4 h-4" />
              <span>اتوماسیون دایرکت و چت‌بات</span>
            </button>
          </div>
        }
      />

      {/* Trigger Educational Banner */}
      <div className="bg-gradient-to-l from-indigo-50/80 via-white to-pink-50/70 p-4 rounded-2xl border border-indigo-100/80 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs mt-0.5">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span>رویداد محرک (Trigger) چیست و چگونه کار می‌کند؟</span>
                <span className="text-[10px] bg-indigo-100 text-indigo-700 font-semibold px-2 py-0.5 rounded-full">
                  راهنمای سریع
                </span>
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                <strong>محرک (Trigger)</strong> جرقه‌ی شروع اتوماسیون است؛ یعنی به محض اینکه مشتری یکی از اقدامات زیر را انجام دهد، سیستم فوراً واکنش نشان می‌دهد:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 text-xs">
                <div className="bg-white/90 p-2.5 rounded-xl border border-pink-200/60 shadow-xs">
                  <span className="font-bold text-pink-700 block mb-1">۱. کامنت روی پست یا ریلز</span>
                  <p className="text-slate-500 text-[11px] leading-relaxed">
                    مشتری زیر یک پست خاص یا تمام ریلزها کلمه‌ای مثل «قیمت» می‌نویسد → سیستم فوراً لینک خرید و اطلاعات را در دایرکت می‌فرستد.
                  </p>
                </div>
                <div className="bg-white/90 p-2.5 rounded-xl border border-indigo-200/60 shadow-xs">
                  <span className="font-bold text-indigo-700 block mb-1">۲. پیام در دایرکت</span>
                  <p className="text-slate-500 text-[11px] leading-relaxed">
                    مشتری در دایرکت سلام می‌دهد یا سوالی می‌پرسد → ربات بر اساس کلمات کلیدی پاسخ داده یا دکمه‌های انتخابی نشان می‌دهد.
                  </p>
                </div>
                <div className="bg-white/90 p-2.5 rounded-xl border border-emerald-200/60 shadow-xs">
                  <span className="font-bold text-emerald-700 block mb-1">۳. دکمه‌های شیشه‌ای دایرکت</span>
                  <p className="text-slate-500 text-[11px] leading-relaxed">
                    مشتری روی گزینه‌های آماده (مثلاً «مشاهده کاتالوگ» یا «پشتیبانی») کلیک می‌کند و پیام متناسب را دریافت می‌کند.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Categories Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveCategoryFilter('all')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeCategoryFilter === 'all'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
          }`}
        >
          تمام اتوماسیون‌ها ({rules.length})
        </button>
        <button
          onClick={() => setActiveCategoryFilter('comment')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeCategoryFilter === 'comment'
              ? 'bg-pink-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>کامنت به دایرکت ({rules.filter((r: any) => r.trigger_type === 'comment_received').length})</span>
        </button>
        <button
          onClick={() => setActiveCategoryFilter('direct')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeCategoryFilter === 'direct'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          <span>دایرکت و چت‌بات ({rules.filter((r: any) => r.trigger_type === 'message_received' || r.trigger_type === 'direct_quick_reply').length})</span>
        </button>
        <button
          onClick={() => setActiveCategoryFilter('store')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeCategoryFilter === 'store'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>فروشگاه و سفارشات</span>
        </button>
      </div>

      {/* Rules Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <LoadingSkeleton rows={4} />
          <LoadingSkeleton rows={4} />
        </div>
      ) : filteredRules.length === 0 ? (
        <EmptyState
          title="هیچ قانونی در این دسته یافت نشد"
          description="با تعریف اتوماسیون جدید، نرخ فروش و پاسخگویی سریع پیج خود را به حداکثر برسانید."
          action={
            <button
              onClick={() => openCreateBuilder('comment_received')}
              className="mt-3 bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-xl"
            >
              ایجاد اولین قانون
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRules.map((rule: any) => {
            const isComment = rule.trigger_type === 'comment_received';
            const isDirect = rule.trigger_type === 'message_received' || rule.trigger_type === 'direct_quick_reply';
            const postCond = (rule.conditions || []).find((c: any) => c.field === 'post_url' || c.field === 'post');
            const keywordCond = (rule.conditions || []).find((c: any) => c.field === 'text' || !c.field);
            const firstAction = (rule.actions && rule.actions[0]) || {};
            const params = firstAction.params || firstAction;

            return (
              <div
                key={rule.id}
                className={`p-5 rounded-2xl border transition-all ${
                  rule.is_active
                    ? 'bg-white border-slate-200/80 shadow-sm hover:shadow-md'
                    : 'bg-slate-50/70 border-slate-200/60 opacity-80'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`p-2.5 rounded-xl ${
                        isComment
                          ? 'bg-pink-50 text-pink-600'
                          : isDirect
                          ? 'bg-indigo-50 text-indigo-600'
                          : 'bg-emerald-50 text-emerald-600'
                      }`}
                    >
                      {isComment ? (
                        <MessageCircle className="w-5 h-5" />
                      ) : isDirect ? (
                        <Bot className="w-5 h-5" />
                      ) : (
                        <Zap className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">{rule.name}</h3>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {triggersList.find((t: any) => t.key === rule.trigger_type)?.label ||
                          rule.trigger_type}
                      </span>
                    </div>
                  </div>

                  {/* Active Toggle Switch */}
                  <button
                    onClick={() => toggleMutation.mutate(rule.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors flex items-center gap-1 ${
                      rule.is_active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {rule.is_active ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>فعال</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>غیرفعال</span>
                      </>
                    )}
                  </button>
                </div>

                {rule.description && (
                  <p className="text-xs text-slate-500 mb-3 leading-relaxed">{rule.description}</p>
                )}

                {/* Details box */}
                <div className="bg-slate-50/80 p-3 rounded-xl border border-slate-100 space-y-2 text-xs text-slate-600 mb-4">
                  {/* Target Post (for comments) */}
                  {isComment && (
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-semibold text-slate-700">پست هدف:</span>
                      {postCond ? (
                        <span className="bg-pink-50 text-pink-700 font-medium px-2 py-0.5 rounded-md truncate max-w-[200px]" title={postCond.value}>
                          پست خاص: {postCond.value}
                        </span>
                      ) : (
                        <span className="bg-emerald-50 text-emerald-700 font-medium px-2 py-0.5 rounded-md">
                          تمام پست‌ها و ریلزها
                        </span>
                      )}
                    </div>
                  )}

                  {/* Conditions */}
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-semibold text-slate-700">شرط کلمه:</span>
                    {keywordCond ? (
                      keywordCond.operator === 'any' ? (
                        <span className="text-slate-500">هر کامنتی بدون کلمه خاص</span>
                      ) : (
                        <span className="bg-indigo-50 text-indigo-700 font-medium px-2 py-0.5 rounded-md">
                          {keywordCond.operator === 'contains' ? 'شامل کلمه' : 'برابر با'} «{keywordCond.value}»
                        </span>
                      )
                    ) : (
                      <span className="text-slate-400">بدون شرط</span>
                    )}
                  </div>

                  {/* Action Summary */}
                  <div className="pt-1 border-t border-slate-200/50 text-[11px]">
                    <span className="font-semibold text-slate-700 block mb-1">پاسخ دایرکت:</span>
                    {params.message ? (
                      <p className="text-slate-600 line-clamp-2 bg-white p-2 rounded-lg border border-slate-100 text-[11px] leading-relaxed">
                        {params.message}
                      </p>
                    ) : params.template_id ? (
                      <span className="text-indigo-600 font-medium">ارسال قالب آماده</span>
                    ) : (
                      <span className="text-slate-400">پیام پیش‌فرض</span>
                    )}

                    {params.link_url && (
                      <div className="flex items-center gap-1.5 text-indigo-600 mt-1 font-medium truncate">
                        <Link2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{params.link_title || 'لینک محصول'}: {params.link_url}</span>
                      </div>
                    )}

                    {params.buttons && params.buttons.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {params.buttons.map((b: any, idx: number) => (
                          <span
                            key={idx}
                            className="bg-slate-200/80 text-slate-700 text-[10px] px-2 py-0.5 rounded-md font-medium"
                          >
                            🔘 {b.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-400">
                  <span className="text-[11px]">تعداد اجرا: {rule.execution_count} بار</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditBuilder(rule)}
                      className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 font-semibold px-2.5 py-1 rounded-lg transition-colors text-[11px]"
                      title="ویرایش قانون"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>ویرایش</span>
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(rule.id)}
                      className="flex items-center gap-1 text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 font-semibold px-2.5 py-1 rounded-lg transition-colors text-[11px]"
                      title="حذف قانون"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Advanced Rule Builder & Editor Modal */}
      {isBuilderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full my-8 p-6 text-right border border-slate-100" dir="rtl">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    {editingRuleId ? 'ویرایش قانون اتوماسیون' : 'طراحی قانون اتوماسیون جدید'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    تنظیم دقیق سناریوهای پاسخگویی، لینک‌ها، دکمه‌های تعاملی و ارسال دایرکت
                  </p>
                </div>
              </div>
              <button
                onClick={closeBuilder}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate();
              }}
              className="mt-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left (Form Fields) */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Rule Name & Desc */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        نام قانون *
                      </label>
                      <input
                        type="text"
                        required
                        value={ruleName}
                        onChange={(e) => setRuleName(e.target.value)}
                        placeholder="مثال: پاسخ خودکار کامنت قیمت"
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        توضیحات (اختیاری)
                      </label>
                      <input
                        type="text"
                        value={ruleDesc}
                        onChange={(e) => setRuleDesc(e.target.value)}
                        placeholder="توضیح کوتاه در مورد این سناریو"
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Trigger Select */}
                  <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/80">
                    <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-500" />
                        <span>رویداد محرک (Trigger) چیست؟ *</span>
                      </span>
                      <span className="text-[11px] text-slate-400 font-normal">
                        رویدادی که اتوماسیون را فعال می‌کند
                      </span>
                    </label>
                    <select
                      value={triggerType}
                      onChange={(e) => setTriggerType(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white font-medium"
                    >
                      {triggersList.map((t: any) => (
                        <option key={t.key} value={t.key}>
                          {t.label}
                        </option>
                      ))}
                    </select>

                    {/* Specific Post Setting (Only for comment_received) */}
                    {triggerType === 'comment_received' && (
                      <div className="mt-3 pt-3 border-t border-slate-200/60 space-y-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          هدف قانون روی کدام پست‌ها اعمال شود؟
                        </label>
                        <div className="flex items-center gap-4 text-xs">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="postTarget"
                              value="all"
                              checked={postTarget === 'all'}
                              onChange={() => setPostTarget('all')}
                              className="text-pink-600 focus:ring-pink-500"
                            />
                            <span>همه پست‌ها و ریلزها</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="postTarget"
                              value="specific"
                              checked={postTarget === 'specific'}
                              onChange={() => setPostTarget('specific')}
                              className="text-pink-600 focus:ring-pink-500"
                            />
                            <span>فقط یک پست یا ریلز مشخص</span>
                          </label>
                        </div>

                        {postTarget === 'specific' && (
                          <div className="mt-2">
                            <input
                              type="text"
                              value={specificPostUrl}
                              onChange={(e) => setSpecificPostUrl(e.target.value)}
                              placeholder="لینک پست را وارد کنید (مثال: https://instagram.com/p/Cxy123 یا شناسه پست)"
                              className="w-full px-3 py-2 text-xs border border-pink-200 rounded-xl bg-pink-50/30 focus:ring-2 focus:ring-pink-500 focus:outline-none"
                            />
                            <span className="text-[10px] text-slate-400 mt-1 block">
                              می‌توانید لینک کامل پست یا شناسه پست در اینستاگرام را وارد کنید.
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Keywords & Conditions */}
                  {(triggerType === 'comment_received' ||
                    triggerType === 'message_received' ||
                    triggerType === 'direct_quick_reply') && (
                    <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-2.5">
                      <label className="block text-xs font-bold text-slate-800">
                        {triggerType === 'comment_received'
                          ? 'شرط متن کامنت مشتری'
                          : 'شرط متن پیام دایرکت مشتری'}
                      </label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <select
                          value={keywordOperator}
                          onChange={(e) => setKeywordOperator(e.target.value)}
                          className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none"
                        >
                          <option value="contains">شامل کلمه/عبارت باشد</option>
                          <option value="equals">دقیقاً برابر باشد با</option>
                          <option value="any">هر پیامی یا کامنتی (بدون شرط کلمه)</option>
                        </select>
                        {keywordOperator !== 'any' && (
                          <input
                            type="text"
                            value={keywordValue}
                            onChange={(e) => setKeywordValue(e.target.value)}
                            placeholder="مثال: قیمت، خرید، سایز، آدرس"
                            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {/* Actions Section */}
                  <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3">
                    <label className="block text-xs font-bold text-slate-800">
                      پاسخ و اقدامات خودکار در دایرکت
                    </label>

                    {/* Message text */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        متن پیام ارسالی در دایرکت:
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={dmMessage}
                        onChange={(e) => setDmMessage(e.target.value)}
                        placeholder="سلام عزیزم! اطلاعات کامل و لینک خرید خدمت شما:"
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed"
                      />
                    </div>

                    {/* Direct Link */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          لینک ارسالی در دایرکت (اختیاری):
                        </label>
                        <input
                          type="text"
                          value={dmLinkUrl}
                          onChange={(e) => setDmLinkUrl(e.target.value)}
                          placeholder="مثال: https://myshop.ir/products/dress-10"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none text-left"
                          dir="ltr"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          عنوان لینک یا دکمه:
                        </label>
                        <input
                          type="text"
                          value={dmLinkTitle}
                          onChange={(e) => setDmLinkTitle(e.target.value)}
                          placeholder="مثال: مشاهده و خرید آنلاین 🛍️"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Interactive Buttons / Quick Replies */}
                    <div className="pt-2 border-t border-slate-200/60">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <span>دکمه‌های تعاملی دایرکت (Quick Replies)</span>
                          <span className="text-[10px] text-indigo-600 font-normal">
                            (برای چت‌بات و راهنمایی مشتری)
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={addQuickButton}
                          className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>افزودن دکمه</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {quickButtons.map((btn) => (
                          <div key={btn.id} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={btn.title}
                              onChange={(e) => updateQuickButton(btn.id, 'title', e.target.value)}
                              placeholder="عنوان دکمه (مثلاً ارتباط با ادمین)"
                              className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white"
                            />
                            <input
                              type="text"
                              value={btn.url}
                              onChange={(e) => updateQuickButton(btn.id, 'url', e.target.value)}
                              placeholder="لینک یا دستور (مثلاً http://...)"
                              className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white text-left"
                              dir="ltr"
                            />
                            <button
                              type="button"
                              onClick={() => removeQuickButton(btn.id)}
                              className="text-rose-500 hover:text-rose-700 p-1.5"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Public Comment Reply (Only for comment_received) */}
                    {triggerType === 'comment_received' && (
                      <div className="pt-2 border-t border-slate-200/60">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          پاسخ خودکار در کامنت (زیر همان کامنت):
                        </label>
                        <input
                          type="text"
                          value={publicCommentReply}
                          onChange={(e) => setPublicCommentReply(e.target.value)}
                          placeholder="مثال: دایرکت براتون فرستاده شد عزیزم 📩🌸"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none"
                        />
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          این پیام به صورت عمومی زیر کامنت مشتری ارسال می‌شود تا انگیجمنت ریلز بالا برود.
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right (Live Phone Preview) */}
                <div className="lg:col-span-5 flex flex-col items-center">
                  <div className="sticky top-4 w-full max-w-[320px]">
                    <div className="flex items-center justify-between mb-2 px-1">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-indigo-600" />
                        <span>پیش‌نمایش زنده در دایرکت</span>
                      </span>
                      <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold">
                        Real-time
                      </span>
                    </div>

                    {/* Smartphone Mockup */}
                    <div className="bg-slate-900 p-3 rounded-[36px] shadow-2xl border-4 border-slate-800 text-slate-900">
                      {/* Phone Screen */}
                      <div className="bg-slate-50 rounded-[28px] overflow-hidden min-h-[460px] flex flex-col justify-between text-right font-sans">
                        {/* Top App Bar */}
                        <div className="bg-white p-3 border-b border-slate-100 flex items-center justify-between shadow-2xs">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-[2px]">
                              <div className="w-full h-full bg-white rounded-full flex items-center justify-center font-bold text-xs text-rose-600">
                                🛍️
                              </div>
                            </div>
                            <div>
                              <p className="text-[11px] font-bold text-slate-900 leading-tight">
                                فروشگاه آنلاین
                              </p>
                              <span className="text-[9px] text-emerald-600 font-medium">پاسخگوی آنلاین</span>
                            </div>
                          </div>
                        </div>

                        {/* Chat Messages Body */}
                        <div className="p-3 space-y-3 flex-1 overflow-y-auto">
                          {/* Incoming Customer Message (Simulated) */}
                          <div className="flex justify-start">
                            <div className="bg-slate-200 text-slate-800 text-[11px] px-3 py-2 rounded-2xl rounded-tr-xs max-w-[80%] shadow-2xs">
                              {triggerType === 'comment_received'
                                ? `[کامنت زیر پست]: ${keywordValue || 'قیمت این کار چنده؟'}`
                                : keywordValue || 'سلام، قیمت و موجودی رو می‌خواستم'}
                            </div>
                          </div>

                          {/* Automated Bot Response */}
                          <div className="flex justify-end">
                            <div className="bg-indigo-600 text-white text-[11px] p-3 rounded-2xl rounded-tl-xs max-w-[90%] shadow-sm space-y-2">
                              <p className="whitespace-pre-line leading-relaxed">
                                {dmMessage || 'متن پیام دایرکت شما در اینجا نمایش داده می‌شود...'}
                              </p>

                              {dmLinkUrl && (
                                <a
                                  href="#"
                                  onClick={(e) => e.preventDefault()}
                                  className="block bg-white/20 hover:bg-white/30 text-white p-2 rounded-xl text-[10px] font-bold text-center border border-white/30 truncate"
                                >
                                  🔗 {dmLinkTitle || 'مشاهده لینک'}
                                </a>
                              )}
                            </div>
                          </div>

                          {/* Interactive Buttons / Quick Replies */}
                          {quickButtons.length > 0 && (
                            <div className="space-y-1.5 pt-2">
                              <span className="text-[9px] text-slate-400 block text-center">
                                گزینه‌های انتخابی مشتری:
                              </span>
                              {quickButtons.map((btn) => (
                                <div
                                  key={btn.id}
                                  className="bg-white border border-indigo-200 text-indigo-700 text-[10px] font-bold py-1.5 px-3 rounded-xl text-center shadow-2xs hover:bg-indigo-50 transition-colors"
                                >
                                  {btn.title}
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Public comment reply notification if comment_received */}
                          {triggerType === 'comment_received' && publicCommentReply && (
                            <div className="bg-pink-50 border border-pink-200/80 p-2 rounded-xl text-[10px] text-pink-800">
                              <span className="font-bold block mb-0.5">💬 پاسخ زیر کامنت:</span>
                              <p className="text-pink-700">{publicCommentReply}</p>
                            </div>
                          )}
                        </div>

                        {/* Bottom Input Bar Mockup */}
                        <div className="bg-white p-2 border-t border-slate-100 flex items-center gap-2">
                          <div className="flex-1 bg-slate-100 rounded-full px-3 py-1.5 text-[10px] text-slate-400 text-right">
                            پیام خود را بنویسید...
                          </div>
                          <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                            <Send className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 pt-5 mt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeBuilder}
                  className="px-5 py-2.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl font-medium transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending || !ruleName.trim()}
                  className="px-6 py-2.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md disabled:opacity-50 transition-all flex items-center gap-2"
                >
                  {saveMutation.isPending ? (
                    <span>در حال ذخیره...</span>
                  ) : editingRuleId ? (
                    <span>بروزرسانی و ذخیره تغییرات</span>
                  ) : (
                    <span>ثبت و فعال‌سازی اتوماسیون</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
