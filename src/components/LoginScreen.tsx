import { useState } from 'react';
import { motion } from 'motion/react';
import { Target, Users, Shield, ArrowRight, AlertCircle } from 'lucide-react';
import { signInWithGoogle } from '../firebase';

interface LoginScreenProps {
  onLoginStarted?: () => void;
  onLoginError?: (err: Error) => void;
}

export default function LoginScreen({ onLoginStarted, onLoginError }: LoginScreenProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMsg(null);
    if (onLoginStarted) onLoginStarted();

    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error("Sign in error: ", err);
      let message = "Could not complete sign in.";
      if (err.code === 'auth/popup-blocked') {
        message = "Pop-up blocked! Please allow pop-ups for this site in your browser settings to log in.";
      } else if (err.code === 'auth/network-request-failed') {
        message = "Network error. Please check your internet connection.";
      } else if (err.message) {
        message = err.message;
      }
      setErrorMsg(message);
      if (onLoginError) onLoginError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="login-container" className="min-h-screen flex items-center justify-center bg-[#0F172A] relative overflow-hidden font-sans px-4">
      {/* Decorative background elements (Frosted Glass style orbs) */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        id="login-card"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-8 relative z-10"
      >
        <div className="flex flex-col items-center">
          <div className="w-14 h-14 bg-indigo-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 mb-5">
            <Target className="w-7 h-7" />
          </div>
          
          <h1 className="text-2xl font-bold tracking-tight text-white font-sans text-center">
            Lead Management System
          </h1>
          <p className="text-sm text-slate-400 mt-2 text-center max-w-xs">
            A collaborative multi-user platform for sales and marketing teams.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          <div className="bg-white/5 border border-white/5 rounded-xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-semibold text-white">Shared Sales Workspace</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">Marketers collaborate on a central lead pipeline with instant updates.</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-semibold text-white">Automatic Action Audit</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">Every lead interaction and status update is logged with username and time stamps.</p>
              </div>
            </div>
          </div>

          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl p-3 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </motion.div>
          )}

          <button
            id="google-signin-btn"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white font-semibold text-sm py-3.5 px-4 rounded-xl transition duration-200 border border-indigo-400/30 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed group active:scale-[0.98] cursor-pointer"
          >
            {loading ? (
              <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            ) : (
              <>
                {/* Standard Google SVG Icon */}
                <svg className="w-5 h-5 shrink-0 bg-white p-1 rounded-full" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                </svg>
                <span>Continue with Google</span>
                <ArrowRight className="w-4 h-4 text-indigo-200 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
        </div>

        <div className="mt-8 border-t border-white/10 pt-5 text-center">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
            Google AI Studio Sandbox
          </p>
          <p className="text-[10.5px] text-slate-400 mt-1">
            Make sure to sign in with your active account to store leads and interactions.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
