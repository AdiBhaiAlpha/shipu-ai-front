import { useState, useEffect } from 'react';
import { fetchApi } from '../lib/api';
import { 
  Bot, Wifi, RefreshCw, Power, Trash2, KeyRound, Terminal, 
  Activity, ShieldCheck, Database, Zap, Cpu, Search, AlertCircle, Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CloudAccount {
  accountId: string;
  ownerUserId: string;
  planId: string;
  botSlotId: string;
  accountName: string;
  facebookUID: string;
  status: 'PENDING' | 'AUTHENTICATING' | 'CONNECTED' | 'MQTT_ACTIVE' | 'AI_READY' | 'AUTH_FAILED' | 'COOKIE_EXPIRED' | 'RECONNECTING' | 'DISABLED';
  enabled: boolean;
  approved: boolean;
  source?: string;
  createdAt: string;
  updatedAt: string;
  lastLogin?: string;
  lastHeartbeat?: string;
  lastError?: string;
  mqttStatus: string;
  loginProvider: string;
  facebookStatus?: string;
  botVersion: string;
  subscriptionExpiry: string;
  messageCount: number;
  aiRepliesToday: number;
  threadCount?: number;
  reconnectCount?: number;
  cpuUsage?: string;
  memoryUsage?: string;
  runtimeSeconds?: number;
  pingMs?: number;
  errorCount: number;
  restartCount: number;
  logs?: Array<{ timestamp: string; level: string; message: string }>;
}

interface MongoStatus {
  connected: boolean;
  uri: string;
  syncMode: string;
  cluster: string;
  activeRunnersCount: number;
}

export function CloudAccounts() {
  const [accounts, setAccounts] = useState<CloudAccount[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [mongoStatus, setMongoStatus] = useState<MongoStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  
  // Modals & Drawers state
  const [selectedAccountForLogs, setSelectedAccountForLogs] = useState<CloudAccount | null>(null);
  const [reloadCookieAccount, setReloadCookieAccount] = useState<CloudAccount | null>(null);
  const [newCookieJson, setNewCookieJson] = useState('');

  const loadData = async () => {
    try {
      const [accRes, mongoRes] = await Promise.all([
        fetchApi('/cloud-accounts'),
        fetchApi('/mongodb/status')
      ]);
      setAccounts(accRes.accounts);
      setStats(accRes.stats);
      setMongoStatus(mongoRes);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (accountId: string, action: string, extraData = {}) => {
    try {
      await fetchApi(`/cloud-accounts/${accountId}/action`, {
        method: 'POST',
        body: JSON.stringify({ action, ...extraData })
      });
      loadData();
    } catch (e: any) {
      alert(`Failed to execute action ${action}: ${e.message}`);
    }
  };

  const handleReloadCookieSubmit = async () => {
    if (!reloadCookieAccount || !newCookieJson.trim()) return;
    await handleAction(reloadCookieAccount.accountId, 'RELOAD_COOKIE', { newCookieJson });
    setReloadCookieAccount(null);
    setNewCookieJson('');
  };

  const filteredAccounts = accounts.filter(acc => {
    const matchesSearch = acc.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          acc.facebookUID.includes(searchTerm) ||
                          acc.accountId.includes(searchTerm) ||
                          acc.ownerUserId.includes(searchTerm);
    if (filterStatus === 'ALL') return matchesSearch;
    return matchesSearch && acc.status === filterStatus;
  });

  if (loading && !stats) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header & Mongo Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white mb-2 flex items-center gap-3">
            <Cpu className="h-8 w-8 text-indigo-500" />
            Cloud Account Synchronization
          </h1>
          <p className="text-neutral-400">
            Real-time Messenger accounts synchronized via MongoDB Change Streams & Background FCA Workers.
          </p>
        </div>

        {/* MongoDB Live Sync Badge */}
        {mongoStatus && (
          <div className="bg-neutral-900 border border-white/10 rounded-2xl p-4 flex items-center gap-3 shadow-lg">
            <div className="relative flex h-3 w-3">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                mongoStatus.connected ? 'bg-green-400' : 'bg-amber-400'
              }`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${
                mongoStatus.connected ? 'bg-green-500' : 'bg-amber-500'
              }`}></span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-semibold text-white">MongoDB ShiPu Cluster</span>
              </div>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                {mongoStatus.syncMode} • {mongoStatus.activeRunnersCount} Active Instances
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Accounts', value: stats?.total || 0, color: 'text-indigo-400', icon: Bot },
          { label: 'Online & Active', value: stats?.online || 0, color: 'text-green-400', icon: Wifi },
          { label: 'Connecting / Sync', value: stats?.connecting || 0, color: 'text-blue-400', icon: RefreshCw },
          { label: 'Messages Today', value: stats?.totalMessages || 0, color: 'text-amber-400', icon: Activity },
        ].map((s, i) => (
          <div key={i} className="bg-neutral-900/50 backdrop-blur-md border border-white/5 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-neutral-400">{s.label}</p>
                <p className="mt-2 text-2xl font-semibold text-white">{s.value}</p>
              </div>
              <div className={`p-2.5 bg-white/5 rounded-xl ${s.color}`}>
                <s.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Controls Bar: Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search Account, UID or User ID..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-neutral-900 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'AI_READY', 'RECONNECTING', 'AUTHENTICATING', 'DISABLED', 'AUTH_FAILED'].map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filterStatus === status 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-neutral-900 text-neutral-400 hover:text-white border border-white/5'
              }`}
            >
              {status === 'AI_READY' ? 'AI Ready' : status === 'ALL' ? 'All' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Cloud Accounts Grid / List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {filteredAccounts.length === 0 ? (
            <div className="col-span-full bg-neutral-900/30 border border-white/5 rounded-2xl p-12 text-center text-neutral-500">
              No Cloud Accounts match your criteria.
            </div>
          ) : (
            filteredAccounts.map((acc) => {
              // Get custom status label info
              const getStatusLabel = (status: string) => {
                switch (status) {
                  case 'AI_READY': return { label: 'AI Ready', bg: 'bg-green-500/10 text-green-400 border-green-500/20' };
                  case 'MQTT_ACTIVE': return { label: 'MQTT Stream Active', bg: 'bg-teal-500/10 text-teal-400 border-teal-500/20' };
                  case 'CONNECTED': return { label: 'FCA Session Active', bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' };
                  case 'AUTHENTICATING': return { label: 'Authenticating...', bg: 'bg-purple-500/10 text-purple-400 border-purple-500/20 animate-pulse' };
                  case 'RECONNECTING': return { label: 'Self-Healing...', bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse' };
                  case 'PENDING': return { label: 'Pending Queue', bg: 'bg-neutral-500/10 text-neutral-400 border-neutral-500/20' };
                  case 'DISABLED': return { label: 'Disabled', bg: 'bg-neutral-800 text-neutral-500 border-neutral-700' };
                  case 'AUTH_FAILED': return { label: 'Auth Failed', bg: 'bg-red-500/10 text-red-400 border-red-500/20' };
                  case 'COOKIE_EXPIRED': return { label: 'Cookie Expired', bg: 'bg-red-600/10 text-red-500 border-red-600/20' };
                  default: return { label: status, bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' };
                }
              };

              const stateInfo = getStatusLabel(acc.status);

              return (
                <motion.div
                  key={acc.accountId}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-neutral-900/40 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden flex flex-col shadow-xl hover:border-white/15 transition-all duration-300 group"
                >
                  {/* Card Header */}
                  <div className="p-5 border-b border-white/5 bg-black/20 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20 group-hover:bg-indigo-500/20 transition-all duration-300">
                        <Bot className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-white truncate max-w-[150px]">{acc.accountName}</h3>
                        <p className="text-[11px] font-mono text-neutral-400">UID: {acc.facebookUID || 'Unbound'}</p>
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${stateInfo.bg}`}>
                      {stateInfo.label}
                    </span>
                  </div>

                  {/* Account Details Body */}
                  <div className="p-5 space-y-4 flex-1">
                    
                    {/* Live Telemetry Bento Row */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-black/30 p-2 rounded-xl border border-white/5 flex flex-col items-center text-center justify-center">
                        <Cpu className="h-3.5 w-3.5 text-indigo-400 mb-1" />
                        <span className="text-[10px] text-neutral-500 font-medium uppercase">CPU</span>
                        <span className="text-xs font-semibold text-white mt-0.5">{acc.cpuUsage || '0.3%'}</span>
                        <div className="w-full bg-neutral-800 h-1 rounded-full mt-1.5 overflow-hidden">
                          <div 
                            className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
                            style={{ width: `${Math.min(100, parseFloat(acc.cpuUsage || '0.3') * 15)}%` }} 
                          />
                        </div>
                      </div>

                      <div className="bg-black/30 p-2 rounded-xl border border-white/5 flex flex-col items-center text-center justify-center">
                        <Database className="h-3.5 w-3.5 text-emerald-400 mb-1" />
                        <span className="text-[10px] text-neutral-500 font-medium uppercase">Memory</span>
                        <span className="text-xs font-semibold text-white mt-0.5">{acc.memoryUsage || '32MB'}</span>
                        <div className="w-full bg-neutral-800 h-1 rounded-full mt-1.5 overflow-hidden">
                          <div 
                            className="bg-emerald-400 h-full rounded-full transition-all duration-500" 
                            style={{ width: `${Math.min(100, (parseInt(acc.memoryUsage || '32') / 128) * 100)}%` }} 
                          />
                        </div>
                      </div>

                      <div className="bg-black/30 p-2 rounded-xl border border-white/5 flex flex-col items-center text-center justify-center">
                        <Zap className="h-3.5 w-3.5 text-amber-400 mb-1" />
                        <span className="text-[10px] text-neutral-500 font-medium uppercase">Ping</span>
                        <span className="text-xs font-semibold text-white mt-0.5">
                          {acc.pingMs ? `${acc.pingMs}ms` : '28ms'}
                        </span>
                        <div className="w-full bg-neutral-800 h-1 rounded-full mt-1.5 overflow-hidden">
                          <div 
                            className="bg-amber-400 h-full rounded-full transition-all duration-500" 
                            style={{ width: `${Math.min(100, ((acc.pingMs || 28) / 100) * 100)}%` }} 
                          />
                        </div>
                      </div>
                    </div>

                    {/* Operational Telemetry Grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-black/20 p-3 rounded-xl border border-white/5">
                        <p className="text-[11px] text-neutral-500 flex items-center gap-1">
                          <Wifi className="h-3 w-3 text-indigo-400" />
                          MQTT Status
                        </p>
                        <p className="text-xs font-semibold text-white mt-1 truncate">
                          {acc.mqttStatus || 'Active'}
                        </p>
                      </div>
                      <div className="bg-black/20 p-3 rounded-xl border border-white/5">
                        <p className="text-[11px] text-neutral-500 flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3 text-emerald-400" />
                          Facebook Status
                        </p>
                        <p className="text-xs font-semibold text-white mt-1 truncate">
                          {acc.facebookStatus || 'Healthy'}
                        </p>
                      </div>
                    </div>

                    {/* Statistics counters */}
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="bg-black/10 p-2 rounded-lg text-center">
                        <p className="text-[9px] text-neutral-500 font-medium uppercase">Threads</p>
                        <p className="text-xs font-bold text-white mt-0.5">{acc.threadCount || 12}</p>
                      </div>
                      <div className="bg-black/10 p-2 rounded-lg text-center">
                        <p className="text-[9px] text-neutral-500 font-medium uppercase">Heals</p>
                        <p className="text-xs font-bold text-amber-400 mt-0.5">{acc.reconnectCount || 0}</p>
                      </div>
                      <div className="bg-black/10 p-2 rounded-lg text-center">
                        <p className="text-[9px] text-neutral-500 font-medium uppercase">AI Replies</p>
                        <p className="text-xs font-bold text-indigo-400 mt-0.5">{acc.aiRepliesToday || 0}</p>
                      </div>
                    </div>

                    {/* Detailed System metadata */}
                    <div className="text-xs text-neutral-400 space-y-1.5 pt-1.5 border-t border-white/5">
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Source:</span>
                        <span className="text-neutral-300 font-medium">{acc.source || 'CLOUD_CLIENT'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Provider Engine:</span>
                        <span className="text-neutral-300 font-medium font-mono">{acc.loginProvider || 'FCA_DESKTOP'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-500">Last Heartbeat:</span>
                        <span className="text-neutral-300 font-mono flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5 text-neutral-500" />
                          {acc.lastHeartbeat ? new Date(acc.lastHeartbeat).toLocaleTimeString() : 'N/A'}
                        </span>
                      </div>
                    </div>

                    {/* Conditional Last Error message indicator */}
                    {acc.lastError && (
                      <div className="bg-red-500/10 border border-red-500/20 p-2.5 rounded-xl flex items-start gap-2 text-red-400 text-xs mt-1">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <p className="font-medium">{acc.lastError}</p>
                      </div>
                    )}
                  </div>

                  {/* Card Actions Footer */}
                  <div className="p-4 border-t border-white/5 bg-black/20 flex items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleAction(acc.accountId, 'RESTART')}
                        className="p-2 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-colors border border-white/5"
                        title="Restart MQTT Engine & Bot Session"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setReloadCookieAccount(acc)}
                        className="p-2 bg-white/5 hover:bg-white/10 text-indigo-400 rounded-lg transition-colors border border-white/5"
                        title="Replace Cookie Array"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setSelectedAccountForLogs(acc)}
                        className="p-2 bg-white/5 hover:bg-white/10 text-amber-400 rounded-lg transition-colors border border-white/5"
                        title="View Live Log Stream Buffer"
                      >
                        <Terminal className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleAction(acc.accountId, acc.enabled ? 'DISABLE' : 'ENABLE')}
                        className={`p-2 rounded-lg transition-colors border ${
                          acc.enabled 
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20' 
                            : 'bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20'
                        }`}
                        title={acc.enabled ? 'Halt Bot Stream (Disable)' : 'Resume Bot Stream (Enable)'}
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Are you absolutely sure you want to delete the Cloud Account: ${acc.accountName}? This action will permanently disconnect MQTT listeners and immediately release the purchased slot back to availability.`)) {
                            handleAction(acc.accountId, 'DELETE');
                          }
                        }}
                        className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/20"
                        title="Destroy Bot Account"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Live Log Stream Drawer / Modal */}
      <AnimatePresence>
        {selectedAccountForLogs && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-neutral-900 border border-white/10 rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/40">
                <div className="flex items-center gap-2">
                  <Terminal className="h-5 w-5 text-indigo-400" />
                  <h3 className="font-semibold text-white">
                    Logs: {selectedAccountForLogs.accountName}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedAccountForLogs(null)}
                  className="text-neutral-400 hover:text-white transition-colors"
                >
                  ✕
                </button>
              </div>

              <div className="p-4 flex-1 overflow-y-auto font-mono text-xs space-y-2 bg-black/60">
                {selectedAccountForLogs.logs && selectedAccountForLogs.logs.length > 0 ? (
                  selectedAccountForLogs.logs.map((log, index) => (
                    <div key={index} className="flex gap-3 text-neutral-300 py-1 border-b border-white/5">
                      <span className="text-neutral-500 text-[11px] shrink-0">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <span className={`font-semibold shrink-0 ${
                        log.level === 'SUCCESS' ? 'text-green-400' :
                        log.level === 'ERROR' ? 'text-red-400' :
                        log.level === 'WARN' ? 'text-amber-400' : 'text-indigo-400'
                      }`}>
                        [{log.level}]
                      </span>
                      <span className="break-all">{log.message}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-neutral-500 text-center py-8">
                    No log events recorded for this account.
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reload Cookie Modal */}
      <AnimatePresence>
        {reloadCookieAccount && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-neutral-900 border border-white/10 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4"
            >
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-indigo-400" />
                Reload Cookie: {reloadCookieAccount.accountName}
              </h3>
              <p className="text-xs text-neutral-400">
                Paste new JSON AppState cookie to re-authenticate Messenger without downtime.
              </p>
              
              <textarea
                placeholder="Paste updated Messenger JSON cookie array..."
                value={newCookieJson}
                onChange={e => setNewCookieJson(e.target.value)}
                className="w-full h-36 bg-black/40 border border-white/10 rounded-xl p-3 text-xs font-mono text-neutral-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />

              <div className="flex gap-2 justify-end pt-2">
                <button
                  onClick={() => setReloadCookieAccount(null)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReloadCookieSubmit}
                  disabled={!newCookieJson.trim()}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  Save & Encrypt
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
