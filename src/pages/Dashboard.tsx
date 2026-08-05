import { useEffect, useState } from 'react';
import { fetchApi } from '../lib/api';
import { Plus, Bot, Activity, Wifi, KeyRound, Server, Zap, Trash2, Cpu, Database, ChevronRight, Check, AlertCircle, RefreshCw, ArrowLeft, Loader2, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

interface Stats {
  totalSlots: number;
  usedSlots: number;
  availableSlots: number;
}

interface Slot {
  id: string;
  status: 'AVAILABLE' | 'PENDING' | 'CONNECTED';
  botStatus?: string;
  messengerName?: string;
  messengerUid?: string;
  botId?: string;
}

export function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Wizard States
  const [uploadingSlotId, setUploadingSlotId] = useState<string | null>(null);
  const [wizardStep, setWizardStep] = useState(1);
  const [botName, setBotName] = useState('');
  const [cookieJson, setCookieJson] = useState('');
  const [connectionMode, setConnectionMode] = useState<'PLATFORM' | 'CUSTOM'>('PLATFORM');
  const [mongoUri, setMongoUri] = useState('');
  const [dbName, setDbName] = useState('');
  const [collectionPrefix, setCollectionPrefix] = useState('');
  
  // Validation/Testing States
  const [testingStatus, setTestingStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [validationStatus, setValidationStatus] = useState<'idle' | 'validating' | 'success' | 'failed'>('idle');
  const [testResult, setTestResult] = useState<any>(null);
  const [isDbSaved, setIsDbSaved] = useState(false);

  const loadData = async () => {
    try {
      const [userRes, slotsRes] = await Promise.all([
        fetchApi('/user'),
        fetchApi('/slots')
      ]);
      setStats(userRes.stats);
      setSlots(slotsRes);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Simulate real-time polling
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  const startWizard = (slotId: string) => {
    setUploadingSlotId(slotId);
    setWizardStep(1);
    setBotName('');
    setCookieJson('');
    setConnectionMode('PLATFORM');
    setMongoUri('');
    setDbName('');
    setCollectionPrefix('');
    setTestingStatus('idle');
    setValidationStatus('idle');
    setTestResult(null);
    setIsDbSaved(false);
  };

  const handleTestConnection = async () => {
    if (!mongoUri) return;
    setTestingStatus('testing');
    setTestResult(null);
    try {
      const res = await fetchApi('/mongodb/test-connection', {
        method: 'POST',
        body: JSON.stringify({ uri: mongoUri, dbName, collectionPrefix })
      });
      if (res.success) {
        setTestingStatus('success');
        setTestResult(res);
      } else {
        setTestingStatus('failed');
        setTestResult(res);
      }
    } catch (err: any) {
      setTestingStatus('failed');
      setTestResult({ error: err.message || 'Network error' });
    }
  };

  const handleValidateConnection = async () => {
    if (!mongoUri) return;
    setValidationStatus('validating');
    try {
      const res = await fetchApi('/mongodb/test-connection', {
        method: 'POST',
        body: JSON.stringify({ uri: mongoUri, dbName, collectionPrefix })
      });
      if (res.success && res.writePermission === 'Granted' && res.readPermission === 'Granted') {
        setValidationStatus('success');
        setTestResult(res);
      } else {
        setValidationStatus('failed');
        setTestResult(res);
      }
    } catch (err: any) {
      setValidationStatus('failed');
      setTestResult({ error: err.message || 'Network error' });
    }
  };

  const handleSaveConnection = () => {
    if (connectionMode === 'CUSTOM' && validationStatus !== 'success') {
      alert('You must validate the connection successfully first!');
      return;
    }
    setIsDbSaved(true);
  };

  const handleUploadCookie = async (slotId: string) => {
    if (!botName.trim()) {
      alert('Please enter a bot name first');
      return;
    }
    if (!cookieJson.trim()) {
      alert('Please enter AppState cookie JSON');
      return;
    }
    if (connectionMode === 'CUSTOM' && !isDbSaved) {
      alert('Please validate and save your custom database connection first');
      return;
    }

    try {
      await fetchApi(`/slots/${slotId}/upload-cookie`, {
        method: 'POST',
        body: JSON.stringify({ 
          cookieJson,
          botName,
          connectionMode,
          mongoUri: connectionMode === 'CUSTOM' ? mongoUri : undefined,
          dbName: connectionMode === 'CUSTOM' ? dbName : undefined,
          collectionPrefix: connectionMode === 'CUSTOM' ? collectionPrefix : undefined
        })
      });
      setUploadingSlotId(null);
      loadData();
    } catch (e: any) {
      alert(e.message || 'Failed to upload cookie & connect bot');
    }
  };

  const handleDeleteBot = async (slotId: string) => {
    if (!confirm('Are you sure you want to delete this bot and free the slot?')) return;
    try {
      await fetchApi(`/slots/${slotId}/bot`, { method: 'DELETE' });
      loadData();
    } catch (e) {
      alert('Failed to delete bot');
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white mb-2">Overview</h1>
        <p className="text-neutral-400">Manage your AI bots and cloud resources.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Total Slots', value: stats?.totalSlots || 0, icon: Server, color: 'text-indigo-400' },
          { label: 'Active Bots', value: stats?.usedSlots || 0, icon: Activity, color: 'text-green-400' },
          { label: 'Available Slots', value: stats?.availableSlots || 0, icon: Zap, color: 'text-amber-400' }
        ].map((stat, i) => (
          <div key={i} className="bg-neutral-900/50 backdrop-blur-md border border-white/5 rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-neutral-400">{stat.label}</p>
                <p className="mt-2 text-3xl font-semibold text-white">{stat.value}</p>
              </div>
              <div className={`p-3 bg-white/5 rounded-xl ${stat.color}`}>
                <stat.icon className="h-6 w-6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mt-8">
        <h2 className="text-xl font-semibold text-white">Your Bot Slots</h2>
        <Link 
          to="/purchase"
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="h-4 w-4" />
          Buy Slots
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnimatePresence>
          {slots.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="col-span-full bg-neutral-900/30 border border-white/5 border-dashed rounded-2xl p-12 text-center"
            >
              <Bot className="h-12 w-12 text-neutral-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No Bot Slots Found</h3>
              <p className="text-neutral-400 mb-6 max-w-sm mx-auto">
                You haven't purchased any bot slots yet. Buy a slot to start connecting your Messenger accounts.
              </p>
              <Link 
                to="/purchase"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                Purchase First Slot
              </Link>
            </motion.div>
          ) : (
            slots.map((slot, index) => (
              <motion.div
                key={slot.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-neutral-900 border border-white/10 rounded-2xl overflow-hidden flex flex-col shadow-lg"
              >
                <div className="p-5 border-b border-white/5 flex items-center justify-between bg-black/20">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-medium text-white">Bot Slot #{index + 1}</h3>
                      <p className="text-xs text-neutral-500 font-mono mt-0.5">{slot.id.split('-')[0]}</p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                    slot.status === 'AVAILABLE' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                    slot.status === 'PENDING' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                    'bg-green-500/10 text-green-400 border-green-500/20'
                  }`}>
                    {slot.status}
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-center">
                  {slot.status === 'AVAILABLE' ? (
                    uploadingSlotId === slot.id ? (
                      <div className="space-y-4">
                        {/* Step indicators */}
                        <div className="mb-4 text-left">
                          <div className="flex justify-between text-[10px] text-neutral-400 mb-1 font-bold uppercase tracking-wider">
                            <span>Step {wizardStep} of 3</span>
                            <span>{wizardStep === 1 ? 'Bot Identity' : wizardStep === 2 ? 'Session Credentials' : 'Database Settings'}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            <div className={`h-1 rounded-full transition-all duration-300 ${wizardStep >= 1 ? 'bg-indigo-500' : 'bg-neutral-800'}`} />
                            <div className={`h-1 rounded-full transition-all duration-300 ${wizardStep >= 2 ? 'bg-indigo-500' : 'bg-neutral-800'}`} />
                            <div className={`h-1 rounded-full transition-all duration-300 ${wizardStep >= 3 ? 'bg-indigo-500' : 'bg-neutral-800'}`} />
                          </div>
                        </div>

                        {/* Step 1 View: Bot Identity */}
                        {wizardStep === 1 && (
                          <div className="space-y-4 text-left">
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                                <Bot className="h-3.5 w-3.5 text-indigo-400" />
                                Bot Name
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. My Premium Messenger Bot"
                                value={botName}
                                onChange={e => setBotName(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all duration-200"
                              />
                              <p className="text-[10px] text-neutral-500">
                                This identifier is used in reports, dashboard widgets, and log trails.
                              </p>
                            </div>

                            <div className="flex gap-2 pt-2">
                              <button
                                onClick={() => {
                                  setUploadingSlotId(null);
                                }}
                                className="flex-1 px-4 py-2 bg-neutral-900 border border-white/5 text-neutral-400 hover:text-white rounded-xl text-sm font-medium transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => setWizardStep(2)}
                                disabled={!botName.trim()}
                                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 flex items-center justify-center gap-1"
                              >
                                Continue
                                <ChevronRight className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Step 2 View: Session Credentials */}
                        {wizardStep === 2 && (
                          <div className="space-y-4 text-left">
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                                <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
                                Messenger Cookie / AppState JSON
                              </label>
                              <textarea
                                placeholder="Paste Messenger JSON AppState (contains array of cookie objects)..."
                                value={cookieJson}
                                onChange={e => setCookieJson(e.target.value)}
                                className="w-full h-28 bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-neutral-300 font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none transition-all duration-200"
                              />
                              <div className="flex items-start gap-1.5 text-[10px] text-neutral-500">
                                <Info className="h-3.5 w-3.5 text-indigo-400 shrink-0 mt-0.5" />
                                <span>Must be a valid parsed cookie array. Your secrets are always client-encrypted before storage.</span>
                              </div>
                            </div>

                            <div className="flex gap-2 pt-2">
                              <button
                                onClick={() => setWizardStep(1)}
                                className="px-3 py-2 bg-neutral-900 border border-white/5 text-neutral-400 hover:text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-1"
                              >
                                <ArrowLeft className="h-4 w-4" />
                                Back
                              </button>
                              <button
                                onClick={() => setWizardStep(3)}
                                disabled={!cookieJson.trim()}
                                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 flex items-center justify-center gap-1"
                              >
                                Database Setup
                                <ChevronRight className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Step 3 View: MongoDB Connection */}
                        {wizardStep === 3 && (
                          <div className="space-y-4 text-left">
                            <label className="text-[10px] font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                              <Database className="h-3.5 w-3.5 text-indigo-400" />
                              Select Database Integration
                            </label>

                            {/* Database Mode Switch Cards */}
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setConnectionMode('PLATFORM');
                                  setIsDbSaved(false);
                                }}
                                className={`p-3 rounded-xl border text-left transition-all duration-200 ${
                                  connectionMode === 'PLATFORM'
                                    ? 'bg-indigo-600/10 border-indigo-500 text-white'
                                    : 'bg-black/30 border-white/5 text-neutral-400 hover:border-white/10'
                                }`}
                              >
                                <span className="block text-xs font-bold uppercase tracking-wider text-white">Default</span>
                                <span className="block text-[10px] text-neutral-400 mt-1">Platform shared database</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setConnectionMode('CUSTOM');
                                  setIsDbSaved(false);
                                }}
                                className={`p-3 rounded-xl border text-left transition-all duration-200 ${
                                  connectionMode === 'CUSTOM'
                                    ? 'bg-indigo-600/10 border-indigo-500 text-white'
                                    : 'bg-black/30 border-white/5 text-neutral-400 hover:border-white/10'
                                }`}
                              >
                                <span className="block text-xs font-bold uppercase tracking-wider text-indigo-400">Custom DB</span>
                                <span className="block text-[10px] text-neutral-400 mt-1">Use my own MongoDB</span>
                              </button>
                            </div>

                            {/* Custom Database Config Form */}
                            {connectionMode === 'CUSTOM' && (
                              <div className="space-y-3 bg-black/20 p-3 rounded-xl border border-white/5">
                                <div className="space-y-1">
                                  <span className="text-[10px] font-bold text-neutral-400 uppercase">MongoDB URI</span>
                                  <input
                                    type="password"
                                    placeholder="mongodb+srv://user:pass@cluster.mongodb.net/..."
                                    value={mongoUri}
                                    disabled={isDbSaved}
                                    onChange={e => {
                                      setMongoUri(e.target.value);
                                      setValidationStatus('idle');
                                      setTestingStatus('idle');
                                    }}
                                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-neutral-600 font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
                                  />
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <div className="space-y-1">
                                    <span className="text-[10px] font-bold text-neutral-400 uppercase">Database Name</span>
                                    <input
                                      type="text"
                                      placeholder="my_bot_db"
                                      value={dbName}
                                      disabled={isDbSaved}
                                      onChange={e => {
                                        setDbName(e.target.value);
                                        setValidationStatus('idle');
                                        setTestingStatus('idle');
                                      }}
                                      className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-neutral-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <span className="text-[10px] font-bold text-neutral-400 uppercase">Coll Prefix</span>
                                    <input
                                      type="text"
                                      placeholder="e.g. bot_"
                                      value={collectionPrefix}
                                      disabled={isDbSaved}
                                      onChange={e => {
                                        setCollectionPrefix(e.target.value);
                                        setValidationStatus('idle');
                                        setTestingStatus('idle');
                                      }}
                                      className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-neutral-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
                                    />
                                  </div>
                                </div>

                                {/* Verification Results Panel */}
                                {testResult && (
                                  <div className="p-2.5 bg-black/40 rounded-lg border border-white/5 space-y-1">
                                    <div className="flex justify-between items-center text-[10px]">
                                      <span className="text-neutral-500">Authentication:</span>
                                      <span className={testResult.success ? "text-green-400 font-bold" : "text-red-400 font-bold"}>
                                        {testResult.authentication || 'Failed'}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center text-[10px]">
                                      <span className="text-neutral-500">Read / Write:</span>
                                      <span className={testResult.readPermission === 'Granted' && testResult.writePermission === 'Granted' ? "text-green-400 font-bold" : "text-amber-400 font-bold"}>
                                        R: {testResult.readPermission || 'No'} / W: {testResult.writePermission || 'No'}
                                      </span>
                                    </div>
                                    {testResult.latencyMs !== undefined && (
                                      <div className="flex justify-between items-center text-[10px]">
                                        <span className="text-neutral-500">Latency & Health:</span>
                                        <span className="text-indigo-300 font-semibold">
                                          {testResult.latencyMs}ms ({testResult.connectionHealth || 'Normal'})
                                        </span>
                                      </div>
                                    )}
                                    {testResult.error && (
                                      <p className="text-[10px] text-red-400 break-words font-medium font-mono">{testResult.error}</p>
                                    )}
                                  </div>
                                )}

                                {/* Connection Actions Row */}
                                {!isDbSaved ? (
                                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                                    <button
                                      type="button"
                                      onClick={handleTestConnection}
                                      disabled={!mongoUri || testingStatus === 'testing' || validationStatus === 'validating'}
                                      className="bg-white/5 hover:bg-white/10 border border-white/5 text-[10px] py-1.5 rounded-lg text-neutral-300 font-semibold flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                                    >
                                      {testingStatus === 'testing' ? (
                                        <RefreshCw className="h-3 w-3 animate-spin text-neutral-400" />
                                      ) : (
                                        'Connection Test'
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={handleValidateConnection}
                                      disabled={!mongoUri || testingStatus === 'testing' || validationStatus === 'validating'}
                                      className="bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/30 text-[10px] py-1.5 rounded-lg text-indigo-300 font-semibold flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                                    >
                                      {validationStatus === 'validating' ? (
                                        <Loader2 className="h-3 w-3 animate-spin text-indigo-400" />
                                      ) : (
                                        'Validate Connection'
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={handleSaveConnection}
                                      disabled={validationStatus !== 'success'}
                                      className="bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[10px] py-1.5 rounded-lg text-emerald-400 font-semibold flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                                    >
                                      Save Connection
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg text-[10px] text-emerald-400">
                                    <span className="flex items-center gap-1.5 font-bold">
                                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                                      Connection Verified & Saved
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setIsDbSaved(false)}
                                      className="text-neutral-400 hover:text-white text-[10px] font-bold"
                                    >
                                      Edit
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Finish Actions */}
                            <div className="flex gap-2 pt-2">
                              <button
                                onClick={() => setWizardStep(2)}
                                className="px-3 py-2 bg-neutral-900 border border-white/5 text-neutral-400 hover:text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-1"
                              >
                                <ArrowLeft className="h-4 w-4" />
                                Back
                              </button>

                              <button
                                onClick={() => handleUploadCookie(slot.id)}
                                disabled={connectionMode === 'CUSTOM' && !isDbSaved}
                                className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 flex items-center justify-center gap-1.5"
                              >
                                <Check className="h-4 w-4" />
                                Upload & Connect
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-6">
                        <KeyRound className="h-8 w-8 text-neutral-600 mx-auto mb-3" />
                        <h4 className="text-sm font-medium text-white mb-1">Slot Available</h4>
                        <p className="text-xs text-neutral-400 mb-4">Upload Messenger cookies to activate</p>
                        <button
                          onClick={() => startWizard(slot.id)}
                          className="inline-flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-white/5"
                        >
                          <KeyRound className="h-4 w-4" />
                          Upload Cookie
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-black/20 rounded-xl p-3 border border-white/5">
                          <p className="text-xs text-neutral-500 mb-1">Messenger Name</p>
                          <p className="text-sm font-medium text-white truncate">{slot.messengerName || '...'}</p>
                        </div>
                        <div className="bg-black/20 rounded-xl p-3 border border-white/5">
                          <p className="text-xs text-neutral-500 mb-1">Messenger UID</p>
                          <p className="text-sm font-medium text-white font-mono">{slot.messengerUid || '...'}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between p-3 bg-black/20 rounded-xl border border-white/5">
                        <div className="flex items-center gap-2">
                          <Wifi className={`h-4 w-4 ${slot.botStatus === 'AI Ready' ? 'text-green-400' : 'text-blue-400 animate-pulse'}`} />
                          <span className="text-sm font-medium text-neutral-300">Status</span>
                        </div>
                        <span className="text-sm text-white">{slot.botStatus}</span>
                      </div>

                      <div className="pt-4 border-t border-white/5 flex gap-2">
                        <Link 
                          to="/cloud-accounts"
                          className="flex-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-center"
                        >
                          View Cloud Sync Logs
                        </Link>
                        <button 
                          onClick={() => handleDeleteBot(slot.id)}
                          className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/20"
                          title="Delete Bot & Free Slot"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
