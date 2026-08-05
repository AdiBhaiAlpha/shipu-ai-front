import { useEffect, useState } from 'react';
import { fetchApi } from '../lib/api';
import { 
  Users, Server, DollarSign, Activity, Check, X, Shield, Search, Filter, 
  Eye, FileText, Calendar, Smartphone, MessageSquare, ClipboardCheck, Clock,
  ArrowRight, Landmark, Info, Sparkles, HelpCircle, User as UserIcon, Undo
} from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { motion, AnimatePresence } from 'motion/react';

interface Payment {
  id: string;
  userId: string;
  user: string; // resolved to email
  slotCount: number;
  amount: number;
  status: string;
  paymentMethod?: string;
  senderNumber?: string;
  transactionId?: string;
  screenshotPath?: string;
  note?: string;
  rejectionReason?: string;
  adminNotes?: string;
  approvedAt?: string;
  approvedBy?: string;
  createdAt: string;
}

export function Admin() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'PROCESSING'>('ALL');
  
  // Selected Payment details / Action Form
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [adminNotesInput, setAdminNotesInput] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const loadData = async () => {
    try {
      const [statsRes, paymentsRes] = await Promise.all([
        fetchApi('/admin/stats'),
        fetchApi('/admin/payments')
      ]);
      setStats(statsRes);
      setPayments(paymentsRes);
    } catch (e) {
      console.error('Failed to load admin dashboard data:', e);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadData().finally(() => setLoading(false));
    const interval = setInterval(loadData, 6000);
    return () => clearInterval(interval);
  }, []);

  // Sync details panel inputs with selected payment
  useEffect(() => {
    if (selectedPayment) {
      setAdminNotesInput(selectedPayment.adminNotes || '');
      setRejectionReasonInput(selectedPayment.rejectionReason || '');
      setActionError('');
    }
  }, [selectedPayment]);

  const handleApprove = async (id: string) => {
    setActionLoading(true);
    setActionError('');
    try {
      const updated = await fetchApi(`/admin/payments/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ adminNotes: adminNotesInput.trim() })
      });
      // Refresh local UI state
      setSelectedPayment(updated);
      await loadData();
    } catch (e: any) {
      setActionError(e.message || 'Approval execution failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (id: string) => {
    if (!rejectionReasonInput.trim()) {
      setActionError('Please specify a rejection reason for the client before declining.');
      return;
    }
    
    setActionLoading(true);
    setActionError('');
    try {
      const updated = await fetchApi(`/admin/payments/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({
          reason: rejectionReasonInput.trim(),
          adminNotes: adminNotesInput.trim()
        })
      });
      setSelectedPayment(updated);
      await loadData();
    } catch (e: any) {
      setActionError(e.message || 'Rejection execution failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUndo = async (id: string) => {
    setActionLoading(true);
    setActionError('');
    try {
      const updated = await fetchApi(`/admin/payments/${id}/undo`, {
        method: 'POST'
      });
      setSelectedPayment(updated);
      await loadData();
    } catch (e: any) {
      setActionError(e.message || 'Undo action failed.');
    } finally {
      setActionLoading(false);
    }
  };

  // Search filter implementation
  const filteredPayments = payments.filter((payment) => {
    const matchesSearch = 
      payment.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (payment.transactionId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (payment.user || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (payment.senderNumber || '').includes(searchQuery);

    const matchesStatus = 
      statusFilter === 'ALL' ||
      (statusFilter === 'PENDING' && ['PENDING', 'PENDING_VERIFICATION'].includes(payment.status)) ||
      payment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'REJECTED':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'PENDING_VERIFICATION':
      case 'PENDING':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'PROCESSING':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      default:
        return 'bg-neutral-500/10 text-neutral-400 border-neutral-500/20';
    }
  };

  const getStatusLabel = (status: string) => {
    if (status === 'PENDING_VERIFICATION' || status === 'PENDING') return 'Pending Verification';
    return status;
  };

  return (
    <div className="space-y-8">
      
      {/* HEADER CONSOLE */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2 flex items-center gap-3">
            <Shield className="h-8 w-8 text-indigo-500" />
            Admin Remittance Console
          </h1>
          <p className="text-sm text-neutral-400">Validate manual bKash and Nagad payments, audit accounts, and allocate system slots.</p>
        </div>
      </div>

      {/* METRICS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Registered Clients', value: stats?.totalUsers || 0, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/5' },
          { label: 'Active Bot Daemons', value: stats?.activeBots || 0, icon: Activity, color: 'text-green-400', bg: 'bg-green-500/5' },
          { label: 'Cumulative Revenue', value: `${(stats?.revenue || 0).toLocaleString()} BDT`, icon: DollarSign, color: 'text-emerald-400', bg: 'bg-emerald-500/5' },
          { label: 'Pending Validations', value: stats?.pendingPayments || 0, icon: Server, color: 'text-amber-400', bg: 'bg-amber-500/5' },
        ].map((stat, i) => (
          <div key={i} className="bg-neutral-900 border border-white/5 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-500">{stat.label}</p>
                <p className="mt-2 text-2xl font-black text-white">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${stat.bg} border border-white/5 ${stat.color}`}>
                <stat.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* WORKFLOW SPLIT GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* LEFT COLUMN: PROCESSING QUEUE (2/3 size) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-neutral-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
            
            {/* Header + Search Utilities */}
            <div className="p-6 border-b border-white/5 bg-black/40 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-base font-bold text-white">Manual Payment Ingestion Queue</h2>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setStatusFilter('ALL')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${statusFilter === 'ALL' ? 'bg-indigo-600 text-white' : 'bg-white/5 text-neutral-400 hover:text-white'}`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setStatusFilter('PENDING')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${statusFilter === 'PENDING' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-white/5 text-neutral-400 hover:text-white'}`}
                  >
                    Pending
                  </button>
                  <button
                    onClick={() => setStatusFilter('APPROVED')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${statusFilter === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-white/5 text-neutral-400 hover:text-white'}`}
                  >
                    Approved
                  </button>
                  <button
                    onClick={() => setStatusFilter('REJECTED')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${statusFilter === 'REJECTED' ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-white/5 text-neutral-400 hover:text-white'}`}
                  >
                    Rejected
                  </button>
                </div>
              </div>

              {/* Search input */}
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-4.5 w-4.5 text-neutral-500" />
                <input
                  type="text"
                  placeholder="Search by Client Email, Order ID, TrxID or Sender number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* QUEUE TABLE */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-neutral-400">
                <thead className="text-xs uppercase bg-black/25 text-neutral-500 border-b border-white/5">
                  <tr>
                    <th className="px-6 py-4 font-bold">Client User</th>
                    <th className="px-6 py-4 font-bold text-center">Slots</th>
                    <th className="px-6 py-4 font-bold">Remittance</th>
                    <th className="px-6 py-4 font-bold">Status</th>
                    <th className="px-6 py-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-neutral-500 font-semibold text-xs">
                        No financial remittances found matching the selected filter query.
                      </td>
                    </tr>
                  ) : filteredPayments.map((payment) => (
                    <tr 
                      key={payment.id} 
                      className={`hover:bg-white/5 transition-colors cursor-pointer ${
                        selectedPayment?.id === payment.id ? 'bg-indigo-500/5' : ''
                      }`}
                      onClick={() => setSelectedPayment(payment)}
                    >
                      <td className="px-6 py-4">
                        <span className="block font-bold text-white text-xs">{payment.user}</span>
                        <span className="block text-[10px] text-neutral-500 mt-1 font-mono">{payment.id}</span>
                      </td>
                      <td className="px-6 py-4 text-center font-bold text-neutral-200 text-xs">{payment.slotCount}</td>
                      <td className="px-6 py-4">
                        <span className="block text-white font-extrabold text-xs">{payment.amount.toLocaleString()} BDT</span>
                        <span className="block text-[10px] text-neutral-500 uppercase font-semibold mt-1">{payment.paymentMethod || 'BKASH'}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${getStatusColor(payment.status)}`}>
                          {getStatusLabel(payment.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedPayment(payment)}
                          className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white rounded-lg text-[10px] font-bold transition-all flex items-center gap-1.5 ml-auto border border-white/5"
                        >
                          <Eye className="h-3 w-3" />
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: DETAILED INGESTION AUDITOR PANEL (1/3 size) */}
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {selectedPayment ? (
              <motion.div
                key={selectedPayment.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="bg-neutral-900 border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6 text-left"
              >
                {/* Panel Header */}
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">Remittance Auditor</h3>
                    <p className="text-[10px] text-neutral-500 mt-0.5">Order ID: {selectedPayment.id}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedPayment(null)}
                    className="text-neutral-500 hover:text-white text-xs font-bold"
                  >
                    Close
                  </button>
                </div>

                {/* TIMELINE STEPS */}
                <div className="space-y-3">
                  <span className="text-[9px] uppercase font-black tracking-widest text-neutral-500 block">Workflow Progress Timeline</span>
                  
                  <div className="space-y-3 border-l border-white/10 pl-3 ml-1.5">
                    {/* Step 1: Created */}
                    <div className="relative">
                      <div className="absolute -left-5 top-1 h-3 w-3 rounded-full bg-indigo-500/30 border border-indigo-400" />
                      <span className="block text-[11px] font-bold text-white">1. Submission Recorded</span>
                      <span className="block text-[9px] text-neutral-500 mt-0.5">{new Date(selectedPayment.createdAt).toLocaleString()}</span>
                    </div>

                    {/* Step 2: Verification Status */}
                    <div className="relative">
                      <div className={`absolute -left-5 top-1 h-3 w-3 rounded-full ${
                        selectedPayment.status === 'APPROVED' ? 'bg-emerald-500' : 
                        selectedPayment.status === 'REJECTED' ? 'bg-red-500' : 'bg-amber-400'
                      }`} />
                      <span className="block text-[11px] font-bold text-white">2. Audit Assessment</span>
                      <span className="block text-[9px] text-neutral-400 mt-0.5 font-semibold capitalize">
                        Status: {getStatusLabel(selectedPayment.status)}
                      </span>
                      {selectedPayment.approvedAt && (
                        <span className="block text-[9px] text-neutral-500 mt-0.5">
                          Approved at: {new Date(selectedPayment.approvedAt).toLocaleString()} by {selectedPayment.approvedBy}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* TRANSACTION METRICS CARD */}
                <div className="bg-black/40 border border-white/5 rounded-2xl p-4 space-y-3">
                  <span className="text-[9px] uppercase font-black tracking-widest text-neutral-500 block">Ingested Metadata</span>
                  
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[9px] text-neutral-500 block font-bold">Network Operator</span>
                      <p className="text-white font-extrabold capitalize mt-0.5">{selectedPayment.paymentMethod || 'BKASH'}</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-neutral-500 block font-bold">Remittance Sum</span>
                      <p className="text-indigo-400 font-extrabold mt-0.5">{selectedPayment.amount.toLocaleString()} BDT</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-neutral-500 block font-bold">Sender Number</span>
                      <p className="text-white font-mono font-bold mt-0.5">{selectedPayment.senderNumber || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-[9px] text-neutral-500 block font-bold">Transaction ID (TrxID)</span>
                      <p className="text-white font-mono font-bold uppercase tracking-wider mt-0.5">{selectedPayment.transactionId || 'N/A'}</p>
                    </div>
                  </div>

                  {selectedPayment.note && (
                    <div className="pt-2.5 border-t border-white/5">
                      <span className="text-[9px] text-neutral-500 block font-bold">Client Customer Note</span>
                      <p className="text-[11px] text-neutral-300 italic mt-1 leading-normal">"{selectedPayment.note}"</p>
                    </div>
                  )}

                  {/* Screenshot mockup selector/viewer */}
                  {selectedPayment.screenshotPath && (
                    <div className="pt-2.5 border-t border-white/5 space-y-1.5">
                      <span className="text-[9px] text-neutral-500 block font-bold">Receipt Attachment</span>
                      <div className="p-3 bg-black/60 border border-white/5 rounded-xl flex items-center justify-between text-[11px]">
                        <span className="text-neutral-400 font-mono overflow-hidden text-ellipsis whitespace-nowrap block max-w-xs">{selectedPayment.screenshotPath}</span>
                        <a 
                          href="#"
                          onClick={(e) => { e.preventDefault(); alert(`Simulated receipt image check for path: ${selectedPayment.screenshotPath}`); }}
                          className="text-xs font-bold text-indigo-400 hover:text-indigo-300 shrink-0 ml-2"
                        >
                          View Receipt
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {/* AUDITOR DECISION MAKER */}
                <div className="space-y-4">
                  <span className="text-[9px] uppercase font-black tracking-widest text-neutral-500 block">Verification Decisions</span>
                  
                  {actionError && (
                    <div className="p-3 bg-red-500/15 border border-red-500/20 rounded-xl text-red-400 text-xs font-bold leading-normal">
                      {actionError}
                    </div>
                  )}

                  {/* Admin Notes Box */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-neutral-300 font-bold uppercase">Internal Admin Notes</label>
                    <textarea
                      placeholder="Enter internal annotations, audit flags, or verification details..."
                      value={adminNotesInput}
                      onChange={(e) => setAdminNotesInput(e.target.value)}
                      disabled={selectedPayment.status === 'APPROVED' || actionLoading}
                      className="w-full h-16 bg-black/40 border border-white/10 rounded-xl p-2.5 text-xs text-neutral-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none disabled:opacity-60"
                    />
                  </div>

                  {['PENDING', 'PENDING_VERIFICATION'].includes(selectedPayment.status) ? (
                    <div className="space-y-3">
                      {/* Rejection Reason */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] text-neutral-300 font-bold uppercase block">
                          Decline Reason <span className="text-neutral-500">(Required for rejection)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Transaction TrxID not matched in bKash statement"
                          value={rejectionReasonInput}
                          onChange={(e) => setRejectionReasonInput(e.target.value)}
                          disabled={actionLoading}
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>

                      {/* Action CTA Buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleReject(selectedPayment.id)}
                          disabled={actionLoading}
                          className="bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-300 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                        >
                          <X className="h-4 w-4" />
                          Decline Request
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => handleApprove(selectedPayment.id)}
                          disabled={actionLoading}
                          className="bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-green-600/10 disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" />
                          Approve & Grant
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-1.5">
                        <span className="block text-[10px] text-neutral-500 uppercase font-black">Audit Outcome Summary</span>
                        <p className="text-xs text-neutral-300 leading-normal">
                          This manual remittance file has been fully processed.
                        </p>
                        {selectedPayment.status === 'REJECTED' && (
                          <div className="pt-1.5 text-xs text-red-400">
                            <span className="font-bold">Rejection Reason:</span> "{selectedPayment.rejectionReason}"
                          </div>
                        )}
                        {selectedPayment.status === 'APPROVED' && (
                          <div className="pt-1.5 text-xs text-emerald-400">
                            <span className="font-bold">Approved By:</span> {selectedPayment.approvedBy}
                          </div>
                        )}
                      </div>

                      {/* Undo action button */}
                      <button
                        type="button"
                        onClick={() => handleUndo(selectedPayment.id)}
                        disabled={actionLoading}
                        className="w-full bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                      >
                        <Undo className="h-4 w-4" />
                        Undo Action
                      </button>
                    </div>
                  )}

                </div>
              </motion.div>
            ) : (
              <div className="bg-neutral-900 border border-white/10 rounded-3xl p-8 text-center text-neutral-500 flex flex-col items-center justify-center gap-2 h-64">
                <HelpCircle className="h-8 w-8 text-neutral-600" />
                <p className="text-xs font-bold text-neutral-400">Auditor Standby</p>
                <p className="text-[10px] text-neutral-600">Select any transaction row from the queue to start verification assessment.</p>
              </div>
            )}
          </AnimatePresence>
        </div>

      </div>

    </div>
  );
}
