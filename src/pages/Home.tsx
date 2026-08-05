import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { 
  ArrowRight, Cpu, Database, ShieldCheck, Terminal, Layers, 
  HelpCircle, ChevronRight, Check, BookOpen, Clock, Play, FileText,
  Lock, RefreshCw, Smartphone, KeyRound, AlertCircle, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Documentation Content data
const DOCS_SECTIONS = [
  {
    id: 'get-started',
    title: 'Getting Started',
    icon: Play,
    content: `
### Welcome to ShiPu AI Cloud Bot Orchestrator
ShiPu AI provides a fully autonomous, highly-available cloud environment for running, scaling, and managing Facebook Messenger chat agents. By wrapping session handshakes inside secure node containers, your bots remain online 24/7 without requiring local hardware or active browser sessions.

To get your first agent online, follow this baseline sequence:
1. **Purchase Bot Slots**: Go to the **Buy Slots** interface, choose your fleet scale, and complete the manual remittance form using bKash or Nagad.
2. **Access Your Dashboard**: Once verified (which is instantly confirmed by our manual ledger verification desk), your new container slots will appear as **AVAILABLE**.
3. **Configure Bot Credentials**: Input your Facebook session cookies in secure JSON format, configure your remote MongoDB database, and initialize.
    `,
    codeSnippet: `{
  "userId": "f15d2360-ef7e-4265-952b-92c1588977e1",
  "requestedSlots": 2,
  "paymentMethod": "BKASH",
  "amount": 1000,
  "status": "APPROVED"
}`
  },
  {
    id: 'cookie-security',
    title: 'Facebook Session Cookies',
    icon: Lock,
    content: `
### Extracting and Loading Session Cookies
ShiPu AI operates through state preservation. Instead of requesting your actual Facebook username or password, the orchestrator utilizes isolated browser sessions that authenticate via secure, active session cookies.

#### Steps to Extract Cookies:
1. Install a standard, trusted cookie exporter extension (e.g., *EditThisCookie* or similar JSON cookie exporter).
2. Log into your target Facebook account in an incognito window.
3. Open the exporter extension, select Facebook, and export the cookie array in **JSON format**.
4. Paste this JSON array directly into the bot configuration wizard inside your ShiPu AI Dashboard.

> **CRITICAL SECURITY ADVISORY:** Do not log out of the active browser session on your computer after exporting, as doing so invalidates the session ID. Simply close the tab.
    `,
    codeSnippet: `[
  {
    "domain": ".facebook.com",
    "name": "c_user",
    "value": "10008472912448",
    "path": "/",
    "secure": true
  },
  {
    "domain": ".facebook.com",
    "name": "xs",
    "value": "48%3Achitron%3A2%3A171",
    "path": "/",
    "secure": true
  }
]`
  },
  {
    id: 'mongodb-sync',
    title: 'MongoDB Integration',
    icon: Database,
    content: `
### Synchronizing Bot Intelligence and Memory
Every ShiPu AI bot slot supports bidirectional state synchronization with your own external database. This guarantees that your agents can store conversations, user logs, state machines, and intelligent context autonomously.

#### Recommended MongoDB Schema Structure:
- Provide a standard connection URI (\`mongodb+srv://...\`).
- Specify a custom database name and collection prefix to ensure isolation inside shared clusters.
- The cloud runner will automatically provision and manage collections like \`prefix_conversations\`, \`prefix_users\`, and \`prefix_logs\`.
    `,
    codeSnippet: `// Environment connection settings
const client = await MongoClient.connect(process.env.MONGO_URI);
const db = client.db(process.env.DB_NAME);

// Real-time synchronization active
const changeStream = db.collection('bot_logs').watch();
changeStream.on('change', (next) => {
  console.log('Telemetry Sync:', next.operationType);
});`
  },
  {
    id: 'api-reference',
    title: 'REST API & Telemetry',
    icon: Terminal,
    content: `
### Developer REST Endpoints
Advanced developers can query our real-time cloud orchestrator endpoints to monitor runner statuses, trigger hard container restarts, or hook into billing ledgers programmatically.

#### Base URL:
\`https://shipu.ai/api\`

#### Available Routes:
- \`GET /api/slots\` — Retrieve status arrays of all leased containers.
- \`POST /api/mongodb/test-connection\` — Dry-run remote database handshake.
- \`POST /api/payment/purchase\` — Submit manual remittance verification files.
    `,
    codeSnippet: `// Shell terminal command to retrieve container telemetry
curl -X GET \\
  -H "Authorization: Bearer <YOUR_SESSION_TOKEN>" \\
  "https://shipu.ai/api/slots"`
  }
];

const FAQS = [
  {
    q: "Is my Facebook account safe when utilizing ShiPu AI?",
    a: "Absolutely. ShiPu AI never requests, stores, or handles your raw passwords. All interactions are containerized within sandbox instances using isolated JSON session cookies. Furthermore, we implement native, human-like request throttling to respect API rates and prevent triggers."
  },
  {
    q: "How does the manual payment verification work?",
    a: "After you submit your remittance info (such as the transaction ID and sender number from bKash or Nagad), our dedicated 24/7 audit desk cross-checks the statement. Verified slots are unlocked instantly. In case of discrepancies, admins can revert or reassess payments immediately."
  },
  {
    q: "Can I run custom Node or Python scripts inside the containers?",
    a: "Currently, our cloud orchestrator runs our proprietary, optimized Messenger runtime engines. You can easily feed custom state-charts, knowledge vectors, and AI prompts directly through your connected MongoDB instance."
  },
  {
    q: "What is the uptime guarantee for active slots?",
    a: "We maintain a 99.9% uptime SLA. Our active system checks container statuses continuously. If a container exhibits unexpected lag or failure, our auto-recovery routines instantiate a healthy copy within 5 seconds."
  }
];

export function Home() {
  const { user } = useAuthStore();
  const [activeDocSection, setActiveDocSection] = useState('get-started');
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  const currentDoc = DOCS_SECTIONS.find(s => s.id === activeDocSection) || DOCS_SECTIONS[0];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 overflow-x-hidden relative selection:bg-indigo-500/30">
      
      {/* Absolute Ambient Blobs */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-[1200px] right-1/4 w-[400px] h-[400px] bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-40 left-1/3 w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[160px] pointer-events-none" />

      {/* Floating Header */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-neutral-950/75 backdrop-blur-xl transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="https://i.ibb.co/MDNh2XgZ/file-00000000d4e88207afd936bc3a00e18e-preview-rev-1.png" 
              alt="ShiPu AI Logo" 
              referrerPolicy="no-referrer"
              className="h-9 w-9 object-contain rounded-xl bg-neutral-900 border border-white/10 p-0.5 shadow-[0_0_15px_rgba(99,102,241,0.2)]"
            />
            <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-neutral-100 to-neutral-400 bg-clip-text text-transparent">
              ShiPu AI
            </span>
          </div>
          
          <nav className="hidden md:flex items-center gap-8">
            <a href="#why-us" className="text-sm font-semibold text-neutral-400 hover:text-white transition-colors">Why ShiPu</a>
            <a href="#steps" className="text-sm font-semibold text-neutral-400 hover:text-white transition-colors">Process</a>
            <a href="#docs" className="text-sm font-semibold text-neutral-400 hover:text-white transition-colors">Documentation</a>
            <a href="#faq" className="text-sm font-semibold text-neutral-400 hover:text-white transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-4">
            {user ? (
              <Link 
                to="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-[0_4px_20px_rgba(79,70,229,0.3)] hover:-translate-y-0.5"
              >
                Go to Console
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link 
                  to="/login"
                  className="text-xs font-bold uppercase tracking-wider text-neutral-300 hover:text-white px-4 py-2 transition-colors"
                >
                  Sign In
                </Link>
                <Link 
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 text-xs font-bold uppercase tracking-wider transition-all shadow-md hover:-translate-y-0.5"
                >
                  Start Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 1. Hero Section */}
      <section className="relative pt-12 pb-20 md:pt-24 md:pb-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/5 border border-indigo-500/20 text-indigo-400 text-xs font-bold tracking-wide uppercase mb-6 sm:mb-8"
        >
          <Sparkles className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '6s' }} />
          <span>Automated Cloud Bot Orchestrator</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
          className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight max-w-4xl leading-[1.08] mb-6"
        >
          Scale Your Bot Fleet With{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-violet-300 to-indigo-200 bg-clip-text text-transparent">
            Cloud Precision
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
          className="text-base sm:text-lg lg:text-xl text-neutral-400 max-w-2xl leading-relaxed mb-10"
        >
          ShiPu AI is the industry-standard environment for containerized Facebook Messenger agents. Deploy, synchronize, and monitor intelligent bots with high-availability cloud database streaming.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
          className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto mb-16 sm:mb-24"
        >
          <Link 
            to={user ? "/dashboard" : "/login"}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold uppercase text-xs tracking-wider transition-all shadow-[0_8px_30px_rgba(79,70,229,0.3)] hover:-translate-y-0.5"
          >
            {user ? "Enter App Console" : "Start Now"}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a 
            href="#docs"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold uppercase text-xs tracking-wider transition-all"
          >
            Read Documentation
            <BookOpen className="h-4 w-4" />
          </a>
        </motion.div>

        {/* Hero Interactive Terminal Visualizer */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
          className="w-full max-w-4xl bg-neutral-900/60 border border-white/10 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-xl relative"
        >
          <div className="p-4 border-b border-white/5 bg-black/40 flex justify-between items-center">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-red-500/60" />
              <span className="h-3 w-3 rounded-full bg-yellow-500/60" />
              <span className="h-3 w-3 rounded-full bg-green-500/60" />
            </div>
            <span className="text-[10px] text-neutral-500 uppercase font-black tracking-widest">Global Fleet Status Telemetry</span>
            <div className="h-4 w-4 rounded-sm bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping" />
            </div>
          </div>
          <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="space-y-2">
              <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider block">Global Active Slots</span>
              <div className="text-3xl font-extrabold text-white flex items-baseline gap-2">
                <span>9,094</span>
                <span className="text-xs text-green-400 font-bold uppercase tracking-wider">+12.4%</span>
              </div>
              <p className="text-xs text-neutral-400">Total verified and orchestrated containers running online.</p>
            </div>
            
            <div className="space-y-2 border-t md:border-t-0 md:border-l border-white/5 pt-4 md:pt-0 md:pl-6">
              <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider block">Database Streams</span>
              <div className="text-3xl font-extrabold text-indigo-400 flex items-baseline gap-2">
                <span>MongoDB Live</span>
              </div>
              <p className="text-xs text-neutral-400">Connected Atlas or local databases syncing agent triggers.</p>
            </div>

            <div className="space-y-2 border-t md:border-t-0 md:border-l border-white/5 pt-4 md:pt-0 md:pl-6">
              <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider block">Auto-Recovery SLA</span>
              <div className="text-3xl font-extrabold text-emerald-400">
                <span>99.98%</span>
              </div>
              <p className="text-xs text-neutral-400">Active watcher process container auto-restart threshold.</p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 2. Why Choose Us Section */}
      <section id="why-us" className="py-20 bg-neutral-950/40 border-y border-white/5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest block mb-3">Value Proposition</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">Engineered For Fleet Stability</h2>
            <p className="text-sm sm:text-base text-neutral-400">
              Running bot scripts locally causes frequent IP bans, random script crashes, and machine maintenance headaches. ShiPu AI takes your scripts and hosts them on secure high-performance runners.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="p-6 rounded-2xl bg-white/5 border border-white/5 flex flex-col justify-between">
              <div>
                <div className="h-10 w-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-6">
                  <Cpu className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Autonomous Cloud Containers</h3>
                <p className="text-xs text-neutral-400 leading-relaxed mb-6">
                  Every rented bot slot acts as an isolated sandbox instance. No overlapping variables, zero shared state, and completely insulated runtime environment.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 uppercase tracking-wider">
                <span>Isolated Sandboxes</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Card 2 */}
            <div className="p-6 rounded-2xl bg-white/5 border border-white/5 flex flex-col justify-between">
              <div>
                <div className="h-10 w-10 rounded-xl bg-emerald-600/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6">
                  <Database className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Real-Time MongoDB Mirroring</h3>
                <p className="text-xs text-neutral-400 leading-relaxed mb-6">
                  Connect your Atlas cluster URI. Chat logs, cookies, and system states are piped directly to your databases using ultra-fast non-blocking stream layers.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <span>Atlas Integration</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Card 3 */}
            <div className="p-6 rounded-2xl bg-white/5 border border-white/5 flex flex-col justify-between">
              <div>
                <div className="h-10 w-10 rounded-xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center text-violet-400 mb-6">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Seamless Remittance Desk</h3>
                <p className="text-xs text-neutral-400 leading-relaxed mb-6">
                  Lease multiple agent containers smoothly. Submit manual payment files from bKash or Nagad and expect instant ledger approval with secure dual-state rollbacks.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-violet-400 uppercase tracking-wider">
                <span>LEDGER INTEGRATED</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Steps (How It Works) Section */}
      <section id="steps" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest block mb-3">Simple Process</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">Four Steps to Bot Autonomy</h2>
            <p className="text-sm sm:text-base text-neutral-400">
              Get your agents up and running in less than five minutes. Our interface guides you through every transaction and integration step.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            
            {/* Step 1 */}
            <div className="relative p-6 rounded-2xl bg-neutral-900/40 border border-white/5">
              <span className="absolute -top-4 left-6 px-3 py-1 bg-indigo-600 text-white font-extrabold text-xs rounded-lg shadow-md">
                01
              </span>
              <h3 className="text-lg font-bold text-white mt-4 mb-2">Purchase Bot Slots</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Lease container spaces. Initiate instant manual remittance by copying our official wallets and providing your transaction ID and sender info.
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative p-6 rounded-2xl bg-neutral-900/40 border border-white/5">
              <span className="absolute -top-4 left-6 px-3 py-1 bg-indigo-600 text-white font-extrabold text-xs rounded-lg shadow-md">
                02
              </span>
              <h3 className="text-lg font-bold text-white mt-4 mb-2">Connect Your DB</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Input your remote connection parameters and specify collection names. Our dry-run diagnostic helper validates your credentials before saving.
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative p-6 rounded-2xl bg-neutral-900/40 border border-white/5">
              <span className="absolute -top-4 left-6 px-3 py-1 bg-indigo-600 text-white font-extrabold text-xs rounded-lg shadow-md">
                03
              </span>
              <h3 className="text-lg font-bold text-white mt-4 mb-2">Upload Cookie JSON</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Paste the exported active cookies securely. Your account is never asked for a password, ensuring complete control over session lifecycles.
              </p>
            </div>

            {/* Step 4 */}
            <div className="relative p-6 rounded-2xl bg-neutral-900/40 border border-white/5">
              <span className="absolute -top-4 left-6 px-3 py-1 bg-emerald-600 text-white font-extrabold text-xs rounded-lg shadow-md">
                04
              </span>
              <h3 className="text-lg font-bold text-white mt-4 mb-2">Deploy & Orchestrate</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Flip the switch. The orchestrator triggers standard runtime engines to handshake session keys and initiate lightning-fast automated chats.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* 4. Interactive Documentation Section */}
      <section id="docs" className="py-20 bg-neutral-900/20 border-t border-white/5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest block mb-3">Knowledge Base</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">Complete System Documentation</h2>
            <p className="text-sm sm:text-base text-neutral-400">
              Integrate, debug, and scale your automated setups by referencing our detailed cloud handbooks and pre-formatted code schema models.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Nav */}
            <div className="lg:col-span-4 flex flex-col gap-2 bg-neutral-900/50 p-4 rounded-2xl border border-white/5">
              <span className="text-[10px] text-neutral-500 font-black uppercase tracking-wider px-3 mb-2 block">Developer Manuals</span>
              {DOCS_SECTIONS.map((section) => {
                const IconComp = section.icon;
                const isActive = activeDocSection === section.id;
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveDocSection(section.id)}
                    className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                      isActive 
                        ? 'bg-indigo-600 text-white shadow-lg' 
                        : 'text-neutral-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <IconComp className="h-4.5 w-4.5" />
                    <span>{section.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Right Display Area */}
            <div className="lg:col-span-8 bg-neutral-900/30 border border-white/5 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-md">
              <div className="p-4 border-b border-white/5 bg-black/30 flex items-center justify-between">
                <span className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-wider">
                  Config / Manual Console
                </span>
                <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              </div>
              <div className="p-6 md:p-8 space-y-6">
                <div className="prose prose-invert prose-xs max-w-none">
                  {currentDoc.content.split('\n\n').map((paragraph, index) => {
                    if (paragraph.trim().startsWith('###')) {
                      return (
                        <h3 key={index} className="text-xl font-bold text-white mb-3 mt-4">
                          {paragraph.replace('###', '').trim()}
                        </h3>
                      );
                    }
                    if (paragraph.trim().startsWith('####')) {
                      return (
                        <h4 key={index} className="text-sm font-extrabold text-indigo-300 uppercase tracking-wide mb-2">
                          {paragraph.replace('####', '').trim()}
                        </h4>
                      );
                    }
                    if (paragraph.trim().startsWith('>')) {
                      return (
                        <div key={index} className="p-4 bg-yellow-500/10 border-l-4 border-yellow-500 text-yellow-200 text-xs rounded-r-xl my-4 leading-relaxed">
                          {paragraph.replace('>', '').trim()}
                        </div>
                      );
                    }
                    if (paragraph.trim().startsWith('1.') || paragraph.trim().startsWith('-')) {
                      return (
                        <ul key={index} className="list-disc pl-5 space-y-1 text-xs text-neutral-300">
                          {paragraph.split('\n').map((li, i) => (
                            <li key={i}>{li.replace(/^(\d+\.|\-)\s*/, '').trim()}</li>
                          ))}
                        </ul>
                      );
                    }
                    return (
                      <p key={index} className="text-xs text-neutral-400 leading-relaxed">
                        {paragraph.trim()}
                      </p>
                    );
                  })}
                </div>

                {currentDoc.codeSnippet && (
                  <div className="rounded-xl border border-white/5 overflow-hidden">
                    <div className="p-2.5 bg-black/60 border-b border-white/5 flex items-center justify-between text-[10px] text-neutral-500 font-mono">
                      <span>SCHEMA LAYOUT</span>
                      <span className="uppercase text-[9px] px-1.5 py-0.5 rounded bg-white/5">JSON / JS</span>
                    </div>
                    <pre className="p-4 bg-black/40 text-xs text-indigo-200 font-mono overflow-x-auto leading-relaxed">
                      <code>{currentDoc.codeSnippet}</code>
                    </pre>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 5. FAQs Section */}
      <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <span className="text-[10px] text-indigo-400 font-extrabold uppercase tracking-widest block mb-3">Have Questions?</span>
          <h2 className="text-3xl font-extrabold tracking-tight mb-4">Frequently Asked Questions</h2>
          <p className="text-xs sm:text-sm text-neutral-400">
            Find immediate clarity regarding platform safety boundaries, active container limits, and ledgers.
          </p>
        </div>

        <div className="space-y-4">
          {FAQS.map((faq, index) => {
            const isOpen = activeFaq === index;
            return (
              <div 
                key={index}
                className="bg-neutral-900/50 border border-white/5 rounded-2xl overflow-hidden transition-colors"
              >
                <button
                  onClick={() => setActiveFaq(isOpen ? null : index)}
                  className="w-full flex items-center justify-between px-6 py-4 text-left focus:outline-none"
                >
                  <span className="text-sm font-bold text-white pr-4">{faq.q}</span>
                  <span className={`h-6 w-6 rounded-full bg-white/5 flex items-center justify-center text-neutral-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 pt-1 text-xs text-neutral-400 leading-relaxed border-t border-white/5">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. CTA Banner */}
      <section className="py-16 md:py-24 bg-gradient-to-b from-neutral-900/30 to-neutral-950 px-4 sm:px-6 lg:px-8 border-t border-white/5">
        <div className="max-w-5xl mx-auto bg-gradient-to-tr from-indigo-950/40 via-neutral-900/60 to-indigo-950/30 border border-indigo-500/20 rounded-3xl p-8 md:p-14 text-center relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none" />
          
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-4 leading-tight">
            Ready to Streamline Your Chat Agents?
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-xl mx-auto leading-relaxed mb-8">
            Join thousands of active messenger bots running continuously under isolated container settings. No script crashes, zero server configuration.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              to={user ? "/dashboard" : "/login"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 font-bold uppercase text-xs tracking-wider transition-all shadow-md"
            >
              Start Instantly
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a 
              href="#docs"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold uppercase text-xs tracking-wider transition-all"
            >
              Read Docs First
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-neutral-950 border-t border-white/5 py-12 px-4 sm:px-6 lg:px-8 text-xs text-neutral-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <img 
              src="https://i.ibb.co/MDNh2XgZ/file-00000000d4e88207afd936bc3a00e18e-preview-rev-1.png" 
              alt="ShiPu AI" 
              referrerPolicy="no-referrer"
              className="h-6 w-6 object-contain"
            />
            <span className="font-bold text-neutral-400">ShiPu AI © {new Date().getFullYear()}</span>
          </div>

          <div className="flex items-center gap-6">
            <button 
              onClick={() => setShowTermsModal(true)} 
              className="hover:text-white transition-colors underline decoration-dotted underline-offset-4"
            >
              Terms of Service
            </button>
            <button 
              onClick={() => setShowPolicyModal(true)} 
              className="hover:text-white transition-colors underline decoration-dotted underline-offset-4"
            >
              Privacy Policy
            </button>
            <span className="text-neutral-700">|</span>
            <span>Uptime: 100.00%</span>
          </div>
        </div>
      </footer>

      {/* --- Modal: Terms of Service --- */}
      <AnimatePresence>
        {showTermsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-neutral-950/80 backdrop-blur-sm"
              onClick={() => setShowTermsModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="w-full max-w-2xl bg-neutral-900 border border-white/10 rounded-2xl overflow-hidden relative z-10 max-h-[80vh] flex flex-col"
            >
              <div className="p-6 border-b border-white/5 bg-black/30 flex items-center justify-between">
                <div className="flex items-center gap-2 text-white font-extrabold text-sm uppercase tracking-wider">
                  <FileText className="h-4 w-4 text-indigo-400" />
                  <span>Terms and Conditions</span>
                </div>
                <button 
                  onClick={() => setShowTermsModal(false)}
                  className="text-neutral-400 hover:text-white text-xs font-semibold px-2 py-1 rounded bg-white/5"
                >
                  Close
                </button>
              </div>
              <div className="p-6 overflow-y-auto space-y-4 text-xs text-neutral-400 leading-relaxed">
                <h4 className="text-sm font-bold text-white uppercase">1. Scope of Service</h4>
                <p>
                  ShiPu AI offers automated cloud-hosting slots intended strictly for Facebook Messenger chat agents. We provide virtual CPU sandboxes with secure cookie authentication. The customer acknowledges that our container orchestration relies entirely on active, valid session parameters provided by the client.
                </p>
                <h4 className="text-sm font-bold text-white uppercase">2. Use of Session Cookies</h4>
                <p>
                  The user agrees that they are authorized owners of the Facebook account cookies loaded into our containers. Loading cookies obtained without proper authorization is strictly forbidden. ShiPu AI is not responsible for Facebook account blocks, flags, or security triggers resulting from the operational nature of bot runners.
                </p>
                <h4 className="text-sm font-bold text-white uppercase">3. Manual Remittance & Ledger Policy</h4>
                <p>
                  All purchased slots are non-refundable. Ledger transactions submitted via manual remittance (Nagad / bKash) are audited on an as-is basis. Spurious or double-booked transactions will be rejected, and any associated container slots reclaimed immediately. In case of verification errors, admins maintain the right of roll-back.
                </p>
                <h4 className="text-sm font-bold text-white uppercase">4. Liability & SLA</h4>
                <p>
                  ShiPu AI maintains a 99.9% availability target but does not assume any legal liability for conversation disruptions, system timeouts, or transient data corruption. It is the user's explicit duty to monitor and back up critical databases linked via MongoDB connectors.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- Modal: Privacy Policy --- */}
      <AnimatePresence>
        {showPolicyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-neutral-950/80 backdrop-blur-sm"
              onClick={() => setShowPolicyModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="w-full max-w-2xl bg-neutral-900 border border-white/10 rounded-2xl overflow-hidden relative z-10 max-h-[80vh] flex flex-col"
            >
              <div className="p-6 border-b border-white/5 bg-black/30 flex items-center justify-between">
                <div className="flex items-center gap-2 text-white font-extrabold text-sm uppercase tracking-wider">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>Privacy Policy</span>
                </div>
                <button 
                  onClick={() => setShowPolicyModal(false)}
                  className="text-neutral-400 hover:text-white text-xs font-semibold px-2 py-1 rounded bg-white/5"
                >
                  Close
                </button>
              </div>
              <div className="p-6 overflow-y-auto space-y-4 text-xs text-neutral-400 leading-relaxed">
                <h4 className="text-sm font-bold text-white uppercase">1. Zero Database-Level Ingress</h4>
                <p>
                  ShiPu AI does not log, inspect, parse, or keep conversations routed through your bot slots. All logs are stored on the target customer's connected MongoDB URI, keeping personal messenger intelligence isolated strictly to your database tier.
                </p>
                <h4 className="text-sm font-bold text-white uppercase">2. Encrypted Session Storage</h4>
                <p>
                  Session cookies uploaded to initiate handshakes are encrypted at rest using industry-grade AES-256 protocols. These cookies are processed strictly to retain active connections in memory and are discarded instantly when container hard delete events occur.
                </p>
                <h4 className="text-sm font-bold text-white uppercase">3. Tracking & Telemetry Logs</h4>
                <p>
                  We store minimal account metadata (emails, name hashes, manual ledger references, and billing profiles) to provide active service limits. No cookies, trackers, or marketing pixels are deployed on the dashboard console.
                </p>
                <h4 className="text-sm font-bold text-white uppercase">4. Customer Rights</h4>
                <p>
                  You retain the absolute right to purge connected cookie profiles and disconnect your database clusters instantly. Hard-deleting active containers removes all local configuration buffers permanently from our orchestrator.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
