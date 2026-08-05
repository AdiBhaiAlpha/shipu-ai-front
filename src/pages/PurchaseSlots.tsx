import React, { useState, useEffect } from 'react';
import { fetchApi } from '../lib/api';
import { 
  ShoppingCart, Server, ShieldCheck, CheckCircle2, Loader2, ArrowRight, 
  Copy, Check, ArrowLeft, Info, FileText, Calendar, Wallet, AlertCircle, 
  Sparkles, ChevronRight, QrCode, ClipboardCheck, Smartphone, Send, Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Payment {
  id: string;
  slotCount: number;
  amount: number;
  status: string;
  paymentMethod: string;
  senderNumber: string;
  transactionId: string;
  screenshotPath?: string;
  note?: string;
  rejectionReason?: string;
  adminNotes?: string;
  createdAt: string;
}

export function PurchaseSlots() {
  // Views: 'CONFIGURE' | 'CHECKOUT' | 'SUCCESS'
  const [viewState, setViewState] = useState<'CONFIGURE' | 'CHECKOUT' | 'SUCCESS'>('CONFIGURE');
  
  const [slotCount, setSlotCount] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [payments, setPayments] = useState<Payment[]>([]);
  
  // Checkout States
  const [orderId, setOrderId] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<'BKASH' | 'NAGAD' | null>(null);
  const [copied, setCopied] = useState(false);
  
  // Form fields
  const [transactionId, setTransactionId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [note, setNote] = useState('');
  const [screenshotPath, setScreenshotPath] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotName, setScreenshotName] = useState('');
  const [formError, setFormError] = useState('');
  
  // Success states
  const [submittedPayment, setSubmittedPayment] = useState<Payment | null>(null);

  const PRICE_PER_SLOT = 500;
  const total = slotCount * PRICE_PER_SLOT;

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await fetchApi('/payment/history');
      setPayments(data);
    } catch (e) {
      console.error('Failed to load payment history:', e);
    }
  };

  const startCheckout = () => {
    // Auto-generate high-quality transaction/order ID
    const generatedId = `PAY-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    setOrderId(generatedId);
    setSelectedMethod('BKASH'); // default select bKash
    setTransactionId('');
    setSenderNumber('');
    setNote('');
    setScreenshotPath('');
    setScreenshotFile(null);
    setScreenshotName('');
    setFormError('');
    setViewState('CHECKOUT');
  };

  const handleCopy = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setScreenshotFile(file);
      setScreenshotName(file.name);
      // Simulate path/URL representation for DB storage
      setScreenshotPath(`/uploads/screenshots/${Date.now()}_${file.name}`);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!selectedMethod) {
      setFormError('Please select a payment method.');
      return;
    }
    if (!senderNumber.trim() || senderNumber.trim().length < 11) {
      setFormError('Please enter a valid 11-digit sender mobile number.');
      return;
    }
    if (!transactionId.trim() || transactionId.trim().length < 6) {
      setFormError('Please enter a valid Transaction ID (TrxID) from your payment receipt.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetchApi('/payment/purchase', {
        method: 'POST',
        body: JSON.stringify({
          slotCount,
          paymentMethod: selectedMethod,
          senderNumber: senderNumber.trim(),
          transactionId: transactionId.trim().toUpperCase(),
          screenshotPath: screenshotPath || '',
          note: note.trim(),
          amount: total
        })
      });

      setSubmittedPayment(res);
      setViewState('SUCCESS');
      loadHistory();
    } catch (err: any) {
      setFormError(err.message || 'Failed to submit payment. Duplicate TrxID or system issue.');
    } finally {
      setSubmitting(false);
    }
  };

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
    if (status === 'PENDING_VERIFICATION') return 'Awaiting Verification';
    return status;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2 flex items-center gap-2">
            <ShoppingCart className="h-8 w-8 text-indigo-400" />
            SaaS Billing & Bot Slots
          </h1>
          <p className="text-sm text-neutral-400">Scale up your customer support capability by acquiring active bot runtime slots.</p>
        </div>
        {viewState !== 'CONFIGURE' && (
          <button
            onClick={() => setViewState('CONFIGURE')}
            className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-neutral-300 hover:text-white hover:bg-white/10 transition-all duration-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Configuration
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        
        {/* VIEW 1: CONFIGURE & QUANTITY SELECTION */}
        {viewState === 'CONFIGURE' && (
          <motion.div
            key="configure"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Left Configurator (2 columns on lg) */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-neutral-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
                <div className="p-8 border-b border-white/5 bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">Step 1 of 2</span>
                  <h3 className="text-xl font-bold text-white mt-1 flex items-center gap-2">
                    <Server className="h-5 w-5 text-indigo-400" />
                    Configure Active Runtime Slots
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1">Select how many concurrent Facebook Messenger bot slots you need to run.</p>
                </div>
                
                <div className="p-8 space-y-8">
                  <div className="space-y-4">
                    <label className="block text-sm font-semibold text-neutral-300">Choose Slots Quantity</label>
                    <div className="flex items-center gap-4 bg-black/40 p-3 rounded-2xl border border-white/5 max-w-md">
                      <button 
                        onClick={() => setSlotCount(Math.max(1, slotCount - 1))}
                        className="w-12 h-12 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-xl font-bold text-white transition-all active:scale-95"
                      >-</button>
                      <div className="flex-1 text-center">
                        <span className="text-3xl font-extrabold text-white">{slotCount}</span>
                        <span className="text-[10px] block text-neutral-500 font-bold uppercase tracking-wider mt-0.5">Bot Slots</span>
                      </div>
                      <button 
                        onClick={() => setSlotCount(slotCount + 1)}
                        className="w-12 h-12 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-xl font-bold text-white transition-all active:scale-95"
                      >+</button>
                    </div>
                  </div>

                  {/* Standard Enterprise Features */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/5">
                    {[
                      { title: 'Concurrent Automations', desc: 'Run multiple Messenger accounts at once.' },
                      { title: '24/7 Intelligent Support', desc: 'No downtime. Fully powered by state-of-the-art models.' },
                      { title: 'Dynamic Sandboxing', desc: 'Secure, client-isolated MongoDB connection profiles.' },
                      { title: 'AES-256 Session Privacy', desc: 'Your cookies are fully encrypted before writes.' }
                    ].map((feat, idx) => (
                      <div key={idx} className="flex gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
                        <CheckCircle2 className="h-5 w-5 text-indigo-400 shrink-0" />
                        <div>
                          <h4 className="text-xs font-bold text-white">{feat.title}</h4>
                          <p className="text-[10px] text-neutral-400 mt-0.5">{feat.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Invoice & Proceed */}
            <div className="bg-neutral-900 border border-white/10 rounded-3xl p-8 flex flex-col justify-between shadow-2xl h-fit">
              <div>
                <h3 className="text-lg font-bold text-white mb-6 border-b border-white/5 pb-3">Subscription Order Summary</h3>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-neutral-400">Unit rate per slot</span>
                    <span className="text-neutral-200 font-semibold">{PRICE_PER_SLOT} BDT</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-neutral-400">Quantity requested</span>
                    <span className="text-indigo-400 font-bold">x {slotCount}</span>
                  </div>
                  <div className="flex justify-between items-center py-4 border-t border-b border-white/5">
                    <span className="text-sm text-neutral-300 font-semibold">Total Invoice Amount</span>
                    <span className="text-2xl font-black text-white">{total.toLocaleString()} BDT</span>
                  </div>
                </div>

                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-4 my-6 flex gap-3">
                  <ShieldCheck className="h-5 w-5 text-indigo-400 shrink-0" />
                  <p className="text-[11px] text-indigo-300 leading-normal">
                    Payments are handled manually. Submit your payment receipt to instantly prompt administrator review.
                  </p>
                </div>
              </div>

              <button
                onClick={startCheckout}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/15 group"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </motion.div>
        )}

        {/* VIEW 2: HIGH-END MANUAL CHECKOUT WITH SELECTABLE CARDS & FORM */}
        {viewState === 'CHECKOUT' && (
          <motion.div
            key="checkout"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-8"
          >
            {/* Product Summary Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-neutral-900 border border-white/10 p-5 rounded-2xl">
              <div>
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-neutral-500">Order Reference</span>
                <p className="text-xs font-mono font-bold text-indigo-400 mt-1">{orderId}</p>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-neutral-500">Requested Items</span>
                <p className="text-xs font-bold text-neutral-200 mt-1">{slotCount} Bot Slot(s)</p>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-neutral-500">Total BDT</span>
                <p className="text-xs font-bold text-white mt-1">{total.toLocaleString()} BDT</p>
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider font-extrabold text-neutral-500">Verification</span>
                <p className="text-xs font-bold text-amber-400 mt-1 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Manual Verification
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
              
              {/* Left Column: Select Provider & Copy Details (2/5 size) */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-neutral-900 border border-white/10 p-6 rounded-3xl space-y-6 shadow-xl">
                  <div>
                    <h3 className="text-base font-bold text-white mb-1">Select Payment Network</h3>
                    <p className="text-[11px] text-neutral-400">Choose your preferred local mobile banking system.</p>
                  </div>

                  {/* SELECTABLE CARDS */}
                  <div className="grid grid-cols-1 gap-3">
                    {/* bKash Card */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMethod('BKASH');
                        setFormError('');
                      }}
                      className={`relative p-4 rounded-2xl border text-left transition-all overflow-hidden ${
                        selectedMethod === 'BKASH'
                          ? 'border-pink-500 bg-pink-500/10'
                          : 'border-white/5 bg-black/20 hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl bg-pink-600 flex items-center justify-center text-white font-extrabold tracking-tight text-xs shadow-md">
                            bKash
                          </div>
                          <div>
                            <span className="block text-xs font-black text-white">bKash Personal</span>
                            <span className="block text-[10px] text-neutral-400 font-mono mt-0.5">01945971168</span>
                          </div>
                        </div>
                        {selectedMethod === 'BKASH' && (
                          <div className="h-5 w-5 bg-pink-500 rounded-full flex items-center justify-center">
                            <Check className="h-3.5 w-3.5 text-white" />
                          </div>
                        )}
                      </div>
                      
                      {/* Interactive Visual QR Code Placeholder */}
                      <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-3 justify-between">
                        <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest flex items-center gap-1">
                          <QrCode className="h-3 w-3 text-pink-400" />
                          Future-Ready QR
                        </span>
                        <span className="text-[9px] bg-pink-500/20 text-pink-400 px-2 py-0.5 rounded font-black">ACTIVE</span>
                      </div>
                    </button>

                    {/* Nagad Card */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMethod('NAGAD');
                        setFormError('');
                      }}
                      className={`relative p-4 rounded-2xl border text-left transition-all overflow-hidden ${
                        selectedMethod === 'NAGAD'
                          ? 'border-orange-500 bg-orange-500/10'
                          : 'border-white/5 bg-black/20 hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl bg-orange-600 flex items-center justify-center text-white font-extrabold tracking-tight text-xs shadow-md">
                            Nagad
                          </div>
                          <div>
                            <span className="block text-xs font-black text-white">Nagad Personal</span>
                            <span className="block text-[10px] text-neutral-400 font-mono mt-0.5">01945971168</span>
                          </div>
                        </div>
                        {selectedMethod === 'NAGAD' && (
                          <div className="h-5 w-5 bg-orange-500 rounded-full flex items-center justify-center">
                            <Check className="h-3.5 w-3.5 text-white" />
                          </div>
                        )}
                      </div>

                      {/* QR Placeholder */}
                      <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-3 justify-between">
                        <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest flex items-center gap-1">
                          <QrCode className="h-3 w-3 text-orange-400" />
                          Future-Ready QR
                        </span>
                        <span className="text-[9px] bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded font-black">ACTIVE</span>
                      </div>
                    </button>
                  </div>

                  {/* Copy Utility Panel */}
                  {selectedMethod && (
                    <div className="p-4 bg-black/40 border border-white/5 rounded-2xl space-y-3">
                      <span className="text-[10px] uppercase font-extrabold tracking-wider text-indigo-400 block">Copy Transfer Number</span>
                      <div className="flex items-center justify-between bg-black/60 p-3 rounded-xl border border-white/5">
                        <span className="text-sm font-mono font-bold text-white tracking-widest">01945971168</span>
                        <button
                          onClick={() => handleCopy('01945971168')}
                          className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-[11px] font-bold text-white rounded-lg transition-colors"
                        >
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-[10px] text-neutral-500 leading-normal flex items-start gap-1">
                        <Info className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                        Please note: This is a personal cash out/send money account. It is fully validated and administered manually.
                      </p>
                    </div>
                  )}
                </div>

                {/* Step Instructions Panel */}
                <div className="bg-neutral-900 border border-white/10 p-6 rounded-3xl space-y-4 shadow-xl">
                  <h4 className="text-sm font-bold text-white">Manual Transfer Procedure</h4>
                  <div className="space-y-3">
                    {[
                      { step: '1', text: 'Copy the phone number provided above.' },
                      { step: '2', text: `Open your official ${selectedMethod === 'NAGAD' ? 'Nagad' : 'bKash'} application.` },
                      { step: '3', text: `Perform 'Send Money' of exactly ${total.toLocaleString()} BDT.` },
                      { step: '4', text: 'Obtain the 8-10 digit Transaction ID (TrxID) from the success receipt.' },
                      { step: '5', text: 'Fill out the payment submission form on the right.' }
                    ].map((inst) => (
                      <div key={inst.step} className="flex gap-3 text-xs leading-normal">
                        <span className="h-5 w-5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 font-bold flex items-center justify-center shrink-0 mt-0.5 text-[10px]">
                          {inst.step}
                        </span>
                        <p className="text-neutral-400 font-medium">{inst.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Submission Form (3/5 size) */}
              <form onSubmit={handleManualSubmit} className="lg:col-span-3 bg-neutral-900 border border-white/10 p-6 sm:p-8 rounded-3xl space-y-6 shadow-xl h-fit">
                <div>
                  <h3 className="text-base font-bold text-white mb-1">Verify Manual Remittance</h3>
                  <p className="text-[11px] text-neutral-400">Complete the transaction fields below to notify our verification queue.</p>
                </div>

                {formError && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs flex gap-2 items-start font-medium">
                    <AlertCircle className="h-4.5 w-4.5 shrink-0 text-red-400 mt-0.5" />
                    <p>{formError}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Selected Method Display */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider block">Network Method</label>
                    <input
                      type="text"
                      value={selectedMethod || ''}
                      disabled
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-neutral-300 font-bold capitalize focus:outline-none"
                    />
                  </div>

                  {/* Auto Filled Amount */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider block">Remittance Amount (BDT)</label>
                    <input
                      type="text"
                      value={`${total.toLocaleString()} BDT`}
                      disabled
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-indigo-400 font-extrabold focus:outline-none"
                    />
                  </div>
                </div>

                {/* Sender Mobile Number */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider block">
                    Sender Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Smartphone className="absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 01712345678"
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-xs text-white placeholder-neutral-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Transaction ID */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider block">
                    Transaction ID (TrxID) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. 8K49A8DFJK"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-xs text-white uppercase placeholder-neutral-600 font-mono tracking-wider focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                {/* Optional note */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider block">Optional Memo / Note</label>
                  <input
                    type="text"
                    placeholder="e.g. Purchased slots for primary ecommerce bot"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white placeholder-neutral-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                </div>

                {/* Optional Screenshot Path or Simulated Upload */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider block">Receipt Screenshot</label>
                  <div className="border border-dashed border-white/10 bg-black/20 rounded-2xl p-4 text-center hover:border-white/20 transition-all cursor-pointer relative">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Send className="h-6 w-6 text-neutral-500" />
                      <p className="text-xs text-neutral-300 font-medium">
                        {screenshotName ? screenshotName : 'Drag & drop or browse device screenshot'}
                      </p>
                      <p className="text-[10px] text-neutral-500">Supporting PNG, JPG or PDF formats (Optional)</p>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                  ) : (
                    <>
                      <Check className="h-4.5 w-4.5" />
                      Submit Payment
                    </>
                  )}
                </button>
              </form>
            </div>
          </motion.div>
        )}

        {/* VIEW 3: PROFESSIONAL SUCCESS SCREEN */}
        {viewState === 'SUCCESS' && submittedPayment && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="max-w-2xl mx-auto bg-neutral-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl text-center"
          >
            <div className="p-8 sm:p-12 border-b border-white/5 bg-gradient-to-br from-green-500/10 via-transparent to-transparent flex flex-col items-center">
              <div className="h-16 w-16 bg-green-500/10 border border-green-500/20 text-green-400 rounded-full flex items-center justify-center mb-6">
                <Check className="h-8 w-8" />
              </div>
              <h2 className="text-2xl font-extrabold text-white mb-2">Remittance Submitted Successfully!</h2>
              <p className="text-sm text-neutral-400 max-w-md">
                Your payment is logged in our manual verification queue. Administrative approval will execute shortly.
              </p>
            </div>

            <div className="p-8 space-y-6">
              <div className="bg-black/30 p-5 rounded-2xl border border-white/5 text-left grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-bold text-neutral-500 uppercase">Order ID</span>
                  <p className="text-xs font-mono font-bold text-indigo-400 mt-0.5">{submittedPayment.id}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-neutral-500 uppercase">Transaction ID</span>
                  <p className="text-xs font-mono font-bold text-white uppercase mt-0.5">{submittedPayment.transactionId}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-neutral-500 uppercase">Total Paid</span>
                  <p className="text-xs font-bold text-white mt-0.5">{submittedPayment.amount.toLocaleString()} BDT</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-neutral-500 uppercase">Mobile Network</span>
                  <p className="text-xs font-bold text-white mt-0.5 capitalize">{submittedPayment.paymentMethod}</p>
                </div>
              </div>

              <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-2xl flex gap-3 text-left">
                <Info className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-amber-300">Manual Verification Notice</h4>
                  <p className="text-[11px] text-neutral-400 mt-0.5 leading-normal">
                    Verification is typically accomplished within 15 to 30 minutes, but can take up to 2 hours depending on banking queue latency. Once approved, your slots will instantly unlock on your dashboard.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setViewState('CONFIGURE')}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white px-5 py-3 rounded-xl font-bold text-xs uppercase transition-colors"
                >
                  Configure Slots
                </button>
                <button
                  onClick={() => {
                    setViewState('CONFIGURE');
                    loadHistory();
                  }}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-bold text-xs uppercase transition-all shadow-lg shadow-indigo-600/10"
                >
                  Check Purchase History
                </button>
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* COMPREHENSIVE PAYMENT HISTORY LOG TABLE */}
      <div>
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Wallet className="h-5 w-5 text-neutral-400" />
          Financial Remittance Ledger
        </h2>
        
        {payments.length === 0 ? (
          <div className="bg-neutral-900 border border-white/10 rounded-2xl p-12 text-center text-neutral-500 flex flex-col items-center justify-center gap-2">
            <Calendar className="h-8 w-8 text-neutral-600" />
            <p className="text-sm font-semibold">No transactions detected</p>
            <p className="text-xs text-neutral-600">Your manual payment history logs will appear here once submitted.</p>
          </div>
        ) : (
          <div className="bg-neutral-900 border border-white/10 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-neutral-400">
                <thead className="text-xs uppercase bg-black/40 text-neutral-500 border-b border-white/5">
                  <tr>
                    <th className="px-6 py-4 font-bold tracking-wider">Date & Time</th>
                    <th className="px-6 py-4 font-bold tracking-wider">Order Reference</th>
                    <th className="px-6 py-4 font-bold tracking-wider">Method</th>
                    <th className="px-6 py-4 font-bold tracking-wider">Transaction ID</th>
                    <th className="px-6 py-4 font-bold tracking-wider text-center">Bot Slots</th>
                    <th className="px-6 py-4 font-bold tracking-wider">Remittance</th>
                    <th className="px-6 py-4 font-bold tracking-wider">Verification State</th>
                    <th className="px-6 py-4 font-bold tracking-wider">Admin Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-xs">
                        <div className="font-semibold text-neutral-300">{new Date(payment.createdAt).toLocaleDateString()}</div>
                        <div className="text-[10px] text-neutral-500 mt-0.5">{new Date(payment.createdAt).toLocaleTimeString()}</div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-indigo-400 font-bold">{payment.id}</td>
                      <td className="px-6 py-4 text-xs font-semibold uppercase">{payment.paymentMethod || 'Manual'}</td>
                      <td className="px-6 py-4 font-mono text-xs uppercase tracking-wider text-neutral-300">{payment.transactionId || 'N/A'}</td>
                      <td className="px-6 py-4 text-center font-bold text-white text-xs">{payment.slotCount}</td>
                      <td className="px-6 py-4 text-xs font-extrabold text-neutral-100">{payment.amount.toLocaleString()} BDT</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border capitalize ${getStatusColor(payment.status)}`}>
                          {getStatusLabel(payment.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs">
                        {payment.status === 'REJECTED' && payment.rejectionReason && (
                          <span className="text-red-400 leading-normal block max-w-xs">{payment.rejectionReason}</span>
                        )}
                        {payment.adminNotes && (
                          <span className="text-indigo-300 leading-normal block max-w-xs">{payment.adminNotes}</span>
                        )}
                        {!payment.adminNotes && payment.status === 'APPROVED' && (
                          <span className="text-emerald-400">✓ Automatically Granted</span>
                        )}
                        {!payment.adminNotes && payment.status === 'PENDING_VERIFICATION' && (
                          <span className="text-neutral-500 italic">Review in process...</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
