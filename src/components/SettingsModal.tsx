import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Settings as SettingsIcon, Save, RefreshCw, AlertCircle } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  uid: string;
  currentSettings: UserSettings;
}

export default function SettingsModal({ isOpen, onClose, uid, currentSettings }: SettingsModalProps) {
  const [monthlyTarget, setMonthlyTarget] = useState(monthlyInput(currentSettings.monthlyTarget));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function monthlyInput(val: number | undefined): string {
    return val !== undefined ? val.toString() : '20000';
  }

  // Update local input state when props change
  useEffect(() => {
    if (isOpen) {
      setMonthlyTarget(monthlyInput(currentSettings.monthlyTarget));
      setErrorMsg(null);
      setSuccess(false);
    }
  }, [isOpen, currentSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;

    const numericTarget = Number(monthlyTarget);
    if (isNaN(numericTarget) || numericTarget < 0) {
      setErrorMsg("Please enter a valid positive number for the monthly target.");
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    setSuccess(false);

    const settingsDocPath = `settings/${uid}`;

    try {
      await setDoc(doc(db, 'settings', uid), {
        monthlyTarget: numericTarget
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err: any) {
      console.error(err);
      handleFirestoreError(err, OperationType.WRITE, settingsDocPath);
      setErrorMsg("Failed to update configurations. Please check Firestore security permissions.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#020617]/80 backdrop-blur-md"
            id="settings-overlay-backdrop"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="bg-[#1E293B] border border-white/10 w-full max-w-md rounded-2xl shadow-2xl p-6 relative z-10 text-slate-100 overflow-hidden"
            id="settings-form-modal"
          >
            {/* Top graphic lines */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <SettingsIcon className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white tracking-tight">Application Settings</h2>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">Performance Controls</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer active:scale-95"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Status alerts */}
            {errorMsg && (
              <div className="mb-4.5 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl p-3 flex items-start gap-2.5">
                <AlertCircle className="w-4.5 h-4.5 text-rose-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {success && (
              <div className="mb-4.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs rounded-xl p-3 flex items-start gap-2.5 font-semibold">
                <span>🎉 Custom settings registered successfully! Syncing board...</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Monthly Sells Target (৳ BDT)
                </label>
                <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                  Set the total sales milestone goal (in Bangladeshi Taka) for the active cycle. The team progress indicators on your KPI dashboard will adapt to this live target, counted from the 11th of the month to the 10th of the next month.
                </p>
                <div className="relative mt-2">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-sm font-bold">৳</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter sales target, e.g. 200000"
                    value={monthlyTarget}
                    onChange={(e) => setMonthlyTarget(e.target.value)}
                    className="w-full text-sm py-3 pl-8 pr-4 bg-slate-900/60 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 font-mono font-bold"
                    required
                  />
                </div>
              </div>

              {/* Extra system placeholders to show future capabilities */}
              <div className="pt-3 border-t border-white/5 space-y-2.5">
                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Inactive Master Locks (Future)</span>
                <div className="flex items-center justify-between p-2.5 bg-white/5 rounded-xl border border-white/5 opacity-50 select-none">
                  <div className="text-[11px]">
                    <p className="font-semibold text-slate-300">Automatic Lead Distribution</p>
                    <p className="text-[9px] text-slate-500">Round-robin assignment logic</p>
                  </div>
                  <div className="w-8 h-4.5 bg-slate-700 rounded-full relative p-0.5">
                    <div className="w-3.5 h-3.5 bg-slate-500 rounded-full" />
                  </div>
                </div>
                <div className="flex items-center justify-between p-2.5 bg-white/5 rounded-xl border border-white/5 opacity-50 select-none">
                  <div className="text-[11px]">
                    <p className="font-semibold text-slate-300">Webhooks Integration</p>
                    <p className="text-[9px] text-slate-500">Notify external Slack channels on Sold events</p>
                  </div>
                  <div className="w-8 h-4.5 bg-slate-700 rounded-full relative p-0.5">
                    <div className="w-3.5 h-3.5 bg-slate-500 rounded-full" />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-white/10 rounded-xl text-slate-300 text-xs font-bold bg-transparent hover:bg-white/5 transition cursor-pointer"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4.5 py-2.5 bg-indigo-500 hover:bg-indigo-600 font-bold text-white rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-500/20 active:scale-95 transition cursor-pointer"
                >
                  {saving ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Target...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
