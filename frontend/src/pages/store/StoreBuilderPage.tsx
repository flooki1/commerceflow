import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../../api/settings';
import { PageHeader } from '../../components/shared/PageHeader';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatCurrency } from '../../lib/utils';
import {
  Store,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Flame,
  Clock,
  Instagram,
  ShoppingBag,
  Heart,
  Truck,
  RotateCcw,
  CreditCard,
  ShieldCheck,
  Star,
  Users,
  Smartphone,
  Tablet,
  Monitor,
  Eye,
  Plus,
  Trash2,
  Edit3,
  Save,
  MessageCircle,
  HelpCircle,
  Percent,
  Sliders,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

export const StoreBuilderPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<
    'flash_sale' | 'stories' | 'social_proof' | 'ai_stylist' | 'reviews' | 'branding' | 'preview'
  >('flash_sale');

  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [copiedLink, setCopiedLink] = useState(false);
  const [saveToast, setSaveToast] = useState(false);

  // Fetch current store settings
  const { data: storeData, isLoading } = useQuery({
    queryKey: ['storefront-settings'],
    queryFn: async () => {
      const res = await settingsApi.getStorefrontSettings();
      return res.data;
    },
  });

  // Local form state
  const [form, setForm] = useState({
    store_description: '',
    store_notice: '',
    contact_phone: '',
    shipping_default_fee: 45000,
    shipping_free_threshold: 1000000,
    flash_sale_enabled: true,
    flash_sale_title: 'پیشنهاد شگفت‌انگیز ۲۴ ساعته امروز',
    flash_sale_discount_percent: 35,
    flash_sale_ends_in_hours: 14,
    social_proof_enabled: true,
    ai_stylist_enabled: true,
    stories: [] as any[],
    reviews: [] as any[],
  });

  // Story creator modal state
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [newStoryTitle, setNewStoryTitle] = useState('');
  const [newStoryCover, setNewStoryCover] = useState('');
  const [newStorySlideImg, setNewStorySlideImg] = useState('');
  const [newStorySlideCaption, setNewStorySlideCaption] = useState('');
  const [newStoryCustomer, setNewStoryCustomer] = useState('');

  // Review creator modal state
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [newReviewAuthor, setNewReviewAuthor] = useState('');
  const [newReviewCity, setNewReviewCity] = useState('تهران');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [newReviewProduct, setNewReviewProduct] = useState('هودی کلاه‌دار پاییزه');

  useEffect(() => {
    if (storeData) {
      setForm({
        store_description: storeData.store_description || '',
        store_notice: storeData.store_notice || '',
        contact_phone: storeData.contact_phone || '',
        shipping_default_fee: storeData.shipping_default_fee ?? 45000,
        shipping_free_threshold: storeData.shipping_free_threshold ?? 1000000,
        flash_sale_enabled: storeData.flash_sale_enabled ?? true,
        flash_sale_title: storeData.flash_sale_title || 'پیشنهاد شگفت‌انگیز ۲۴ ساعته امروز',
        flash_sale_discount_percent: storeData.flash_sale_discount_percent ?? 35,
        flash_sale_ends_in_hours: storeData.flash_sale_ends_in_hours ?? 14,
        social_proof_enabled: storeData.social_proof_enabled ?? true,
        ai_stylist_enabled: storeData.ai_stylist_enabled ?? true,
        stories: storeData.stories || [],
        reviews: storeData.reviews || [],
      });
    }
  }, [storeData]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (updatedData: any) => {
      const res = await settingsApi.updateStorefrontSettings(updatedData);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront-settings'] });
      queryClient.invalidateQueries({ queryKey: ['public-store-profile'] });
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 2500);
    },
  });

  const handleSave = () => {
    saveMutation.mutate(form);
  };

  const copyPublicStoreLink = () => {
    const url = `${window.location.origin}/store`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const addStory = () => {
    if (!newStoryTitle.trim()) return;
    const newStory = {
      id: `s_${Date.now()}`,
      title: newStoryTitle.trim(),
      cover:
        newStoryCover.trim() ||
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400',
      slides: [
        {
          image:
            newStorySlideImg.trim() ||
            newStoryCover.trim() ||
            'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800',
          caption: newStorySlideCaption.trim() || 'رضایت مشتری عزیز و ارسال سریع پستی ✨',
          customer: newStoryCustomer.trim() || 'مشتری گرامی',
        },
      ],
    };

    const updated = [...form.stories, newStory];
    setForm({ ...form, stories: updated });
    saveMutation.mutate({ ...form, stories: updated });
    setIsStoryModalOpen(false);
    setNewStoryTitle('');
    setNewStoryCover('');
    setNewStorySlideImg('');
    setNewStorySlideCaption('');
    setNewStoryCustomer('');
  };

  const deleteStory = (id: string) => {
    const updated = form.stories.filter((s: any) => s.id !== id);
    setForm({ ...form, stories: updated });
    saveMutation.mutate({ ...form, stories: updated });
  };

  const addReview = () => {
    if (!newReviewAuthor.trim() || !newReviewComment.trim()) return;
    const newRev = {
      id: `rev_${Date.now()}`,
      author: newReviewAuthor.trim(),
      city: newReviewCity.trim(),
      rating: newReviewRating,
      comment: newReviewComment.trim(),
      date: new Date().toLocaleDateString('fa-IR'),
      verified_purchase: true,
      product_name: newReviewProduct.trim(),
      likes: 12,
    };
    const updated = [newRev, ...form.reviews];
    setForm({ ...form, reviews: updated });
    saveMutation.mutate({ ...form, reviews: updated });
    setIsReviewModalOpen(false);
    setNewReviewAuthor('');
    setNewReviewComment('');
  };

  const deleteReview = (id: string) => {
    const updated = form.reviews.filter((r: any) => r.id !== id);
    setForm({ ...form, reviews: updated });
    saveMutation.mutate({ ...form, reviews: updated });
  };

  if (isLoading) {
    return (
      <div className="space-y-6" dir="rtl">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 font-sans" dir="rtl">
      {/* Top Header */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-800 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-slate-900 text-lg">سازنده و مدیریت ویترین فروشگاه</h1>
                <span className="text-[10px] font-black bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">
                  Super Storefront 2.0
                </span>
              </div>
              <p className="text-xs text-slate-400">
                شخصی‌سازی ظاهر، استوری‌های اینستاگرام، پیشنهاد شگفت‌انگیز، اعلان‌های زنده خرید و نظرات
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={copyPublicStoreLink}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all border border-slate-200"
            title="کپی آدرس اختصاصی فروشگاه"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copiedLink ? 'لینک کپی شد!' : 'کپی لینک ویترین'}</span>
          </button>

          <a
            href="/store"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl transition-all border border-indigo-200 shadow-2xs"
          >
            <Eye className="w-4 h-4" />
            <span>مشاهده زنده در صفحه جدید</span>
            <ExternalLink className="w-3.5 h-3.5 text-indigo-400" />
          </a>

          <button
            onClick={handleSave}
            disabled={saveMutation.isPending}
            className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl transition-all shadow-md shadow-indigo-600/20 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saveMutation.isPending ? 'در حال ذخیره‌سازی...' : 'ذخیره تغییرات ویترین'}</span>
          </button>
        </div>
      </div>

      {/* Save Success Toast */}
      {saveToast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center justify-between shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>تنظیمات ویترین با موفقیت ذخیره شد و در صفحه عمومی مشتریان اعمال گردید.</span>
          </div>
          <span className="text-[11px] text-emerald-600">هم‌اکنون در آدرس /store قابل مشاهده است</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-slate-200">
        {[
          { key: 'flash_sale', label: 'پیشنهاد شگفت‌انگیز (Flash Sale)', icon: Flame },
          { key: 'stories', label: 'استوری‌های ویترین (Stories)', icon: Instagram },
          { key: 'social_proof', label: 'اعلان‌های زنده خرید خریداران', icon: Users },
          { key: 'ai_stylist', label: 'مشاور هوش مصنوعی سایز و استایل', icon: Sparkles },
          { key: 'reviews', label: 'نظرات و رضایت خریداران', icon: Star },
          { key: 'branding', label: 'برندینگ و ارسال رایگان', icon: Sliders },
          { key: 'preview', label: 'شبیه‌ساز پیش‌نمایش زنده', icon: Monitor },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ======================================================== */}
      {/* TAB 1: Flash Sale Manager */}
      {/* ======================================================== */}
      {activeTab === 'flash_sale' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-rose-600" />
                <h3 className="font-extrabold text-base text-slate-900">
                  پیشنهاد شگفت‌انگیز ۲۴ ساعته (Flash Sale Banner)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                تایمر شمارش معکوس زنده و بنر آتشین ایجاد حس اضطرار و افزایش فوری نرخ خرید کالاها
              </p>
            </div>

            {/* Toggle switch */}
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={form.flash_sale_enabled}
                onChange={(e) => setForm({ ...form, flash_sale_enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
              <span className="mr-3 text-xs font-bold text-slate-700">
                {form.flash_sale_enabled ? 'فعال در بالای سایت' : 'غیرفعال'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  عنوان بنر شگفت‌انگیز:
                </label>
                <input
                  type="text"
                  value={form.flash_sale_title}
                  onChange={(e) => setForm({ ...form, flash_sale_title: e.target.value })}
                  placeholder="مثال: پیشنهاد شگفت‌انگیز ۲۴ ساعته پاییزه"
                  className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    درصد تخفیف نمایشی بنر (%):
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={90}
                    value={form.flash_sale_discount_percent}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        flash_sale_discount_percent: Number(e.target.value) || 30,
                      })
                    }
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    مدت زمان انقضای تایمر (ساعت):
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={72}
                    value={form.flash_sale_ends_in_hours}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        flash_sale_ends_in_hours: Number(e.target.value) || 24,
                      })
                    }
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Live Visual Card Preview */}
            <div className="p-4 bg-gradient-to-br from-rose-950 via-slate-900 to-indigo-950 rounded-2xl text-white space-y-3 border border-rose-500/30 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white flex items-center gap-1">
                    <Flame className="w-3 h-3" />
                    حراج ویژه
                  </span>
                  <span className="text-[11px] font-mono text-amber-300 font-bold">
                    %{form.flash_sale_discount_percent} تخفیف
                  </span>
                </div>
                <h4 className="font-black text-sm text-white mt-2">{form.flash_sale_title}</h4>
                <p className="text-[11px] text-slate-300 mt-1">
                  تایمر زنده معکوس در صفحه خریداران فعال خواهد شد.
                </p>
              </div>

              <div className="bg-white/10 p-2.5 rounded-xl border border-white/10 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300 text-[10px]">فرصت باقی‌مانده:</span>
                <span className="text-amber-400 font-bold font-mono">
                  {form.flash_sale_ends_in_hours}:۱۴:۲۲
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: Instagram Stories Highlights */}
      {/* ======================================================== */}
      {activeTab === 'stories' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Instagram className="w-5 h-5 text-pink-600" />
                <h3 className="font-extrabold text-base text-slate-900">
                  استوری‌های اینستاگرامی ویترین (Story Highlights)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                دایره‌های استوری متحرک بالای فروشگاه با قابلیت نمایش اسلایدی تمام‌صفحه و لینک به خرید
              </p>
            </div>

            <button
              onClick={() => setIsStoryModalOpen(true)}
              className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm shadow-pink-600/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن استوری جدید</span>
            </button>
          </div>

          {/* Stories List */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {form.stories.map((s: any) => (
              <div
                key={s.id}
                className="group relative bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col items-center text-center space-y-2 hover:border-pink-300 hover:shadow-md transition-all"
              >
                <button
                  onClick={() => deleteStory(s.id)}
                  className="absolute top-2 left-2 p-1 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg shadow-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  title="حذف این استوری"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                <div className="w-16 h-16 rounded-full p-0.5 bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600">
                  <div className="w-full h-full rounded-full overflow-hidden border-2 border-white bg-slate-200">
                    <img src={s.cover} alt={s.title} className="w-full h-full object-cover" />
                  </div>
                </div>

                <span className="font-bold text-xs text-slate-800 truncate w-full">{s.title}</span>
                <span className="text-[10px] text-slate-400">
                  {(s.slides || []).length} اسلاید
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: Social Proof Live Purchases Ticker */}
      {/* ======================================================== */}
      {activeTab === 'social_proof' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                <h3 className="font-extrabold text-base text-slate-900">
                  اعلان‌های زنده خرید مشتریان (Social Proof Notifications)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                پاپ‌آپ‌های لحظه‌ای در گوشه پایین فروشگاه که ثبت سفارش‌های اخیر را نشان می‌دهند و اعتماد مشتری را چند برابر می‌کنند
              </p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={form.social_proof_enabled}
                onChange={(e) => setForm({ ...form, social_proof_enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              <span className="mr-3 text-xs font-bold text-slate-700">
                {form.social_proof_enabled ? 'فعال و خودکار' : 'غیرفعال'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <h4 className="font-bold text-xs text-slate-800">پیش‌نمایش زنده در صفحه خریدار:</h4>
              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-lg max-w-sm flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0">
                  🛍️
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-xs text-slate-900">سحر نعمتی از اصفهان</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    ۳ دقیقه پیش «هودی کلاه‌دار پاییزه» را ثبت کرد.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-2 text-xs text-indigo-900">
              <p className="font-bold">مزیت فعال بودن این قابلیت:</p>
              <ul className="list-disc pr-4 space-y-1 text-slate-600 text-[11px]">
                <li>کاهش چشمگیر شک و تردید کاربران در زمان تصمیم‌گیری برای پرداخت.</li>
                <li>نمایش زنده اعتبار فروشگاه شما در تمام شهرهای ایران.</li>
                <li>ایجاد انگیزه ناخودآگاه با حس عقب نماندن از بقیه خریداران (FOMO).</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: AI Stylist & Size Advisor */}
      {/* ======================================================== */}
      {activeTab === 'ai_stylist' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h3 className="font-extrabold text-base text-slate-900">
                  مشاور هوش مصنوعی انتخاب سایز و استایل (AI Stylist)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                ویجت تعاملی محاسبه سایز دقیق بر اساس قد، وزن و فرم بدن به همراه پیشنهاد ست‌های لباس هماهنگ
              </p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={form.ai_stylist_enabled}
                onChange={(e) => setForm({ ...form, ai_stylist_enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              <span className="mr-3 text-xs font-bold text-slate-700">
                {form.ai_stylist_enabled ? 'فعال در فروشگاه' : 'غیرفعال'}
              </span>
            </label>
          </div>

          <div className="p-4 bg-gradient-to-r from-amber-50 via-purple-50 to-indigo-50 border border-amber-200 rounded-2xl flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-md">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-xs text-slate-900">
                کاهش ۹۰ درصدی مرجوعی‌ها به دلیل سایز اشتباه
              </h4>
              <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                مشتریان با وارد کردن قد و وزن تقریبی و انتخاب فرم تنخور (فیت یا لش)، در لحظه سایز ایده‌آل خود را دریافت می‌کنند و نیازی به سوال پرسیدن مکرر در دایرکت نخواهند داشت.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: Customer Reviews Hub */}
      {/* ======================================================== */}
      {activeTab === 'reviews' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="font-extrabold text-base text-slate-900">
                  نظرات و تجربیات خریداران واقعی (Customer Reviews)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                مدیریت، تایید و نمایش بازخوردهای ثبت شده با نشان خریدار تایید شده و ستاره کیفی
              </p>
            </div>

            <button
              onClick={() => setIsReviewModalOpen(true)}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن نظر برگزیده</span>
            </button>
          </div>

          {/* Reviews Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {form.reviews.map((r: any) => (
              <div
                key={r.id}
                className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5 relative group hover:border-indigo-300 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{r.author}</span>
                    <span className="text-[10px] text-slate-400">({r.city})</span>
                    {r.verified_purchase && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-md flex items-center gap-1">
                        <Check className="w-2.5 h-2.5" />
                        تایید شده
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: r.rating || 5 }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                    ))}
                    <button
                      onClick={() => deleteReview(r.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2"
                      title="حذف نظر"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{r.comment}</p>

                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/60">
                  <span>محصول: {r.product_name}</span>
                  <span>{r.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 6: Branding & Shipping Policies */}
      {/* ======================================================== */}
      {activeTab === 'branding' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="font-extrabold text-base text-slate-900">
              برندینگ، متن اعلان متحرک و قوانین ارسال رایگان
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              تنظیمات پیام‌های هدر، کرایه پیشتاز، و سقف ارسال رایگان سبد خرید
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  متن بنر اعلان بالای سایت (Announcement Bar):
                </label>
                <input
                  type="text"
                  value={form.store_notice}
                  onChange={(e) => setForm({ ...form, store_notice: e.target.value })}
                  placeholder="مثال: ارسال فوری با پست پیشتاز به سراسر کشور • ضمانت تعویض ۴۸ ساعته"
                  className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  شعار و توضیحات هدر فروشگاه:
                </label>
                <textarea
                  rows={3}
                  value={form.store_description}
                  onChange={(e) => setForm({ ...form, store_description: e.target.value })}
                  placeholder="مثال: تنوع بی‌نظیر انواع هودی، دورس، تیشرت و شلوارهای ترند با بهترین کیفیت دوخت"
                  className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  هزینه پیش‌فرض پست پیشتاز (تومان):
                </label>
                <input
                  type="number"
                  value={form.shipping_default_fee}
                  onChange={(e) =>
                    setForm({ ...form, shipping_default_fee: Number(e.target.value) || 0 })
                  }
                  className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  سقف ارسال رایگان سبد خرید (تومان):
                </label>
                <input
                  type="number"
                  value={form.shipping_free_threshold}
                  onChange={(e) =>
                    setForm({ ...form, shipping_free_threshold: Number(e.target.value) || 0 })
                  }
                  className="w-full px-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  سبدهای بالای این مبلغ به صورت خودکار هزینه پست‌شان صفر تومان ثبت خواهد شد.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 7: Live Device Frame Simulator */}
      {/* ======================================================== */}
      {activeTab === 'preview' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                شبیه‌ساز پیش‌نمایش زنده در انواع نمایشگرها
              </h3>
              <p className="text-xs text-slate-400">
                مشاهده نحوه نمایش دقیق فروشگاه در موبایل، تبلت و مانیتور مشتریان
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setPreviewDevice('desktop')}
                className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  previewDevice === 'desktop'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Monitor className="w-4 h-4" />
                <span className="hidden sm:inline">دسکتاپ</span>
              </button>
              <button
                onClick={() => setPreviewDevice('tablet')}
                className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  previewDevice === 'tablet'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Tablet className="w-4 h-4" />
                <span className="hidden sm:inline">تبلت</span>
              </button>
              <button
                onClick={() => setPreviewDevice('mobile')}
                className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  previewDevice === 'mobile'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span className="hidden sm:inline">موبایل</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center bg-slate-100 p-4 rounded-2xl overflow-hidden min-h-[600px]">
            <div
              className={`bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-300 transition-all duration-300 ${
                previewDevice === 'mobile'
                  ? 'w-[375px] h-[667px]'
                  : previewDevice === 'tablet'
                  ? 'w-[768px] h-[750px]'
                  : 'w-full h-[750px]'
              }`}
            >
              <iframe
                src="/store"
                title="Store Preview"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Story Creator Modal */}
      {/* ======================================================== */}
      {isStoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Instagram className="w-5 h-5 text-pink-600" />
                <h3 className="font-black text-slate-900 text-base">افزودن هایلایت استوری جدید</h3>
              </div>
              <button onClick={() => setIsStoryModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">عنوان استوری (روی دایره):</label>
                <input
                  type="text"
                  value={newStoryTitle}
                  onChange={(e) => setNewStoryTitle(e.target.value)}
                  placeholder="مثال: مسابقه و جایزه"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">آدرس تصویر کاور دایره (URL):</label>
                <input
                  type="text"
                  value={newStoryCover}
                  onChange={(e) => setNewStoryCover(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">تصویر اسلاید اول (URL):</label>
                <input
                  type="text"
                  value={newStorySlideImg}
                  onChange={(e) => setNewStorySlideImg(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">متن یا کپشن اسلاید:</label>
                <textarea
                  rows={2}
                  value={newStorySlideCaption}
                  onChange={(e) => setNewStorySlideCaption(e.target.value)}
                  placeholder="توضیحات و کپشن جذاب اسلاید..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">نام یا موضوع فرستنده:</label>
                <input
                  type="text"
                  value={newStoryCustomer}
                  onChange={(e) => setNewStoryCustomer(e.target.value)}
                  placeholder="مثال: رضایت مشتری از کرج"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsStoryModalOpen(false)}
                  className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl font-bold"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={addStory}
                  className="px-5 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl font-bold shadow-md shadow-pink-600/25"
                >
                  افزودن استوری
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Review Creator Modal */}
      {/* ======================================================== */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="font-black text-slate-900 text-base">افزودن نظر برگزیده خریدار</h3>
              </div>
              <button onClick={() => setIsReviewModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">نام خریدار:</label>
                  <input
                    type="text"
                    value={newReviewAuthor}
                    onChange={(e) => setNewReviewAuthor(e.target.value)}
                    placeholder="مثال: سارا محمدی"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">شهر:</label>
                  <input
                    type="text"
                    value={newReviewCity}
                    onChange={(e) => setNewReviewCity(e.target.value)}
                    placeholder="مثال: اصفهان"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">امتیاز کیفی (از ۱ تا ۵):</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewReviewRating(star)}
                      className="p-1 text-amber-500 transition-transform hover:scale-125"
                    >
                      <Star
                        className={`w-6 h-6 ${star <= newReviewRating ? 'fill-amber-500' : 'text-slate-300'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">متن نظر و تجربه خرید:</label>
                <textarea
                  rows={3}
                  value={newReviewComment}
                  onChange={(e) => setNewReviewComment(e.target.value)}
                  placeholder="کیفیت دوخت و متریال عالی بود..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">نام محصول خریداری شده:</label>
                <input
                  type="text"
                  value={newReviewProduct}
                  onChange={(e) => setNewReviewProduct(e.target.value)}
                  placeholder="مثال: هودی کلاه‌دار پاییزه"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl font-bold"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={addReview}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl font-bold shadow-md shadow-amber-500/25"
                >
                  ثبت و انتشار نظر
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

