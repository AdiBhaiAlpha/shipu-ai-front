import { useState, useEffect } from 'react';
import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { LayoutDashboard, ShoppingCart, User as UserIcon, LogOut, Settings, Bell, Shield, Cpu, Database, Check, MailOpen, Clock } from 'lucide-react';
import { fetchApi } from '../lib/api';
import { motion, AnimatePresence } from 'motion/react';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export function Layout() {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const loadNotifications = async () => {
    try {
      const data = await fetchApi('/notifications');
      setNotifications(data);
    } catch (e) {
      console.error('Failed to load notifications:', e);
    }
  };

  useEffect(() => {
    if (user) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 8000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const markAllRead = async () => {
    try {
      await fetchApi('/notifications/mark-read', { method: 'POST' });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) {
      console.error('Failed to mark read:', e);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Cloud Accounts', path: '/cloud-accounts', icon: Cpu },
    { name: 'Buy Slots', path: '/purchase', icon: ShoppingCart },
    ...(user.role === 'admin' ? [{ name: 'Admin Panel', path: '/admin', icon: Shield }] : []),
  ];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-indigo-500/30">
      <nav className="fixed top-0 z-50 w-full border-b border-white/10 bg-neutral-950/50 backdrop-blur-xl">
        <div className="px-4 py-3 lg:px-6 lg:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <Link to="/dashboard" className="flex items-center gap-2">
                <img 
                  src="https://i.ibb.co/MDNh2XgZ/file-00000000d4e88207afd936bc3a00e18e-preview-rev-1.png" 
                  alt="ShiPu AI Logo" 
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 object-contain rounded-lg shadow-[0_0_15px_rgba(99,102,241,0.3)] bg-neutral-900 border border-white/10"
                />
                <span className="text-xl font-semibold tracking-tight">ShiPu AI</span>
              </Link>
              <div className="hidden md:flex items-center gap-6">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2 text-sm transition-colors ${
                      location.pathname === item.path ? 'text-white font-medium' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                ))}
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <Link to="/cloud-accounts" className="hidden lg:flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/20 text-green-400 rounded-full text-xs font-medium hover:bg-green-500/20 transition-colors">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                MongoDB Synced
              </Link>

              {/* Interactive Notification Popover */}
              <div className="relative">
                <button 
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="text-neutral-400 hover:text-white transition-colors relative p-1 rounded-full hover:bg-white/5"
                  title="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {showDropdown && (
                    <>
                      {/* Invisible backdrop to dismiss popover */}
                      <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setShowDropdown(false)}
                      />
                      
                      <motion.div
                        initial={{ opacity: 0, y: 12, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-3 w-80 sm:w-96 bg-neutral-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 text-left"
                      >
                        <div className="p-4 border-b border-white/5 bg-black/40 flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-white">Notifications</span>
                            {unreadCount > 0 && (
                              <span className="px-1.5 py-0.5 bg-indigo-500 text-white text-[10px] font-extrabold rounded-full">
                                {unreadCount} new
                              </span>
                            )}
                          </div>
                          {unreadCount > 0 && (
                            <button
                              onClick={markAllRead}
                              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 transition-colors"
                            >
                              <Check className="h-3 w-3" />
                              Mark all as read
                            </button>
                          )}
                        </div>

                        <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                          {notifications.length === 0 ? (
                            <div className="p-8 text-center text-neutral-500 flex flex-col items-center justify-center gap-2">
                              <MailOpen className="h-8 w-8 text-neutral-600" />
                              <p className="text-xs font-semibold">All caught up!</p>
                              <p className="text-[10px] text-neutral-600">No new alerts or status updates found.</p>
                            </div>
                          ) : (
                            notifications.map(n => (
                              <div 
                                key={n.id} 
                                className={`p-4 transition-colors hover:bg-white/5 ${!n.read ? 'bg-indigo-500/5' : ''}`}
                              >
                                <div className="flex justify-between items-start gap-2 mb-1">
                                  <h4 className={`text-xs font-bold leading-tight ${!n.read ? 'text-indigo-300' : 'text-neutral-200'}`}>
                                    {n.title}
                                  </h4>
                                  {!n.read && (
                                    <span className="h-1.5 w-1.5 bg-indigo-500 rounded-full shrink-0 mt-1" />
                                  )}
                                </div>
                                <p className="text-[11px] text-neutral-400 leading-normal mb-1.5">
                                  {n.message}
                                </p>
                                <div className="flex items-center gap-1 text-[9px] text-neutral-500 font-semibold uppercase">
                                  <Clock className="h-2.5 w-2.5" />
                                  <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  <span>•</span>
                                  <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
              <div className="h-8 w-px bg-white/10 mx-2"></div>
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-end hidden sm:flex">
                  <span className="text-sm font-medium leading-none">{user.name}</span>
                  <span className="text-xs text-neutral-500 mt-1 capitalize">{user.role}</span>
                </div>
                <button 
                  onClick={logout}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition-colors text-neutral-400 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-20 px-4 md:px-6 lg:px-8 max-w-7xl mx-auto pb-12">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  );
}
