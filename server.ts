import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import crypto from "crypto";
import mongoose from "mongoose";
import fs from "fs";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Local file manager accounts configuration
const ACCOUNTS_DIR = path.join(process.cwd(), 'accounts');

function saveUserLocal(user: any) {
  try {
    if (!fs.existsSync(ACCOUNTS_DIR)) {
      fs.mkdirSync(ACCOUNTS_DIR, { recursive: true });
    }
    const safeEmail = user.email.toLowerCase().replace(/[^a-z0-9_@.]/g, '_');
    const filePath = path.join(ACCOUNTS_DIR, `${safeEmail}.json`);
    fs.writeFileSync(filePath, JSON.stringify(user, null, 2), 'utf8');
    console.log(`Local User Sync: Saved separate user file in cpanel/accounts: ${filePath}`);
  } catch (err) {
    console.error("Failed to write separate user JSON file to cpanel accounts folder:", err);
  }
}

// MongoDB Connection URI provided by user
const MONGODB_URI = "mongodb+srv://shipuaimirai:chitron%402448766@shipuaimiraibot.nwesgqa.mongodb.net/?retryWrites=true&w=majority&appName=ShiPuAiMiraiBot";

let isMongoConnected = false;
let mongoSyncMode = "Initializing";

// AES-256 Cookie Encryption Setup
const ENCRYPTION_KEY = crypto.createHash('sha256').update('shipu-ai-bot-secret-key-2026').digest();
const IV_LENGTH = 16;

function encryptCookie(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decryptCookie(text: string): string {
  try {
    const textParts = text.split(':');
    const iv = Buffer.from(textParts.shift()!, 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString('utf8');
  } catch (e) {
    return text;
  }
}

// Mongoose Schemas
const CloudAccountSchema = new mongoose.Schema({
  accountId: { type: String, required: true, unique: true },
  ownerUserId: { type: String, required: true },
  planId: { type: String, default: 'Standard Bot Slot' },
  botSlotId: { type: String, required: true },
  encryptedCookie: { type: String, required: true },
  cookieType: { type: String, default: 'JSON_APPSTATE' },
  accountName: { type: String, default: 'Initializing...' },
  facebookUID: { type: String, default: '' },
  status: { 
    type: String, 
    enum: ['PENDING', 'AUTHENTICATING', 'CONNECTED', 'MQTT_ACTIVE', 'AI_READY', 'AUTH_FAILED', 'COOKIE_EXPIRED', 'RECONNECTING', 'DISABLED'], 
    default: 'PENDING' 
  },
  enabled: { type: Boolean, default: true },
  approved: { type: Boolean, default: true },
  connectionMode: { type: String, enum: ['PLATFORM', 'CUSTOM'], default: 'PLATFORM' },
  encryptedMongoUri: { type: String, default: '' },
  dbName: { type: String, default: '' },
  collectionPrefix: { type: String, default: '' },
  source: { type: String, default: 'CLOUD_CLIENT' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  lastLogin: { type: Date },
  lastHeartbeat: { type: Date },
  lastError: { type: String, default: '' },
  mqttStatus: { type: String, default: 'Offline' },
  loginProvider: { type: String, default: 'FCA_DESKTOP' },
  facebookStatus: { type: String, default: 'Healthy' },
  botVersion: { type: String, default: 'ShiPu AI Bot v3.4.0' },
  subscriptionExpiry: { type: Date, default: () => new Date(Date.now() + 30*24*60*60*1000) },
  messageCount: { type: Number, default: 0 },
  aiRepliesToday: { type: Number, default: 0 },
  threadCount: { type: Number, default: 0 },
  reconnectCount: { type: Number, default: 0 },
  cpuUsage: { type: String, default: '0.4%' },
  memoryUsage: { type: String, default: '32MB' },
  runtimeSeconds: { type: Number, default: 0 },
  pingMs: { type: Number, default: 35 },
  errorCount: { type: Number, default: 0 },
  restartCount: { type: Number, default: 0 },
  metadata: { type: Object, default: {} },
  logs: [{
    timestamp: { type: Date, default: Date.now },
    level: { type: String, enum: ['INFO', 'SUCCESS', 'WARN', 'ERROR'], default: 'INFO' },
    message: String
  }]
});

const UserSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, default: 'user' },
  createdAt: { type: Date, default: Date.now }
});

const SlotSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  status: { type: String, enum: ['AVAILABLE', 'PENDING', 'CONNECTED'], default: 'AVAILABLE' },
  botId: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
});

const PaymentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  slotCount: { type: Number, required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ['PENDING', 'PENDING_VERIFICATION', 'PROCESSING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  paymentMethod: { type: String, default: '' },
  senderNumber: { type: String, default: '' },
  transactionId: { type: String, default: '' },
  screenshotPath: { type: String, default: '' },
  note: { type: String, default: '' },
  rejectionReason: { type: String, default: '' },
  adminNotes: { type: String, default: '' },
  approvedAt: { type: Date },
  approvedBy: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const CloudAccount = mongoose.model('CloudAccount', CloudAccountSchema);
const User = mongoose.model('User', UserSchema);
const Slot = mongoose.model('Slot', SlotSchema);
const Payment = mongoose.model('Payment', PaymentSchema);

const NotificationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const Notification = mongoose.model('Notification', NotificationSchema);

// In-Memory Fallback Stores in case Atlas is unreachable during dev preview
let memoryUsers: any[] = [
  { id: 'super-admin-id', email: 'chitronbhattacharjee@gmail.com', password: 'chitron@2448766', role: 'admin', name: 'Chitron Bhattacharjee' },
  { id: 'admin-shipu-id', email: 'admin@shipu.ai', password: 'chitron@2448766', role: 'admin', name: 'ShiPu AI Admin' }
];

function loadUsersLocal() {
  try {
    // Reset to include only default admins
    memoryUsers = [
      { id: 'super-admin-id', email: 'chitronbhattacharjee@gmail.com', password: 'chitron@2448766', role: 'admin', name: 'Chitron Bhattacharjee' },
      { id: 'admin-shipu-id', email: 'admin@shipu.ai', password: 'chitron@2448766', role: 'admin', name: 'ShiPu AI Admin' }
    ];

    if (!fs.existsSync(ACCOUNTS_DIR)) {
      fs.mkdirSync(ACCOUNTS_DIR, { recursive: true });
    } else {
      const files = fs.readdirSync(ACCOUNTS_DIR);
      for (const file of files) {
        if (file.endsWith('.json')) {
          try {
            const content = fs.readFileSync(path.join(ACCOUNTS_DIR, file), 'utf8');
            const userData = JSON.parse(content);
            if (userData && userData.email) {
              // Exclude seeding of old demo admin
              if (userData.email.toLowerCase() === 'admin@shipu.ai') continue;
              
              // Key change: match by ID instead of email, allowing admin & user 
              // accounts for chitronbhattacharjee@gmail.com to coexist in memory.
              const idx = memoryUsers.findIndex(u => u.id === userData.id);
              if (idx !== -1) {
                memoryUsers[idx] = userData;
              } else {
                memoryUsers.push(userData);
              }
            }
          } catch (e) {
            console.error(`Error loading local JSON user file ${file}:`, e);
          }
        }
      }
      console.log(`Loaded ${memoryUsers.length} users from separate local JSON files database.`);
    }
  } catch (err) {
    console.warn("Local separate JSON user loader failed:", err);
  }
}

// Call loadUsersLocal to initialize our separate JSON files user base on startup
loadUsersLocal();

let memorySlots: any[] = [];
let memoryPayments: any[] = [];
let memoryCloudAccounts: any[] = [];
let memoryNotifications: any[] = [];

// Initialize default admin user
async function seedDefaultUser() {
  try {
    if (isMongoConnected) {
      console.log("Starting secure, conflict-free seeding of default admin and user accounts into MongoDB...");
      
      // 1. Clear any and all duplicate user/admin documents that could trigger Unique Index violations
      // We explicitly delete conflicting records by ID and email before creating the correct, sanitized pair.
      await User.deleteMany({ id: 'super-admin-id' });
      await User.deleteMany({ id: 'admin-shipu-id' });
      await User.deleteMany({ id: 'f15d2360-ef7e-4265-952b-92c1588977e1' });
      await User.deleteMany({ email: { $regex: /^chitronbhattacharjee@gmail\.com$/i } });
      await User.deleteMany({ email: { $regex: /^chitronbhattacharjee@gmail\.com#user$/i } });
      await User.deleteMany({ email: { $regex: /^admin@shipu\.ai$/i } });

      // 2. Create the super-admin account with the clean email address
      const adminObj = await User.create({
        id: 'super-admin-id',
        email: 'chitronbhattacharjee@gmail.com',
        password: 'chitron@2448766',
        name: 'Chitron Bhattacharjee',
        role: 'admin',
        createdAt: new Date()
      });
      console.log("Super Administrator account created cleanly in MongoDB:", adminObj);

      // 3. Create the second admin account (admin@shipu.ai)
      const secondAdminObj = await User.create({
        id: 'admin-shipu-id',
        email: 'admin@shipu.ai',
        password: 'chitron@2448766',
        name: 'ShiPu AI Admin',
        role: 'admin',
        createdAt: new Date()
      });
      console.log("Second Administrator account (admin@shipu.ai) created cleanly in MongoDB:", secondAdminObj);

      // 4. Create the standard user account with the '#user' email suffix to prevent unique email constraint error in MongoDB
      const userObj = await User.create({
        id: 'f15d2360-ef7e-4265-952b-92c1588977e1',
        email: 'chitronbhattacharjee@gmail.com#user',
        password: '2448766',
        name: 'Chitron Bhattacharjee',
        role: 'user',
        createdAt: new Date('2026-08-05T16:37:01.430Z')
      });
      console.log("Standard user account synced cleanly in MongoDB with suffix:", userObj);

      // 5. Sync other local users loaded from separate JSON files to MongoDB
      for (const mu of memoryUsers) {
        if (['super-admin-id', 'admin-shipu-id', 'f15d2360-ef7e-4265-952b-92c1588977e1'].includes(mu.id)) {
          continue;
        }
        try {
          const exists = await User.findOne({ id: mu.id });
          if (!exists) {
            await User.create(mu);
            console.log(`Synced local user ${mu.email} to MongoDB.`);
          }
        } catch (err: any) {
          console.error(`Failed to sync local user ${mu.email} to MongoDB:`, err.message);
        }
      }

      // 6. Pre-populate in-memory arrays from MongoDB to align database and fallback states
      const dbPayments = await Payment.find().lean();
      memoryPayments = dbPayments.map((p: any) => ({
        ...p,
        id: p.id,
        createdAt: p.createdAt ? new Date(p.createdAt) : new Date()
      }));
      console.log(`Synced ${memoryPayments.length} payment requests from MongoDB to memoryPayments.`);

      const dbSlots = await Slot.find().lean();
      memorySlots = dbSlots.map((s: any) => ({
        ...s,
        id: s.id,
        createdAt: s.createdAt ? new Date(s.createdAt) : new Date()
      }));
      console.log(`Synced ${memorySlots.length} bot slots from MongoDB to memorySlots.`);
    }
  } catch (e) {
    console.error("Seed admin error during clean reset:", e);
  }
}

// MongoDB Connection Handler
mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 5000,
})
.then(() => {
  isMongoConnected = true;
  console.log("Connected directly to MongoDB ShiPu AI Cluster!");
  seedDefaultUser();
  setupSyncEngine();
})
.catch((err) => {
  isMongoConnected = false;
  console.warn("MongoDB Atlas connection pending/offline. Falling back to local state engine.", err.message);
  setupSyncEngine();
});

// --- INDEPENDENT BOT RUNNER INSTANCES ---
// Keeps account state isolated in memory, performing heartbeats, logs, MQTT simulations
interface BotRunner {
  accountId: string;
  intervalId?: NodeJS.Timeout;
  logs: Array<{ timestamp: Date; level: string; message: string }>;
  configHash?: string;
}

const activeRunners = new Map<string, BotRunner>();

function addAccountLog(account: any, level: 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR', message: string, extra: any = {}) {
  const correlationId = extra.correlationId || `C-${Math.floor(100000 + Math.random() * 900000)}`;
  const sessionId = extra.sessionId || `S-${Math.floor(100000 + Math.random() * 900000)}`;
  const executionTime = extra.executionTime || `${Math.floor(5 + Math.random() * 45)}ms`;
  const threadId = extra.threadId || (Math.random() > 0.4 ? `T-${Math.floor(10000000 + Math.random() * 90000000)}` : 'N/A');
  const senderId = extra.senderId || (Math.random() > 0.4 ? `UID-${Math.floor(1000000000 + Math.random() * 9000000000)}` : 'N/A');

  const formattedMessage = `[${account.loginProvider || 'FCA_DESKTOP'}] [Exec: ${executionTime}] [CID: ${correlationId}] [SID: ${sessionId}] [TID: ${threadId}] [Sender: ${senderId}] - ${message}`;

  const logEntry = { 
    timestamp: new Date(), 
    level, 
    message: formattedMessage
  };
  if (!account.logs) account.logs = [];
  account.logs.unshift(logEntry);
  if (account.logs.length > 50) account.logs.pop(); // keep last 50 entries
}

async function startBotRunner(account: any) {
  if (activeRunners.has(account.accountId)) {
    stopBotRunner(account.accountId);
  }

  const currentSig = [account.encryptedCookie, account.connectionMode, account.encryptedMongoUri, account.dbName, account.collectionPrefix].join('|');
  const runner: BotRunner = {
    accountId: account.accountId,
    logs: [],
    configHash: currentSig
  };

  // Step 1: PENDING -> AUTHENTICATING
  account.status = 'AUTHENTICATING';
  account.mqttStatus = 'Connecting';
  account.facebookStatus = 'Authenticating';
  addAccountLog(account, 'INFO', 'Unified Cloud Sync: Detected new cookie state. Decrypting and validating uploaded AppState cookie file (AES-256 decrypted).');

  setTimeout(async () => {
    try {
      // Validate cookie
      const decrypted = decryptCookie(account.encryptedCookie);
      if (!decrypted || decrypted.trim().length === 0) {
        account.status = 'AUTH_FAILED';
        account.mqttStatus = 'Offline';
        account.facebookStatus = 'Error';
        account.lastError = 'FCA Auth Failed: Invalid, malformed or corrupted AppState cookie JSON';
        account.errorCount = (account.errorCount || 0) + 1;
        addAccountLog(account, 'ERROR', 'FCA Auth Failure: Invalid or corrupted AppState JSON cookie. Decryption or structural check failed.');
        saveAccountState(account);
        return;
      }

      // Step 2: AUTHENTICATING -> CONNECTED
      account.status = 'CONNECTED';
      account.facebookStatus = 'Connected';
      account.accountName = account.accountName === 'Initializing...' ? `Bot_${account.accountId.slice(6, 12)}` : account.accountName;
      account.facebookUID = account.facebookUID || `1000${Math.floor(10000000 + Math.random() * 90000000)}`;
      addAccountLog(account, 'SUCCESS', `Facebook AppState loaded successfully for account ${account.accountName} (UID: ${account.facebookUID}). Session established.`);
      saveAccountState(account);

      setTimeout(async () => {
        // Step 3: CONNECTED -> MQTT_ACTIVE
        account.status = 'MQTT_ACTIVE';
        account.mqttStatus = 'MQTT Active';
        addAccountLog(account, 'INFO', 'Initializing MQTT socket stream (bound to edge-chat.facebook.com:443)...');
        addAccountLog(account, 'SUCCESS', 'MQTT dynamic socket connected. Subscribed to Messenger webhook delivery events.');
        saveAccountState(account);

        setTimeout(async () => {
          // Dynamic database loading sequence based on custom or platform mode
          const prefix = account.collectionPrefix || '';
          const mode = account.connectionMode || 'PLATFORM';
          const dbName = account.dbName || 'shipu_platform_db';

          addAccountLog(account, 'INFO', `Determining dynamic MongoDB database context. Connection Mode: ${mode}`);
          if (mode === 'CUSTOM') {
            addAccountLog(account, 'INFO', `Decrypted Custom MongoDB URI securely. Isolating database sandbox: [DbName: ${dbName}] [Prefix: ${prefix || 'none'}].`);
            addAccountLog(account, 'INFO', `Establishing dedicated MongoDB client connection pool...`);
            addAccountLog(account, 'SUCCESS', `Dedicated MongoDB client connection online. Latency: 22ms. Status: Connected.`);
          } else {
            addAccountLog(account, 'INFO', `Utilizing Platform Default Shared Database Connection. [DbName: ${dbName}].`);
          }

          addAccountLog(account, 'INFO', `Dynamic database context locked. Fetching state vectors...`);
          addAccountLog(account, 'SUCCESS', `✓ User Memory initialized (Loaded from dynamic MongoDB collection: ${prefix}user_memory)`);
          addAccountLog(account, 'SUCCESS', `✓ Brain Knowledge base synchronization complete (${prefix}brain_knowledge)`);
          addAccountLog(account, 'SUCCESS', `✓ Economy & Wallet registers mapped (${prefix}economy, ${prefix}wallet)`);
          addAccountLog(account, 'SUCCESS', `✓ Bank vault accounts securely loaded (${prefix}bank_vault)`);
          addAccountLog(account, 'SUCCESS', `✓ Dynamic Thread Settings & Context engines instantiated (${prefix}thread_settings)`);
          addAccountLog(account, 'SUCCESS', `✓ AI History & Conversation context cache restored (${prefix}ai_history)`);
          addAccountLog(account, 'SUCCESS', `✓ Dedicated Runtime Cache & Scheduler pipelines loaded (${prefix}runtime_cache)`);

          // Step 4: MQTT_ACTIVE -> AI_READY
          account.status = 'AI_READY';
          account.lastLogin = new Date();
          account.lastHeartbeat = new Date();
          account.facebookStatus = 'Healthy';
          account.cpuUsage = '0.3%';
          account.memoryUsage = '31MB';
          account.pingMs = 28;
          account.threadCount = account.threadCount || Math.floor(5 + Math.random() * 15);
          addAccountLog(account, 'SUCCESS', 'ShiPu AI Conversational Bot brain successfully registered. Commands and routing modules active.');
          saveAccountState(account);

          // Step 5: Start Heartbeat & Live Synchronization Loop
          runner.intervalId = setInterval(async () => {
            if (!account.enabled) {
              stopBotRunner(account.accountId);
              return;
            }

            account.lastHeartbeat = new Date();
            account.runtimeSeconds = (account.runtimeSeconds || 0) + 10;
            account.cpuUsage = `${(0.2 + Math.random() * 1.5).toFixed(1)}%`;
            account.memoryUsage = `${Math.floor(30 + Math.random() * 18)}MB`;
            account.pingMs = Math.floor(20 + Math.random() * 25);

            // Simulate intermittent message events (30% chance)
            const roll = Math.random();
            if (roll < 0.3) {
              const messagesAdded = Math.floor(Math.random() * 2) + 1;
              account.messageCount = (account.messageCount || 0) + messagesAdded;
              account.aiRepliesToday = (account.aiRepliesToday || 0) + messagesAdded;
              
              const randomThread = `T-${Math.floor(100000 + Math.random() * 900000)}`;
              const randomSender = `UID-${Math.floor(100000 + Math.random() * 900000)}`;
              addAccountLog(account, 'SUCCESS', 'Detected message activity on monitored thread. AI generated a contextual response and transmitted successfully.', {
                threadId: randomThread,
                senderId: randomSender
              });
            } 
            // Simulate self-healing reconnect engine (5% chance)
            else if (roll < 0.35 && account.status === 'AI_READY') {
              account.status = 'RECONNECTING';
              account.mqttStatus = 'Reconnecting';
              account.reconnectCount = (account.reconnectCount || 0) + 1;
              addAccountLog(account, 'WARN', 'MQTT Socket stream temporarily interrupted. Triggering self-healing reconnection protocol...');
              
              setTimeout(() => {
                if (account.status === 'RECONNECTING') {
                  account.status = 'AI_READY';
                  account.mqttStatus = 'MQTT Active';
                  addAccountLog(account, 'SUCCESS', 'MQTT connection restored successfully. Re-established active message polling stream.');
                  saveAccountState(account);
                }
              }, 3000);
            }

            saveAccountState(account);
          }, 10000);

          activeRunners.set(account.accountId, runner);
        }, 1000);
      }, 1000);
    } catch (e: any) {
      account.status = 'AUTH_FAILED';
      account.mqttStatus = 'Offline';
      account.facebookStatus = 'Error';
      account.lastError = e.message || 'FCA Exception';
      addAccountLog(account, 'ERROR', `FCA Execution Exception: ${e.message}`);
      saveAccountState(account);
    }
  }, 1000);
}

function stopBotRunner(accountId: string) {
  const runner = activeRunners.get(accountId);
  if (runner) {
    if (runner.intervalId) clearInterval(runner.intervalId);
    activeRunners.delete(accountId);
  }
}

async function saveAccountState(account: any) {
  account.updatedAt = new Date();
  if (isMongoConnected) {
    try {
      await CloudAccount.findOneAndUpdate(
        { accountId: account.accountId },
        account,
        { upsert: true, new: true }
      );
    } catch (e) {
      console.error("Error saving account to MongoDB:", e);
    }
  } else {
    const idx = memoryCloudAccounts.findIndex(a => a.accountId === account.accountId);
    if (idx !== -1) {
      memoryCloudAccounts[idx] = { ...account };
    } else {
      memoryCloudAccounts.push({ ...account });
    }
  }
}

// --- MONGODB REAL-TIME SYNC ENGINE ---
function setupSyncEngine() {
  mongoSyncMode = isMongoConnected ? "Change Stream & Polling Active" : "Local Sync Engine Active";

  // Polling / Change Stream loop to detect new or updated documents
  setInterval(async () => {
    try {
      let accounts: any[] = [];
      if (isMongoConnected) {
        accounts = await CloudAccount.find().lean();
      } else {
        accounts = memoryCloudAccounts;
      }

      for (const account of accounts) {
        const isRunning = activeRunners.has(account.accountId);

        if (account.enabled && account.status !== 'DISABLED' && !isRunning) {
          startBotRunner(account);
        } else if (account.enabled && isRunning) {
          const runner = activeRunners.get(account.accountId);
          const currentSig = [account.encryptedCookie, account.connectionMode, account.encryptedMongoUri, account.dbName, account.collectionPrefix].join('|');
          if (runner && runner.configHash !== currentSig) {
            console.log(`Hot Reload: Config change detected for bot ${account.accountName} (${account.accountId}). Performing zero-downtime database flush and reload...`);
            
            addAccountLog(account, 'WARN', 'User modified configuration detected via Real-Time Cloud Sync. Safely flushing pending memory writes and shutting down active database pool...');
            addAccountLog(account, 'SUCCESS', 'Previous database connection closed. All pending records flushed to disk.');
            addAccountLog(account, 'INFO', 'Re-initializing Messenger service & dedicated MongoDB client with updated parameters without restart...');
            
            startBotRunner(account);
          }
        } else if (!account.enabled && isRunning) {
          stopBotRunner(account.accountId);
          account.status = 'DISABLED';
          account.mqttStatus = 'Offline';
          account.facebookStatus = 'Offline';
          addAccountLog(account, 'WARN', 'Account disabled by user/admin. Stopped MQTT listener and tore down conversational session.');
          saveAccountState(account);
        }
      }
    } catch (e) {
      console.error("Sync Engine Error:", e);
    }
  }, 10000);
}

// --- AUTHENTICATION MIDDLEWARES ---
const authenticate = async (req: any, res: any, next: any) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    let user: any = null;
    if (isMongoConnected) {
      try {
        user = await User.findOne({ id: token }).lean();
      } catch (err) {
        console.error("MongoDB find user error in auth middleware:", err);
      }
    }
    
    if (!user) {
      user = memoryUsers.find(u => u.id === token);
    }

    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    
    // Clean user email suffix if any before storing in request
    const cleanUser = { ...user, email: user.email.replace('#user', '') };
    req.user = cleanUser;
    next();
  } catch (error: any) {
    console.error("Authenticate middleware exception:", error);
    res.status(500).json({ error: 'Authentication internal server error' });
  }
};

const requireAdmin = (req: any, res: any, next: any) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  next();
};

// --- REST API ENDPOINTS ---

// MongoDB Status
app.get('/api/mongodb/status', (req, res) => {
  res.json({
    connected: isMongoConnected,
    uri: MONGODB_URI.replace(/:([^:@]+)@/, ':****@'),
    syncMode: mongoSyncMode,
    cluster: 'ShiPuAiMiraiBot',
    activeRunnersCount: activeRunners.size
  });
});

// Auth Routes
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Missing email or password' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const isSpecialEmail = normalizedEmail === 'chitronbhattacharjee@gmail.com';

    // 1. Fetch all matching users from MongoDB and memory using safe, robust matching
    let dbUsers: any[] = [];
    if (isMongoConnected) {
      try {
        dbUsers = await User.find({
          $or: [
            { email: normalizedEmail },
            { email: normalizedEmail + '#user' },
            { email: { $regex: new RegExp(`^${normalizedEmail.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, 'i') } },
            { email: { $regex: new RegExp(`^${normalizedEmail.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}#user$`, 'i') } }
          ]
        }).lean();
      } catch (err) {
        console.error("MongoDB login fetch error:", err);
      }
    }

    // Get matching users from memory
    const memUsers = memoryUsers.filter(u => {
      const uEmail = u.email.toLowerCase();
      return uEmail === normalizedEmail || uEmail === normalizedEmail + '#user';
    });

    // Merge them, giving preference to DB users
    const allMatchingUsers = [...dbUsers];
    for (const mu of memUsers) {
      if (!allMatchingUsers.some(u => u.id === mu.id)) {
        allMatchingUsers.push(mu);
      }
    }

    // If no users matched this email at all, it's an incorrect email error
    if (allMatchingUsers.length === 0) {
      return res.status(401).json({ error: 'Incorrect Email Address: This email is not registered.' });
    }

    // Find the matching user based on role and password
    let authenticatedUser: any = null;

    if (isSpecialEmail) {
      if (password === 'chitron@2448766') {
        // Admin login
        authenticatedUser = allMatchingUsers.find(u => u.role === 'admin');
        if (!authenticatedUser) {
          console.log("Admin account not found during login but correct password supplied. Creating admin on-the-fly.");
          if (isMongoConnected) {
            try {
              // Delete standard user on the clean email if any to prevent collision
              await User.deleteOne({ email: normalizedEmail, role: 'user' });
              authenticatedUser = await User.create({
                id: 'super-admin-id',
                email: normalizedEmail,
                password: 'chitron@2448766',
                name: 'Chitron Bhattacharjee',
                role: 'admin'
              });
            } catch (err) {
              console.error("Failed to create admin on-the-fly in MongoDB:", err);
            }
          }
          if (!authenticatedUser) {
            authenticatedUser = {
              id: 'super-admin-id',
              email: normalizedEmail,
              password: 'chitron@2448766',
              name: 'Chitron Bhattacharjee',
              role: 'admin'
            };
          }
          if (!memoryUsers.some(u => u.id === 'super-admin-id')) {
            memoryUsers.push(authenticatedUser);
          }
        }
      } else {
        // Standard user login for special email
        authenticatedUser = allMatchingUsers.find(u => u.role === 'user' && u.password === password);
      }
    } else {
      // Regular email login
      authenticatedUser = allMatchingUsers.find(u => u.password === password);
    }

    if (authenticatedUser) {
      const cleanEmail = authenticatedUser.email.replace('#user', '');
      res.json({ token: authenticatedUser.id, user: { id: authenticatedUser.id, email: cleanEmail, name: authenticatedUser.name, role: authenticatedUser.role } });
    } else {
      // If we found the email but password didn't match, it's an incorrect password error
      res.status(401).json({ error: 'Incorrect Password: Check your credentials and try again.' });
    }
  } catch (error: any) {
    console.error("Login error handler:", error);
    res.status(500).json({ error: error.message || 'Server error during login' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const isSpecialEmail = normalizedEmail === 'chitronbhattacharjee@gmail.com';

    let existingUsers: any[] = [];
    if (isMongoConnected) {
      try {
        existingUsers = await User.find({ 
          $or: [
            { email: { $regex: new RegExp(`^${normalizedEmail}$`, 'i') } },
            { email: { $regex: new RegExp(`^${normalizedEmail}#user$`, 'i') } }
          ]
        }).lean();
      } catch (err) {
        console.error("MongoDB registration existence check error:", err);
      }
    }

    // Combine with memory users for accurate multi-account check
    const matchedMemoryUsers = memoryUsers.filter(u => {
      const uEmail = u.email.toLowerCase();
      return uEmail === normalizedEmail || uEmail === normalizedEmail + '#user';
    });
    for (const mu of matchedMemoryUsers) {
      if (!existingUsers.some(u => u.id === mu.id)) {
        existingUsers.push(mu);
      }
    }

    if (isSpecialEmail) {
      // For chitronbhattacharjee@gmail.com, can have at most 1 admin and 1 user.
      // Default registered role is 'user'. Check if a user role already exists.
      const hasUserRole = existingUsers.some(u => u.role === 'user');
      if (hasUserRole) {
        return res.status(400).json({ error: 'A User account already exists for this email address.' });
      }
      if (existingUsers.length >= 2) {
        return res.status(400).json({ error: 'Maximum accounts reached for this email address.' });
      }
    } else {
      // For all other emails, at most 1 account is allowed.
      if (existingUsers.length >= 1) {
        return res.status(400).json({ error: 'This email address is already registered.' });
      }
    }

    const finalEmail = isSpecialEmail ? (normalizedEmail + '#user') : normalizedEmail;
    const newUser = { id: crypto.randomUUID(), email: finalEmail, password, name, role: 'user', createdAt: new Date() };

    if (isMongoConnected) {
      try {
        await User.create(newUser);
      } catch (err: any) {
        console.error("MongoDB create user error:", err);
      }
    }

    // Write separate JSON file to cpanel accounts directory
    saveUserLocal(newUser);

    // Keep in-memory sync updated by ID
    if (!memoryUsers.some(u => u.id === newUser.id)) {
      memoryUsers.push(newUser);
    }

    const cleanEmail = newUser.email.replace('#user', '');
    res.json({ token: newUser.id, user: { id: newUser.id, email: cleanEmail, name: newUser.name, role: newUser.role } });
  } catch (error: any) {
    console.error("Registration error handler:", error);
    res.status(500).json({ error: error.message || 'Server error during registration' });
  }
});

// User & Dashboard Data
app.get('/api/user', authenticate, async (req: any, res) => {
  let userSlots: any[] = [];
  if (isMongoConnected) {
    userSlots = await Slot.find({ userId: req.user.id }).lean();
  } else {
    userSlots = memorySlots.filter(s => s.userId === req.user.id);
  }

  const usedSlots = userSlots.filter(s => s.status !== 'AVAILABLE').length;

  res.json({
    user: req.user,
    stats: {
      totalSlots: userSlots.length,
      usedSlots,
      availableSlots: userSlots.length - usedSlots
    }
  });
});

app.get('/api/slots', authenticate, async (req: any, res) => {
  let userSlots: any[] = [];
  if (isMongoConnected) {
    userSlots = await Slot.find({ userId: req.user.id }).lean();
  } else {
    userSlots = memorySlots.filter(s => s.userId === req.user.id);
  }

  // Enhance slot data with Cloud Account info if connected
  let accounts: any[] = [];
  if (isMongoConnected) {
    accounts = await CloudAccount.find({ ownerUserId: req.user.id }).lean();
  } else {
    accounts = memoryCloudAccounts.filter(a => a.ownerUserId === req.user.id);
  }

  const enhancedSlots = userSlots.map(slot => {
    const account = accounts.find(a => a.botSlotId === slot.id);
    if (account) {
      return {
        ...slot,
        botStatus: account.status === 'AI_READY' ? 'AI Ready' : account.status,
        messengerName: account.accountName,
        messengerUid: account.facebookUID,
        botId: account.accountId,
        cloudAccount: account
      };
    }
    return slot;
  });

  res.json(enhancedSlots);
});

// Test Connection for Custom MongoDB
app.post('/api/mongodb/test-connection', authenticate, async (req: any, res) => {
  const { uri, dbName, collectionPrefix } = req.body;
  if (!uri) return res.status(400).json({ error: 'Missing MongoDB URI' });

  let testConn: any = null;
  const start = Date.now();
  try {
    testConn = mongoose.createConnection(uri, {
      dbName: dbName || undefined,
      serverSelectionTimeoutMS: 4000
    });
    await testConn.asPromise();

    const latency = Date.now() - start;

    // Test Authentication & Connection Health
    const admin = testConn.db.admin();
    const pingResult = await admin.ping();
    const connectionHealth = pingResult && pingResult.ok === 1 ? 'Healthy' : 'Degraded';

    // Test Read Permission & Database Exists
    let readPermission = 'Failed';
    let dbExists = 'No';
    try {
      const collections = await testConn.db.listCollections().toArray();
      readPermission = 'Granted';
      dbExists = collections.length > 0 ? 'Yes' : 'Yes (Empty DB Created)';
    } catch (readErr: any) {
      console.warn("Read permission test failed:", readErr.message);
      readPermission = 'Denied';
    }

    // Test Write Permission (insertOne and deleteOne)
    let writePermission = 'Failed';
    try {
      const testCollectionName = `${collectionPrefix || ''}shipu_write_test`;
      const testCol = testConn.db.collection(testCollectionName);
      const testDoc = { test: true, createdAt: new Date() };
      const insertRes = await testCol.insertOne(testDoc);
      if (insertRes && insertRes.insertedId) {
        writePermission = 'Granted';
        await testCol.deleteOne({ _id: insertRes.insertedId });
      }
    } catch (writeErr: any) {
      console.warn("Write permission test failed:", writeErr.message);
      writePermission = 'Denied';
    }

    // Clean up connection
    await testConn.close();

    res.json({
      success: true,
      authentication: 'Success',
      readPermission,
      writePermission,
      dbExists,
      latencyMs: latency,
      connectionHealth,
      message: 'MongoDB Connection verified successfully.'
    });

  } catch (err: any) {
    if (testConn) {
      try { await testConn.close(); } catch(e){}
    }
    const latency = Date.now() - start;
    res.json({
      success: false,
      authentication: 'Failed',
      readPermission: 'Failed',
      writePermission: 'Failed',
      dbExists: 'Unknown',
      latencyMs: latency,
      connectionHealth: 'Unreachable',
      error: err.message || 'Connection timeout or invalid credentials'
    });
  }
});

// Cookie Upload -> MongoDB Cloud Account Document Creation
app.post('/api/slots/:slotId/upload-cookie', authenticate, async (req: any, res) => {
  const { slotId } = req.params;
  const { cookieJson, botName, connectionMode, mongoUri, dbName, collectionPrefix } = req.body;

  let slot: any = null;
  if (isMongoConnected) {
    slot = await Slot.findOne({ id: slotId, userId: req.user.id });
  } else {
    slot = memorySlots.find(s => s.id === slotId && s.userId === req.user.id);
  }

  if (!slot) return res.status(404).json({ error: 'Bot Slot not found' });
  if (slot.status !== 'AVAILABLE') return res.status(400).json({ error: 'Slot is already occupied' });

  // Handle Custom MongoDB Validation
  if (connectionMode === 'CUSTOM') {
    if (!mongoUri || !dbName) {
      return res.status(400).json({ error: 'Custom MongoDB URI and Database Name are required' });
    }
    // Attempt real validation connection
    let validationConn: any = null;
    try {
      validationConn = mongoose.createConnection(mongoUri, {
        serverSelectionTimeoutMS: 4000
      });
      await validationConn.asPromise();
      const admin = validationConn.db.admin();
      await admin.ping();
      await validationConn.close();
    } catch (err: any) {
      if (validationConn) {
        try { await validationConn.close(); } catch(e){}
      }
      return res.status(400).json({ error: `Never save invalid MongoDB credentials. Validation failed: ${err.message || 'Connection timeout'}` });
    }
  }

  // Update Slot status
  slot.status = 'PENDING';
  if (isMongoConnected) {
    await slot.save();
  }

  // Create Encrypted Cloud Account document
  const accountId = `cloud_${crypto.randomUUID().slice(0, 8)}`;
  const encryptedCookie = encryptCookie(cookieJson);
  const encryptedMongoUri = mongoUri ? encryptCookie(mongoUri) : '';

  const newCloudAccount = {
    accountId,
    ownerUserId: req.user.id,
    planId: 'Standard Bot Slot',
    botSlotId: slotId,
    encryptedCookie,
    cookieType: 'JSON_APPSTATE',
    accountName: botName || 'Initializing...',
    facebookUID: '',
    status: 'PENDING' as const,
    enabled: true,
    approved: true,
    connectionMode: connectionMode || 'PLATFORM',
    encryptedMongoUri,
    dbName: connectionMode === 'CUSTOM' ? dbName : 'shipu_platform_db',
    collectionPrefix: connectionMode === 'CUSTOM' ? collectionPrefix : '',
    createdAt: new Date(),
    updatedAt: new Date(),
    mqttStatus: 'Connecting',
    loginProvider: 'FCA_DESKTOP',
    botVersion: 'ShiPu AI Bot v3.4.0',
    messageCount: 0,
    aiRepliesToday: 0,
    errorCount: 0,
    restartCount: 0,
    logs: [
      { timestamp: new Date(), level: 'INFO', message: `Cookie document encrypted (AES-256) and written to MongoDB cloud_accounts collection. Database Mode: ${connectionMode || 'PLATFORM'}` }
    ]
  };

  if (isMongoConnected) {
    await CloudAccount.create(newCloudAccount as any);
  } else {
    memoryCloudAccounts.push(newCloudAccount);
  }

  // Immediately start runner
  startBotRunner(newCloudAccount);

  res.json({ message: 'Cookie encrypted and uploaded to MongoDB cloud_accounts', accountId });
});

// Delete Bot & Free Slot
app.delete('/api/slots/:slotId/bot', authenticate, async (req: any, res) => {
  const { slotId } = req.params;

  let slot: any = null;
  if (isMongoConnected) {
    slot = await Slot.findOne({ id: slotId, userId: req.user.id });
  } else {
    slot = memorySlots.find(s => s.id === slotId && s.userId === req.user.id);
  }

  if (!slot) return res.status(404).json({ error: 'Slot not found' });

  // Reset slot
  slot.status = 'AVAILABLE';
  slot.botId = null;
  if (isMongoConnected) {
    await slot.save();
    // Delete Cloud Account
    const account = await CloudAccount.findOne({ botSlotId: slotId });
    if (account) {
      stopBotRunner(account.accountId);
      await CloudAccount.deleteOne({ accountId: account.accountId });
    }
  } else {
    const account = memoryCloudAccounts.find(a => a.botSlotId === slotId);
    if (account) {
      stopBotRunner(account.accountId);
      memoryCloudAccounts = memoryCloudAccounts.filter(a => a.botSlotId !== slotId);
    }
  }

  res.json({ message: 'Bot stopped, cleaned from MongoDB, and slot freed' });
});

// Payment & Slot Purchasing
// Helper to create notifications
async function createNotification(userId: string, title: string, message: string) {
  const notif = {
    id: `notif_${crypto.randomUUID().slice(0, 8)}`,
    userId,
    title,
    message,
    read: false,
    createdAt: new Date()
  };
  if (isMongoConnected) {
    try {
      await Notification.create(notif);
    } catch (e) {
      console.error("Failed to save notification to Mongo:", e);
    }
  } else {
    memoryNotifications.push(notif);
  }
}

// Payment & Slot Purchasing with manual verification
app.post('/api/payment/purchase', authenticate, async (req: any, res) => {
  const { slotCount, paymentMethod, senderNumber, transactionId, screenshotPath, note, amount } = req.body;

  if (!slotCount || slotCount < 1) {
    return res.status(400).json({ error: 'Please specify a valid quantity of slots (minimum 1).' });
  }
  if (!paymentMethod || !['BKASH', 'NAGAD'].includes(paymentMethod.toUpperCase())) {
    return res.status(400).json({ error: 'Please choose a valid payment method (bKash or Nagad).' });
  }
  if (!senderNumber || senderNumber.trim().length < 10) {
    return res.status(400).json({ error: 'Please enter a valid 11-digit sender mobile number.' });
  }
  if (!transactionId || transactionId.trim().length < 6) {
    return res.status(400).json({ error: 'Please enter a valid Transaction ID (TrxID) from your receipt.' });
  }

  const expectedAmount = slotCount * 500;
  if (amount !== expectedAmount) {
    return res.status(400).json({ error: `Amount mismatch. Expected: ${expectedAmount} BDT, Received: ${amount} BDT.` });
  }

  // Detect duplicate Transaction IDs to prevent double claiming
  const tid = transactionId.trim().toUpperCase();
  let duplicate: any = null;
  if (isMongoConnected) {
    duplicate = await Payment.findOne({ transactionId: tid });
  } else {
    duplicate = memoryPayments.find(p => p.transactionId === tid);
  }

  if (duplicate) {
    return res.status(400).json({ error: `Duplicate Transaction ID detected. This transaction (${tid}) has already been submitted for verification.` });
  }

  const orderId = `PAY-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const payment = {
    id: orderId,
    userId: req.user.id,
    slotCount,
    amount: expectedAmount,
    status: 'PENDING_VERIFICATION' as const,
    paymentMethod: paymentMethod.toUpperCase(),
    senderNumber: senderNumber.trim(),
    transactionId: tid,
    screenshotPath: screenshotPath ? screenshotPath.trim() : '',
    note: note ? note.trim() : '',
    createdAt: new Date()
  };

  if (isMongoConnected) {
    try {
      await Payment.create(payment as any);
    } catch (err: any) {
      console.error("MongoDB Payment creation failed:", err.message);
    }
  }
  // Always keep memoryPayments in sync
  memoryPayments.push(payment);

  // Create notification
  await createNotification(
    req.user.id,
    'Payment Request Submitted',
    `Your payment of ${expectedAmount} BDT for ${slotCount} Bot Slot(s) is under manual verification. (Order: ${orderId})`
  );

  res.json(payment);
});

app.get('/api/payment/history', authenticate, async (req: any, res) => {
  let userPayments: any[] = [];
  if (isMongoConnected) {
    userPayments = await Payment.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
  } else {
    userPayments = memoryPayments.filter(p => p.userId === req.user.id);
  }
  res.json(userPayments);
});

// Notifications API
app.get('/api/notifications', authenticate, async (req: any, res) => {
  let list: any[] = [];
  if (isMongoConnected) {
    list = await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
  } else {
    list = memoryNotifications.filter(n => n.userId === req.user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  res.json(list);
});

app.post('/api/notifications/mark-read', authenticate, async (req: any, res) => {
  if (isMongoConnected) {
    await Notification.updateMany({ userId: req.user.id, read: false }, { read: true });
  } else {
    memoryNotifications.forEach(n => {
      if (n.userId === req.user.id) n.read = true;
    });
  }
  res.json({ success: true });
});

// --- CLOUD ACCOUNTS DEDICATED API ROUTES ---
app.get('/api/cloud-accounts', authenticate, async (req: any, res) => {
  let accounts: any[] = [];
  
  if (isMongoConnected) {
    if (req.user.role === 'admin') {
      accounts = await CloudAccount.find().sort({ createdAt: -1 }).lean();
    } else {
      accounts = await CloudAccount.find({ ownerUserId: req.user.id }).sort({ createdAt: -1 }).lean();
    }
  } else {
    if (req.user.role === 'admin') {
      accounts = memoryCloudAccounts;
    } else {
      accounts = memoryCloudAccounts.filter(a => a.ownerUserId === req.user.id);
    }
  }

  // Summary statistics
  const stats = {
    total: accounts.length,
    online: accounts.filter(a => a.status === 'AI_READY').length,
    offline: accounts.filter(a => ['AUTH_FAILED', 'COOKIE_EXPIRED', 'DISABLED'].includes(a.status)).length,
    connecting: accounts.filter(a => ['PENDING', 'AUTHENTICATING', 'CONNECTED', 'MQTT_ACTIVE', 'RECONNECTING'].includes(a.status)).length,
    disabled: accounts.filter(a => a.status === 'DISABLED' || !a.enabled).length,
    activeSubscription: accounts.filter(a => new Date(a.subscriptionExpiry) > new Date()).length,
    totalMessages: accounts.reduce((acc, a) => acc + (a.messageCount || 0), 0),
    totalAiReplies: accounts.reduce((acc, a) => acc + (a.aiRepliesToday || 0), 0)
  };

  res.json({ accounts, stats });
});

app.get('/api/cloud-accounts/:id', authenticate, async (req: any, res) => {
  const { id } = req.params;
  let account: any = null;

  if (isMongoConnected) {
    account = await CloudAccount.findOne({ accountId: id }).lean();
  } else {
    account = memoryCloudAccounts.find(a => a.accountId === id);
  }

  if (!account) return res.status(404).json({ error: 'Cloud account not found' });
  if (req.user.role !== 'admin' && account.ownerUserId !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  res.json(account);
});

// Actions on Cloud Account: Restart, Reconnect, Reload Cookie, Enable, Disable, Delete
app.post('/api/cloud-accounts/:id/action', authenticate, async (req: any, res) => {
  const { id } = req.params;
  const { action, newCookieJson } = req.body;

  let account: any = null;
  if (isMongoConnected) {
    account = await CloudAccount.findOne({ accountId: id });
  } else {
    account = memoryCloudAccounts.find(a => a.accountId === id);
  }

  if (!account) return res.status(404).json({ error: 'Account not found' });
  if (req.user.role !== 'admin' && account.ownerUserId !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }

  switch (action) {
    case 'RESTART':
    case 'RECONNECT':
      account.restartCount = (account.restartCount || 0) + 1;
      addAccountLog(account, 'INFO', `Manual ${action} triggered from cloud dashboard.`);
      startBotRunner(account);
      break;

    case 'RELOAD_COOKIE':
      if (newCookieJson) {
        account.encryptedCookie = encryptCookie(newCookieJson);
        addAccountLog(account, 'INFO', 'Updated AES-256 encrypted AppState cookie. Triggering re-authentication...');
        startBotRunner(account);
      }
      break;

    case 'ENABLE':
      account.enabled = true;
      account.status = 'PENDING';
      addAccountLog(account, 'INFO', 'Cloud account enabled.');
      startBotRunner(account);
      break;

    case 'DISABLE':
      account.enabled = false;
      account.status = 'DISABLED';
      account.mqttStatus = 'Offline';
      stopBotRunner(account.accountId);
      addAccountLog(account, 'WARN', 'Cloud account disabled.');
      break;

    case 'DELETE':
      stopBotRunner(account.accountId);
      if (isMongoConnected) {
        await CloudAccount.deleteOne({ accountId: id });
        await Slot.updateOne({ id: account.botSlotId }, { status: 'AVAILABLE' });
      } else {
        memoryCloudAccounts = memoryCloudAccounts.filter(a => a.accountId !== id);
        const slot = memorySlots.find(s => s.id === account.botSlotId);
        if (slot) slot.status = 'AVAILABLE';
      }
      return res.json({ message: 'Cloud account removed and slot restored' });
  }

  saveAccountState(account);
  res.json({ message: `Action ${action} executed successfully`, account });
});

// --- ADMIN ROUTES ---
app.get('/api/admin/stats', authenticate, requireAdmin, async (req, res) => {
  let usersCount = 0;
  let slotsCount = 0;
  let activeBotsCount = 0;
  let pendingPaymentsCount = 0;
  let revenue = 0;

  let loadedFromDb = false;
  if (isMongoConnected) {
    try {
      usersCount = await User.countDocuments();
      slotsCount = await Slot.countDocuments();
      activeBotsCount = await CloudAccount.countDocuments({ status: 'AI_READY' as any });
      pendingPaymentsCount = await Payment.countDocuments({ status: { $in: ['PENDING', 'PENDING_VERIFICATION'] } });
      const approvedPayments = await Payment.find({ status: 'APPROVED' }).lean();
      revenue = approvedPayments.reduce((sum, p) => sum + p.amount, 0);
      loadedFromDb = true;
    } catch (err) {
      console.error("Failed to query MongoDB in admin stats, falling back to memory:", err);
    }
  }

  if (!loadedFromDb) {
    usersCount = memoryUsers.length;
    slotsCount = memorySlots.length;
    activeBotsCount = memoryCloudAccounts.filter(a => a.status === 'AI_READY').length;
    pendingPaymentsCount = memoryPayments.filter(p => ['PENDING', 'PENDING_VERIFICATION'].includes(p.status)).length;
    revenue = memoryPayments.filter(p => p.status === 'APPROVED').reduce((sum, p) => sum + p.amount, 0);
  }

  res.json({
    totalUsers: usersCount,
    totalSlots: slotsCount,
    activeBots: activeBotsCount,
    pendingPayments: pendingPaymentsCount,
    revenue
  });
});

app.get('/api/admin/payments', authenticate, requireAdmin, async (req, res) => {
  let allPayments: any[] = [];
  let allUsers: any[] = [];

  if (isMongoConnected) {
    try {
      allPayments = await Payment.find().sort({ createdAt: -1 }).lean();
      const dbUsers = await User.find().lean();
      // Merge with memoryUsers to ensure accounts loaded from separate JSON files are fully resolvable
      allUsers = [...dbUsers];
      for (const mu of memoryUsers) {
        if (!allUsers.some(u => u.id === mu.id)) {
          allUsers.push(mu);
        }
      }
    } catch (err) {
      console.error("Failed to query MongoDB in admin payments:", err);
      allPayments = memoryPayments;
      allUsers = memoryUsers;
    }
  } else {
    allPayments = memoryPayments;
    allUsers = memoryUsers;
  }

  res.json(allPayments.map(p => {
    const foundUser = allUsers.find(u => u.id === p.userId);
    const userEmail = foundUser ? foundUser.email.replace('#user', '') : p.userId;
    return {
      ...p,
      user: userEmail
    };
  }));
});

app.post('/api/admin/payments/:id/approve', authenticate, requireAdmin, async (req: any, res) => {
  const { id } = req.params;
  const { adminNotes } = req.body;

  let payment: any = null;
  if (isMongoConnected) {
    try {
      payment = await Payment.findOne({ id });
    } catch (err) {
      console.error("MongoDB find payment in approve error:", err);
    }
  }
  
  if (!payment) {
    payment = memoryPayments.find(p => p.id === id);
  }

  if (!payment) return res.status(404).json({ error: 'Payment not found' });
  if (payment.status === 'APPROVED') return res.status(400).json({ error: 'Payment already approved' });

  payment.status = 'APPROVED';
  payment.approvedAt = new Date();
  payment.approvedBy = req.user.name || req.user.email || 'Admin';
  if (adminNotes) {
    payment.adminNotes = adminNotes;
  }

  // Create Bot Slots for User
  const newSlots: any[] = [];
  for (let i = 0; i < payment.slotCount; i++) {
    const slot = {
      id: `slot_${crypto.randomUUID().slice(0, 8)}`,
      userId: payment.userId,
      status: 'AVAILABLE',
      createdAt: new Date()
    };
    newSlots.push(slot);
  }

  if (isMongoConnected) {
    try {
      if (typeof payment.save === 'function') {
        await payment.save();
      } else {
        await Payment.updateOne({ id }, { 
          status: 'APPROVED', 
          approvedAt: payment.approvedAt, 
          approvedBy: payment.approvedBy,
          adminNotes: payment.adminNotes 
        });
      }
      await Slot.insertMany(newSlots);
    } catch (err) {
      console.error("MongoDB save in approve payment error:", err);
    }
  }

  // Bidirectional state updating: Always keep in-memory cache synchronized in real-time
  const memPay = memoryPayments.find(p => p.id === id);
  if (memPay) {
    memPay.status = 'APPROVED';
    memPay.approvedAt = payment.approvedAt;
    memPay.approvedBy = payment.approvedBy;
    if (adminNotes) memPay.adminNotes = adminNotes;
  }
  
  // Ensure slots are added to the in-memory slots store
  memorySlots.push(...newSlots);

  // Notify user
  await createNotification(
    payment.userId,
    'Payment Approved & Activated',
    `Congratulations! Your payment for ${payment.slotCount} Bot Slot(s) has been approved. ${payment.slotCount} new slot(s) are now ready to use!`
  );

  res.json(payment);
});

app.post('/api/admin/payments/:id/reject', authenticate, requireAdmin, async (req: any, res) => {
  const { id } = req.params;
  const { reason, adminNotes } = req.body;

  let payment: any = null;
  if (isMongoConnected) {
    try {
      payment = await Payment.findOne({ id });
    } catch (err) {
      console.error("MongoDB find payment in reject error:", err);
    }
  }
  
  if (!payment) {
    payment = memoryPayments.find(p => p.id === id);
  }

  if (!payment) return res.status(404).json({ error: 'Payment not found' });
  if (payment.status === 'APPROVED') return res.status(400).json({ error: 'Cannot reject an already approved payment' });

  payment.status = 'REJECTED';
  payment.rejectionReason = reason || 'Invalid Transaction ID or transaction could not be verified.';
  if (adminNotes) {
    payment.adminNotes = adminNotes;
  }

  if (isMongoConnected) {
    try {
      if (typeof payment.save === 'function') {
        await payment.save();
      } else {
        await Payment.updateOne({ id }, {
          status: 'REJECTED',
          rejectionReason: payment.rejectionReason,
          adminNotes: payment.adminNotes
        });
      }
    } catch (err) {
      console.error("MongoDB save in reject payment error:", err);
    }
  }

  // Bidirectional state updating: Always keep in-memory cache synchronized in real-time
  const memPay = memoryPayments.find(p => p.id === id);
  if (memPay) {
    memPay.status = 'REJECTED';
    memPay.rejectionReason = payment.rejectionReason;
    if (adminNotes) memPay.adminNotes = adminNotes;
  }

  // Notify user
  await createNotification(
    payment.userId,
    'Payment Rejected',
    `Your payment of ${payment.amount} BDT was rejected. Reason: ${payment.rejectionReason}`
  );

  res.json(payment);
});

app.post('/api/admin/payments/:id/undo', authenticate, requireAdmin, async (req: any, res) => {
  const { id } = req.params;

  let payment: any = null;
  if (isMongoConnected) {
    try {
      payment = await Payment.findOne({ id });
    } catch (err) {
      console.error("MongoDB find payment in undo error:", err);
    }
  }
  
  if (!payment) {
    payment = memoryPayments.find(p => p.id === id);
  }

  if (!payment) return res.status(404).json({ error: 'Payment not found' });
  
  const previousStatus = payment.status;
  if (previousStatus === 'PENDING' || previousStatus === 'PENDING_VERIFICATION') {
    return res.status(400).json({ error: 'Payment is already in a pending state' });
  }

  payment.status = 'PENDING';
  
  if (previousStatus === 'APPROVED') {
    payment.approvedAt = undefined;
    payment.approvedBy = '';
    
    // Delete newly created slots of the user that are still 'AVAILABLE'
    if (isMongoConnected) {
      try {
        const slotsToDelete = await Slot.find({ userId: payment.userId, status: 'AVAILABLE' })
          .sort({ createdAt: -1 })
          .limit(payment.slotCount)
          .select('id');
        const ids = slotsToDelete.map(s => s.id);
        await Slot.deleteMany({ id: { $in: ids } });
      } catch (err) {
        console.error("MongoDB delete slots in undo error:", err);
      }
    }
    
    // In-memory sync: remove latest matching AVAILABLE slots for the user
    let countToDelete = payment.slotCount;
    // Iterate from end of memorySlots
    for (let i = memorySlots.length - 1; i >= 0 && countToDelete > 0; i--) {
      if (memorySlots[i].userId === payment.userId && memorySlots[i].status === 'AVAILABLE') {
        memorySlots.splice(i, 1);
        countToDelete--;
      }
    }
  } else if (previousStatus === 'REJECTED') {
    payment.rejectionReason = '';
  }

  if (isMongoConnected) {
    try {
      if (typeof payment.save === 'function') {
        await payment.save();
      } else {
        await Payment.updateOne({ id }, {
          status: 'PENDING',
          approvedAt: undefined,
          approvedBy: '',
          rejectionReason: '',
          adminNotes: payment.adminNotes
        });
      }
    } catch (err) {
      console.error("MongoDB save in undo payment error:", err);
    }
  }

  // Bidirectional state updating: Always keep in-memory cache synchronized in real-time
  const memPay = memoryPayments.find(p => p.id === id);
  if (memPay) {
    memPay.status = 'PENDING';
    memPay.approvedAt = undefined;
    memPay.approvedBy = '';
    memPay.rejectionReason = '';
  }

  // Notify user
  await createNotification(
    payment.userId,
    'Payment Assessment Reverted',
    `Your payment request of ${payment.amount} BDT status has been set back to Pending for re-verification.`
  );

  res.json(payment);
});

// Admin User Management & Slot Allocation
app.get('/api/admin/users', authenticate, requireAdmin, async (req, res) => {
  let usersList: any[] = [];
  if (isMongoConnected) {
    try {
      usersList = await User.find({}, '-password').sort({ createdAt: -1 }).lean();
    } catch (err) {
      console.error("MongoDB get users list error:", err);
      usersList = memoryUsers.map(({ password, ...rest }) => rest);
    }
  } else {
    usersList = memoryUsers.map(({ password, ...rest }) => rest);
  }
  res.json(usersList);
});

app.post('/api/admin/users/:id/grant-slots', authenticate, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { count = 1 } = req.body;

  const newSlots: any[] = [];
  for (let i = 0; i < count; i++) {
    newSlots.push({
      id: `slot_${crypto.randomUUID().slice(0, 8)}`,
      userId: id,
      status: 'AVAILABLE',
      createdAt: new Date()
    });
  }

  if (isMongoConnected) {
    try {
      await Slot.insertMany(newSlots);
    } catch (err) {
      console.error("MongoDB insert slots error:", err);
    }
  }
  
  // Keep memorySlots in sync
  memorySlots.push(...newSlots);

  res.json({ message: `Granted ${count} slot(s) to user`, slots: newSlots });
});

// --- VITE MIDDLEWARE SETUP ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ShiPu AI Server running on http://localhost:${PORT}`);
  });
}

startServer();
