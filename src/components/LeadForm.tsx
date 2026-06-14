import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, User, Phone, Briefcase, Plus, AlertCircle } from 'lucide-react';
import { LeadStatus } from '../types';

interface LeadFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (leadData: { 
    name: string; 
    phone: string; 
    businessType: string; 
    status: LeadStatus;
    sellAmount?: number;
    devicePrice?: number;
    targetAmount?: number;
    receivedAmount?: number;
  }) => Promise<void>;
}

export default function LeadForm({ isOpen, onClose, onSubmit }: LeadFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [status, setStatus] = useState<LeadStatus>('Not Reached');
  const [sellAmount, setSellAmount] = useState('');
  const [devicePrice, setDevicePrice] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [receivedAmount, setReceivedAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Form client-side validation
    if (!name.trim()) {
      setErrorMsg("Lead contact Name is required.");
      return;
    }
    if (!phone.trim()) {
      setErrorMsg("Phone number is required.");
      return;
    }
    if (!businessType.trim()) {
      setErrorMsg("Business or industry type label is required.");
      return;
    }

    if (status === 'Sold') {
      if (!sellAmount || isNaN(Number(sellAmount)) || Number(sellAmount) < 0) {
        setErrorMsg("Please enter a valid Sell Amount.");
        return;
      }
      if (!receivedAmount || isNaN(Number(receivedAmount)) || Number(receivedAmount) < 0) {
        setErrorMsg("Please enter a valid Received Amount.");
        return;
      }
      if (!devicePrice || isNaN(Number(devicePrice)) || Number(devicePrice) < 0) {
        setErrorMsg("Please enter a valid Device Price.");
        return;
      }
      if (!targetAmount || isNaN(Number(targetAmount)) || Number(targetAmount) < 0) {
        setErrorMsg("Please enter a valid Target Amount.");
        return;
      }
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        businessType: businessType.trim(),
        status,
        ...(status === 'Sold' ? {
          sellAmount: Number(sellAmount),
          devicePrice: Number(devicePrice),
          targetAmount: Number(targetAmount),
          receivedAmount: Number(receivedAmount),
        } : {})
      });
      // Reset & exit
      setName('');
      setPhone('');
      setBusinessType('');
      setStatus('Not Reached');
      setSellAmount('');
      setDevicePrice('');
      setTargetAmount('');
      setReceivedAmount('');
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "An error occurred while writing to Firestore.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div id="create-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
        {/* Backdrop anim */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-transparent"
        />

        {/* Modal content anim */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-[#0F172A] rounded-2xl shadow-2xl border border-white/10 w-full max-w-lg overflow-hidden relative z-10 text-slate-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4.5 bg-white/5">
            <div>
              <h3 className="font-bold text-white text-base">Create Brand New Lead</h3>
              <p className="text-xs text-slate-400 mt-1">Register a new prospect in the marketing pipeline.</p>
            </div>
            <button
              onClick={onClose}
              className="p-1 px-1.5 py-1 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition duration-150 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
            {errorMsg && (
              <div className="bg-rose-500/15 border border-rose-500/25 text-rose-300 text-xs rounded-xl p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Contact Name *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <User className="h-4.5 w-4.5 text-slate-400" />
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Johnathan Miller"
                  className="w-full text-sm pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white placeholder-slate-455"
                />
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Phone Number *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Phone className="h-4.5 w-4.5 text-slate-400" />
                </span>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +1 (555) 382-9493"
                  className="w-full text-sm pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white font-mono placeholder-slate-455"
                />
              </div>
            </div>

            {/* Business Type */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Business Type / Industry *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Briefcase className="h-4.5 w-4.5 text-slate-400" />
                </span>
                <input
                  type="text"
                  required
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  placeholder="e.g. Retail Logistics, FinTech, SaaS"
                  className="w-full text-sm pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white placeholder-slate-455"
                />
              </div>
            </div>

            {/* Initial Status Selection */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Current Status Dropdown
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LeadStatus)}
                className="w-full text-sm px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white cursor-pointer appearance-none"
                style={{ backgroundImage: `url("data:image/svg+xml;utf8,<svg fill='none' stroke='white' stroke-width='2' viewBox='0 0 24 24' xmlns='http://www.w3.org/2000/svg'><path d='M19 9l-7 7-7-7'></path></svg>")`, backgroundPosition: 'right 16px center', backgroundSize: '16px', backgroundRepeat: 'no-repeat' }}
              >
                <option value="Not Reached" className="bg-[#1E293B] text-slate-200">📞 Not Reached (Default)</option>
                <option value="Hot" className="bg-[#1E293B] text-slate-200">🔥 Hot</option>
                <option value="Warm" className="bg-[#1E293B] text-slate-200">⚡ Warm</option>
                <option value="Cold" className="bg-[#1E293B] text-slate-200">❄️ Cold</option>
                <option value="Fake" className="bg-[#1E293B] text-slate-200">⚠️ Fake</option>
                <option value="Sold" className="bg-[#1E293B] text-slate-200">💰 Sold</option>
              </select>
            </div>

            {/* Conditional Sold Fields */}
            {status === 'Sold' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3.5 border-l-2 border-indigo-500/30 pl-3.5 my-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Sell Amount */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                      Sell Amount (৳) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      placeholder="e.g. 25000"
                      value={sellAmount}
                      onChange={(e) => {
                        setSellAmount(e.target.value);
                        // If receivedAmount is empty or equals the previous sell amount, help user by mirroring it!
                        if (!receivedAmount || receivedAmount === sellAmount) {
                          setReceivedAmount(e.target.value);
                        }
                      }}
                      className="w-full text-xs px-3 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white placeholder-slate-500"
                    />
                  </div>

                  {/* Received Amount */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                      Received Amount (৳) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      placeholder="e.g. 25000"
                      value={receivedAmount}
                      onChange={(e) => setReceivedAmount(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white placeholder-slate-500"
                    />
                  </div>

                  {/* Device Price */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                      Device Price (৳) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      placeholder="e.g. 800"
                      value={devicePrice}
                      onChange={(e) => setDevicePrice(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white placeholder-slate-500"
                    />
                  </div>

                  {/* Target Amount */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                      Target Amount (৳) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      placeholder="e.g. 1500"
                      value={targetAmount}
                      onChange={(e) => setTargetAmount(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white placeholder-slate-500"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Action buttons */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 border border-white/10 rounded-xl text-slate-300 text-sm hover:bg-white/5 hover:text-white font-semibold transition cursor-pointer"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-lg shadow-indigo-500/25 transition duration-150 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Create Lead</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
