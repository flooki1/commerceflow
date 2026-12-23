import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useUiStore } from '../../store/ui';
import { useAuthStore } from '../../store/auth';
import {
  LayoutDashboard,
  MessageSquare,
  MessageCircle,
  Users,
  Package,
  Box,
  ShoppingCart,
  Zap,
  Megaphone,
  Bell,
  FileSpreadsheet,
  Settings,
  LogOut,
  ShoppingBag,
  CreditCard,
  Shield,
  Bot,
  Store,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export const Sidebar: React.FC = () => {
  const { sidebarOpen } = useUiStore();
  const { user, workspace, logout } = useAuthStore();
  const navigate = useNavigate();

  if (!sidebarOpen) return null;

  const navItems = [
    { label: 'پیشخوان و آمار', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'صندوق پیام‌ها (Inbox)', icon: MessageSquare, path: '/inbox' },
    { label: 'کامنت‌های اینستاگرام', icon: MessageCircle, path: '/comments' },
    { label: 'مشتریان', icon: Users, path: '/customers' },
    { label: 'سفارشات', icon: ShoppingCart, path: '/orders' },
    { label: 'انبارداری', icon: Box, path: '/inventory' },
    { label: 'محصولات', icon: Package, path: '/products' },
    { label: 'ویترین و فروشگاه آنلاین', icon: Store, path: '/store-settings', badge: 'جدید' },
    { label: 'اتوماسیون اینستاگرام', icon: Zap, path: '/automations' },
    { label: 'اتوماسیون تلگرام', icon: Bot, path: '/telegram', badge: 'BOT' },
    { label: 'کمپین‌ها', icon: Megaphone, path: '/campaigns' },
    { label: 'پیگیری‌ها', icon: Bell, path: '/followups' },
    { label: 'گزارش‌گیری', icon: FileSpreadsheet, path: '/reports' },
    { label: 'اشتراک و صورت‌حساب', icon: CreditCard, path: '/billing' },
    { label: 'تنظیمات', icon: Settings, path: '/settings' },
    { label: 'مدیریت ارشد و پشتیبانی کل', icon: Shield, path: '/admin', badge: '🔒 VIP' },
  ];

  const filteredNavItems = navItems.filter((item) => {
    if (item.path === '/admin') {
      return Boolean(user?.is_superuser);
    }
    return true;
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col transition-all duration-300 select-none z-30 shrink-0">
      {/* Brand & Store Header */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-tight text-white block">CommerceFlow</span>
              <NavLink
                to="/billing"
                className="text-[9px] font-black px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/30 transition-colors"
                title="مشاهده پلن اشتراک"
              >
                PRO
              </NavLink>
            </div>
            <span className="text-[11px] text-slate-400 block truncate max-w-[130px]">
              {workspace?.name || 'فروشگاه لباس'}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {filteredNavItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-xl transition-all',
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              )
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge && (
              <span className="px-1.5 py-0.5 rounded-md bg-sky-500/20 text-sky-300 text-[9px] font-black border border-sky-500/30">
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User Footer Profile */}
      <div className="p-3 border-t border-slate-800/80">
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 font-bold flex items-center justify-center text-xs shrink-0">
              {user?.full_name?.charAt(0) || 'A'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-200 truncate">
                {user?.full_name || 'کاربر'}
              </p>
              <p className="text-[10px] text-slate-400 truncate text-right" dir="ltr">
                {user?.email || 'admin@demo.com'}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
            title="خروج از حساب"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
