import React, { useState, useEffect } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { CommandPalette } from '../common/CommandPalette';
import { useAuthStore } from '../../store/auth';

export const AppLayout: React.FC = () => {
  const { accessToken, user, checkAuth } = useAuthStore();
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const location = useLocation();
  const isFullHeightPage = location.pathname.startsWith('/inbox');

  useEffect(() => {
    if (accessToken && !user) {
      checkAuth();
    }
  }, [accessToken, user, checkAuth]);

  // Global Ctrl + K / Cmd + K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 overflow-hidden" dir="rtl">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 h-screen overflow-hidden">
        <Header onOpenCommandPalette={() => setIsCommandOpen(true)} />
        <main className={`flex-1 min-w-0 ${isFullHeightPage ? 'overflow-hidden p-0' : 'overflow-auto p-4 md:p-8'}`}>
          <Outlet />
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />
    </div>
  );
};
