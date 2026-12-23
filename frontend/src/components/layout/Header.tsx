import React from 'react';
import { Menu, Search, Store, ExternalLink, Sparkles, Bell } from 'lucide-react';
import { useUiStore } from '../../store/ui';
import { useAuthStore } from '../../store/auth';

interface HeaderProps {
  onOpenCommandPalette?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenCommandPalette }) => {
  const { toggleSidebar } = useUiStore();
  const { workspace } = useAuthStore();

  return (
    <header className="h-16 border-b bg-white border-slate-200 flex items-center justify-between px-4 sm:px-6 z-20 shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 -mr-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
          title="تغییر وضعیت منو"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Global Command Search Bar Trigger */}
        <button
          onClick={onOpenCommandPalette}
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 text-xs rounded-xl transition-all border border-slate-200/60 shadow-2xs group"
          title="جستجوی سریع بخش‌ها و دستورات"
        >
          <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
          <span>جستجوی سریع...</span>
          <kbd className="mr-2 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-400 bg-white border border-slate-200 shadow-2xs">
            Ctrl + K
          </kbd>
        </button>

        <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-lg">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
          <span>{workspace?.name || 'فروشگاه من'}</span>
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Live Public Storefront Link */}
        <a
          href="/store"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all border border-indigo-200/60 shadow-2xs"
          title="مشاهده ویترین آنلاین مشتریان"
        >
          <Store className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">مشاهده ویترین فروشگاه</span>
          <ExternalLink className="w-3 h-3 text-indigo-400" />
        </a>

        {/* System Online Status Pill */}
        <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full font-medium shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="hidden sm:inline">اتوماسیون فعال</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
