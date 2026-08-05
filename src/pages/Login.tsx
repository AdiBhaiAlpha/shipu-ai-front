import React, { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchApi } from '../lib/api';
import { useAuthStore } from '../store/auth';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, Mail, Lock, User as UserIcon, ShieldCheck, KeyRound, AlertCircle, ArrowRight } from 'lucide-react';

export function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();
  const setAuth = useAuthStore(state => state.setAuth);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const body = isLogin ? { email, password } : { email, password, name };
      const response = await fetchApi(endpoint, {
        method: 'POST',
        body: JSON.stringify(body)
      });
      
      setAuth(response.user, response.token);
      
      // Super Admin goes straight to the admin control panel
      if (response.user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden select-none font-sans">
      {/* Premium Dynamic Atmospheric Lights */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-15%] w-[60%] h-[60%] rounded-full bg-indigo-500/5 blur-[140px] animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-20%] right-[-15%] w-[60%] h-[60%] rounded-full bg-blue-600/5 blur-[140px] animate-pulse" style={{ animationDuration: '12s' }} />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
        {/* Animated Corporate Emblem */}
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="inline-flex items-center justify-center animate-pulse"
          style={{ animationDuration: '4s' }}
        >
          <img 
            src="https://i.ibb.co/MDNh2XgZ/file-00000000d4e88207afd936bc3a00e18e-preview-rev-1.png" 
            alt="ShiPu AI Emblem" 
            referrerPolicy="no-referrer"
            className="h-16 w-16 object-contain rounded-2xl shadow-[0_0_30px_rgba(99,102,241,0.3)] bg-neutral-900 border border-white/10 p-1"
          />
        </motion.div>

        <motion.h2 
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="mt-6 text-3xl font-bold tracking-tight text-white"
        >
          {isLogin ? 'Sign in to ShiPu AI' : 'Create an Account'}
        </motion.h2>
        
        <motion.p 
          initial={{ y: -5, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="mt-2 text-sm text-neutral-400"
        >
          {isLogin ? 'Access your automated cloud bot orchestrator' : 'Start deploying intelligent Messenger agents'}
        </motion.p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="bg-neutral-900/40 backdrop-blur-xl py-8 px-4 shadow-2xl rounded-2xl sm:px-10 border border-white/5 relative"
        >
          {/* Subtle Security Border Glow */}
          <div className="absolute -inset-px bg-gradient-to-r from-indigo-500/10 to-blue-500/10 rounded-2xl pointer-events-none -z-10" />

          <form className="space-y-5" onSubmit={handleSubmit}>
            <AnimatePresence mode="wait">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-red-500/10 border border-red-500/20 text-red-400 p-3.5 rounded-xl text-xs flex items-start gap-2.5"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
                  <span className="font-medium leading-relaxed">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>
            
            <AnimatePresence mode="popLayout">
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, y: -15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-1.5"
                >
                  <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider">Full Name</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="appearance-none block w-full px-3 py-2.5 pl-10 border border-white/10 rounded-xl bg-black/40 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all duration-200"
                      placeholder="e.g. John Doe"
                    />
                    <UserIcon className="absolute left-3 top-3 h-4 w-4 text-neutral-500" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={`appearance-none block w-full px-3 py-2.5 pl-10 border rounded-xl bg-black/40 text-sm text-white placeholder-neutral-500 focus:outline-none transition-all duration-200 ${
                    error.toLowerCase().includes('email')
                      ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500/50'
                      : 'border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50'
                  }`}
                  placeholder="name@company.com"
                />
                <Mail className="absolute left-3 top-3 h-4 w-4 text-neutral-500" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider">Password</label>
              </div>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={`appearance-none block w-full px-3 py-2.5 pl-10 border rounded-xl bg-black/40 text-sm text-white placeholder-neutral-500 focus:outline-none transition-all duration-200 ${
                    error.toLowerCase().includes('password')
                      ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500/50'
                      : 'border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50'
                  }`}
                  placeholder="••••••••"
                />
                <Lock className="absolute left-3 top-3 h-4 w-4 text-neutral-500" />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl shadow-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 focus:outline-none transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-indigo-500/20 active:scale-[0.98]"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <span>{isLogin ? 'Sign In to Dashboard' : 'Register Account'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Elegant Divider */}
          <div className="mt-6 relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/5" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-neutral-900/80 backdrop-blur-md text-neutral-500 font-medium">Or continue with</span>
            </div>
          </div>

          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors py-1.5 focus:outline-none"
            >
              {isLogin ? "Don't have an enterprise account? Register here" : 'Already registered? Return to sign in'}
            </button>
          </div>

          {/* SSL & Encryption Security Badge */}
          <div className="mt-6 pt-5 border-t border-white/5 flex items-center justify-center gap-2 text-[10px] text-neutral-500 font-medium tracking-wide uppercase">
            <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
            <span>Secured via AES-256 Cloud Encryption</span>
          </div>
        </motion.div>

        {/* Minimal Disclaimer */}
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8 text-center text-xs text-neutral-600 tracking-normal"
        >
          By signing in, you agree to our Terms of Service and Privacy Policy.<br />
          Unauthorized access is strictly monitored and prosecuted.
        </motion.p>
      </div>
    </div>
  );
}
