import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  ShoppingCart,
  Package,
  Box,
  Users,
  Bot,
  Zap,
  CreditCard,
  Settings,
  Store,
  ExternalLink,
  Plus,
  ArrowRight,
  Truck,
  Sparkles,
  Command,
  X,
} from 'lucide-react';

interface CommandItem {
  id: string;
  title: string;
  category: 'صفحات و پنل‌ها' | 'اقدامات سریع' | 'فروشگاه و مشتریان';
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  shortcut?: string;
  badge?: string;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const commands: CommandItem[] = [
    // Pages
    {
      id: 'dash',
      title: 'پیشخوان مدیریت و آمار',
      category: 'صفحات و پنل‌ها',
      icon: LayoutDashboard,
      action: () => {
        navigate('/dashboard');
        onClose();
      },
    },
    {
      id: 'orders',
      title: 'مدیریت و پیگیری سفارشات',
      category: 'صفحات و پنل‌ها',
      icon: ShoppingCart,
      action: () => {
        navigate('/orders');
        onClose();
      },
      shortcut: 'O',
    },
    {
      id: 'products',
      title: 'کاتالوگ محصولات و قیمت‌ها',
      category: 'صفحات و پنل‌ها',
      icon: Package,
      action: () => {
        navigate('/products');
        onClose();
      },
      shortcut: 'P',
    },
    {
      id: 'inventory',
      title: 'انبارداری ماتریسی و کنترل موجودی',
      category: 'صفحات و پنل‌ها',
      icon: Box,
      action: () => {
        navigate('/inventory');
        onClose();
      },
      shortcut: 'I',
    },
    {
      id: 'telegram',
      title: 'تنظیمات ربات و کانال تلگرام',
      category: 'صفحات و پنل‌ها',
      icon: Bot,
      action: () => {
        navigate('/telegram');
        onClose();
      },
      badge: 'Telegram Bot',
    },
    {
      id: 'automations',
      title: 'اتوماسیون هوشمند کامنت و دایرکت',
      category: 'صفحات و پنل‌ها',
      icon: Zap,
      action: () => {
        navigate('/automations');
        onClose();
      },
    },
    {
      id: 'customers',
      title: 'باشگاه مشتریان و CRM',
      category: 'صفحات و پنل‌ها',
      icon: Users,
      action: () => {
        navigate('/customers');
        onClose();
      },
    },
    {
      id: 'billing',
      title: 'اشتراک و صورت‌حساب',
      category: 'صفحات و پنل‌ها',
      icon: CreditCard,
      action: () => {
        navigate('/billing');
        onClose();
      },
    },
    {
      id: 'settings',
      title: 'تنظیمات فروشگاه و درگاه‌های پرداخت',
      category: 'صفحات و پنل‌ها',
      icon: Settings,
      action: () => {
        navigate('/settings');
        onClose();
      },
    },

    // Fast Actions
    {
      id: 'add-product',
      title: 'افزودن محصول جدید به فروشگاه',
      category: 'اقدامات سریع',
      icon: Plus,
      action: () => {
        navigate('/products');
        onClose();
      },
    },
    {
      id: 'telegram-send',
      title: 'ارسال پست کاتالوگ جدید به کانال تلگرام',
      category: 'اقدامات سریع',
      icon: Bot,
      action: () => {
        navigate('/telegram?tab=channel');
        onClose();
      },
      badge: 'ارسال فوری',
    },
    {
      id: 'open-store',
      title: 'مشاهده ویترین زنده فروشگاه اینترنتی',
      category: 'فروشگاه و مشتریان',
      icon: Store,
      action: () => {
        window.open('/store', '_blank');
        onClose();
      },
      badge: 'ویترین مشتری',
    },
  ];

  // Filter commands by search
  const filtered = commands.filter((cmd) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      cmd.title.toLowerCase().includes(q) ||
      cmd.category.toLowerCase().includes(q)
    );
  });

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          filtered[selectedIndex].action();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filtered, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="bg-white rounded-3xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden text-right relative"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50/70">
          <Search className="w-5 h-5 text-indigo-600 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="جستجو در بخش‌ها، محصولات، سفارشات یا اقدامات سریع..."
            className="w-full text-xs sm:text-sm bg-transparent border-0 focus:outline-none placeholder:text-slate-400 font-medium text-slate-800"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-mono text-slate-500 bg-white border border-slate-200 rounded-lg shadow-2xs">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 space-y-2">
              <Sparkles className="w-8 h-8 text-slate-300 mx-auto" />
              <p>دستوری با عبارت «{query}» یافت نشد.</p>
            </div>
          ) : (
            filtered.map((item, index) => {
              const isSelected = index === selectedIndex;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl text-xs font-semibold transition-all text-right ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-indigo-50 text-indigo-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate">{item.title}</p>
                      <p
                        className={`text-[10px] ${
                          isSelected ? 'text-indigo-200' : 'text-slate-400'
                        }`}
                      >
                        {item.category}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {item.shortcut && (
                      <kbd
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {item.shortcut}
                      </kbd>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="font-mono bg-white border border-slate-200 px-1 rounded shadow-2xs">↑</kbd>{' '}
              <kbd className="font-mono bg-white border border-slate-200 px-1 rounded shadow-2xs">↓</kbd> جابجایی
            </span>
            <span>
              <kbd className="font-mono bg-white border border-slate-200 px-1 rounded shadow-2xs">Enter</kbd> انتخاب
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-indigo-600 font-bold">
            <Command className="w-3.5 h-3.5" />
            <span>CommerceFlow Spotlight</span>
          </div>
        </div>
      </div>
    </div>
  );
};

