import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { X, Phone, Briefcase, RefreshCw, Send, Calendar, User, MessageCircle, AlertCircle } from 'lucide-react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { Lead, LeadStatus, Remark } from '../types';
import { STATUS_COLORS } from './LeadTable';

interface LeadModalProps {
  lead: Lead | null;
  onClose: () => void;
  onLeadUpdated: () => void;
}

export default function LeadModal({ lead, onClose, onLeadUpdated }: LeadModalProps) {
  const [remarks, setRemarks] = useState<Remark[]>([]);
  const [newRemarkText, setNewRemarkText] = useState('');
  const [remarksLoading, setRemarksLoading] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [savingRemark, setSavingRemark] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Status Sold custom data states
  const [showSoldForm, setShowSoldForm] = useState(false);
  const [soldSellAmount, setSoldSellAmount] = useState('');
  const [soldReceivedAmount, setSoldReceivedAmount] = useState('');
  const [soldDevicePrice, setSoldDevicePrice] = useState('');
  const [soldTargetAmount, setSoldTargetAmount] = useState('');

  // 1. Fetch remarks in real-time whenever the selected lead changes
  useEffect(() => {
    if (!lead) return;

    setErrorMsg(null);
    setRemarksLoading(true);
    const remarksCollectionPath = `leads/${lead.id}/remarks`;

    const q = query(
      collection(db, remarksCollectionPath),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedRemarks: Remark[] = [];
        snapshot.forEach((docSnap) => {
          fetchedRemarks.push({
            id: docSnap.id,
            ...docSnap.data()
          } as Remark);
        });
        setRemarks(fetchedRemarks);
        setRemarksLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, remarksCollectionPath);
        setErrorMsg("Failed to stream interaction remarks. Check security rules.");
        setRemarksLoading(false);
      }
    );

    return () => unsubscribe();
  }, [lead]);

  if (!lead) return null;

  // 2. Submit new timeline remark
  const handleAddRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemarkText.trim() || !auth.currentUser) return;

    setErrorMsg(null);
    setSavingRemark(true);
    
    const remarksCollectionPath = `leads/${lead.id}/remarks`;
    const remarkToAdd = {
      text: newRemarkText.trim(),
      createdAt: serverTimestamp(),
      createdByUid: auth.currentUser.uid,
      createdByEmail: auth.currentUser.email || 'unknown@marketer.com',
    };

    try {
      // 1. Write the new remark to the subcollection
      await addDoc(collection(db, remarksCollectionPath), remarkToAdd);
      
      // 2. Update the parent lead's updatedAt tracking in the exact same flow
      const leadDocRef = doc(db, 'leads', lead.id);
      await updateDoc(leadDocRef, {
        updatedAt: serverTimestamp(),
        updatedByUid: auth.currentUser.uid,
        updatedByEmail: auth.currentUser.email || 'unknown@marketer.com'
      });

      setNewRemarkText('');
      onLeadUpdated(); // Trigger parent refresh
    } catch (err: any) {
      console.error(err);
      handleFirestoreError(err, OperationType.WRITE, remarksCollectionPath);
      setErrorMsg("Failed to save remark. Access Denied.");
    } finally {
      setSavingRemark(false);
    }
  };

  // 3. Update status choice
  const handleStatusChange = async (newStatus: LeadStatus) => {
    if (newStatus === lead.status || !auth.currentUser) return;

    if (newStatus === 'Sold') {
      setSoldSellAmount(lead.sellAmount?.toString() || '');
      setSoldDevicePrice(lead.devicePrice?.toString() || '');
      setSoldTargetAmount(lead.targetAmount?.toString() || '');
      setSoldReceivedAmount(lead.receivedAmount !== undefined ? lead.receivedAmount.toString() : lead.sellAmount?.toString() || '');
      setShowSoldForm(true);
      return;
    }

    // If changing from Sold to something else, remove the sold fields or just let them stay but update status. Let's just update and let them stay so records exist.
    setErrorMsg(null);
    setStatusUpdating(true);
    const leadDocPath = `leads/${lead.id}`;

    try {
      const leadDocRef = doc(db, 'leads', lead.id);
      
      // Update the Lead Status & tracking
      await updateDoc(leadDocRef, {
        status: newStatus,
        updatedAt: serverTimestamp(),
        updatedByUid: auth.currentUser.uid,
        updatedByEmail: auth.currentUser.email || 'unknown@marketer.com'
      });

      // Log a system-generated remark to record the status transition on history!
      const remarksCollectionPath = `leads/${lead.id}/remarks`;
      await addDoc(collection(db, remarksCollectionPath), {
        text: `Updated lead status from '${lead.status}' to '${newStatus}'.`,
        createdAt: serverTimestamp(),
        createdByUid: auth.currentUser.uid,
        createdByEmail: auth.currentUser.email || 'unknown@marketer.com',
      });

      onLeadUpdated(); // Trigger parent refresh
    } catch (err: any) {
      console.error(err);
      handleFirestoreError(err, OperationType.UPDATE, leadDocPath);
      setErrorMsg("Failed to modify lead status. Check permissions.");
    } finally {
      setStatusUpdating(false);
    }
  };

  const confirmSoldStatus = async () => {
    if (!auth.currentUser || !lead) return;
    if (!soldSellAmount || isNaN(Number(soldSellAmount)) || Number(soldSellAmount) < 0) {
      setErrorMsg("Please enter a valid Sell Amount.");
      return;
    }
    if (!soldReceivedAmount || isNaN(Number(soldReceivedAmount)) || Number(soldReceivedAmount) < 0) {
      setErrorMsg("Please enter a valid Received Amount.");
      return;
    }
    if (!soldDevicePrice || isNaN(Number(soldDevicePrice)) || Number(soldDevicePrice) < 0) {
      setErrorMsg("Please enter a valid Device Price.");
      return;
    }
    if (!soldTargetAmount || isNaN(Number(soldTargetAmount)) || Number(soldTargetAmount) < 0) {
      setErrorMsg("Please enter a valid Target Amount.");
      return;
    }

    setErrorMsg(null);
    setStatusUpdating(true);
    const leadDocPath = `leads/${lead.id}`;

    try {
      const leadDocRef = doc(db, 'leads', lead.id);
      await updateDoc(leadDocRef, {
        status: 'Sold',
        sellAmount: Number(soldSellAmount),
        receivedAmount: Number(soldReceivedAmount),
        devicePrice: Number(soldDevicePrice),
        targetAmount: Number(soldTargetAmount),
        updatedAt: serverTimestamp(),
        updatedByUid: auth.currentUser.uid,
        updatedByEmail: auth.currentUser.email || 'unknown@marketer.com'
      });

      const remarksCollectionPath = `leads/${lead.id}/remarks`;
      await addDoc(collection(db, remarksCollectionPath), {
        text: `Updated status to 'Sold'. (Sell Amount: ৳${soldSellAmount} | Received Amount: ৳${soldReceivedAmount} | Device Price: ৳${soldDevicePrice} | Target Amount: ৳${soldTargetAmount}).`,
        createdAt: serverTimestamp(),
        createdByUid: auth.currentUser.uid,
        createdByEmail: auth.currentUser.email || 'unknown@marketer.com'
      });

      setShowSoldForm(false);
      onLeadUpdated();
    } catch (err: any) {
      console.error(err);
      handleFirestoreError(err, OperationType.UPDATE, leadDocPath);
      setErrorMsg("Failed to update status to Sold. Check rules permissions.");
    } finally {
      setStatusUpdating(false);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Just now';
    // Handle either firestore Timestamp object or localDate
    const date = timestamp.seconds ? new Date(timestamp.seconds * 1000) : new Date(timestamp);
    return date.toLocaleDateString([], { 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getInitials = (email: string) => {
    if (!email) return 'M';
    return email.charAt(0).toUpperCase();
  };

  return (
    <AnimatePresence>
      <div id="drawer-overlay" className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-sm">
        {/* Backdrop anim */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-transparent"
        />

        {/* Slider Drawer content */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 220 }}
          className="bg-[#0F172A]/90 backdrop-blur-xl w-full max-w-xl h-full shadow-2xl border-l border-white/10 flex flex-col relative z-10 text-slate-200"
        >
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-start justify-between bg-white/5">
            <div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[lead.status].bg} ${STATUS_COLORS[lead.status].text} ${STATUS_COLORS[lead.status].border} mb-3.5`}>
                <span className={`w-1.5 h-1.5 rounded-full ${STATUS_COLORS[lead.status].dot}`} />
                {lead.status}
              </span>
              <h2 className="text-xl font-bold text-white">{lead.name}</h2>
              <p className="text-xs text-slate-400 mt-1 font-mono">Lead ID: {lead.id}</p>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
            >
              <X className="w-5.5 h-5.5" />
            </button>
          </div>

          {/* Drawer Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {errorMsg && (
              <div className="bg-rose-500/15 border border-rose-500/25 text-rose-300 text-xs rounded-xl p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-450 text-rose-400 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Quick Contact & Details card */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4.5 space-y-3.5">
              <div className="flex items-center gap-3">
                <Phone className="w-4.5 h-4.5 text-slate-400 shrink-0" />
                <div className="flex-1 text-sm font-semibold text-slate-200 font-mono">
                  {lead.phone}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Briefcase className="w-4.5 h-4.5 text-slate-400 shrink-0" />
                <div className="flex-1 text-sm text-slate-200">
                  <span className="font-medium text-slate-400 mr-1">Business:</span>
                  {lead.businessType}
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
                <span className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Origin: {lead.createdByEmail}
                </span>
                <span className="flex items-center gap-1 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {formatDate(lead.createdAt)}
                </span>
              </div>

              {lead.status === 'Sold' && (
                <div className="border-t border-white/15 pt-3.5 mt-3.5 space-y-2.5">
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-2xl shadow-sm">
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono">Sale Amt</span>
                      <span className="text-xs font-bold text-emerald-400 font-mono mt-1 block">৳{lead.sellAmount || 0}</span>
                    </div>
                    <div className="bg-sky-500/10 border border-sky-500/20 p-2.5 rounded-2xl shadow-sm">
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono text-sky-400">Receive</span>
                      <span className="text-xs font-bold text-sky-400 font-mono mt-1 block">
                        ৳{lead.receivedAmount !== undefined ? lead.receivedAmount : (lead.sellAmount || 0)}
                      </span>
                    </div>
                    <div className="bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-2xl shadow-sm">
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono text-amber-400">Due</span>
                      <span className="text-xs font-bold text-amber-400 font-mono mt-1 block">
                        ৳{Math.max(0, (lead.sellAmount || 0) - (lead.receivedAmount !== undefined ? lead.receivedAmount : (lead.sellAmount || 0)))}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-center">
                    <div className="bg-blue-500/10 border border-blue-500/20 p-2 w-full rounded-2xl shadow-sm">
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono">Device Price</span>
                      <span className="text-xs font-bold text-blue-400 font-mono mt-1 block">৳{lead.devicePrice || 0}</span>
                    </div>
                    <div className="bg-indigo-500/10 border border-indigo-500/20 p-2 w-full rounded-2xl shadow-sm">
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono">Target Amt</span>
                      <span className="text-xs font-bold text-indigo-400 font-mono mt-1 block">৳{lead.targetAmount || 0}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Status Change Selector Tabs */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Update Status
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {(['Hot', 'Warm', 'Cold', 'Not Reached', 'Fake', 'Sold'] as LeadStatus[]).map((st) => {
                  const active = lead.status === st;
                  const stInfo = STATUS_COLORS[st];
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={statusUpdating}
                      onClick={() => handleStatusChange(st)}
                      className={`py-2 text-[11.5px] font-bold rounded-xl border transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer disabled:opacity-50 ${
                        active 
                          ? `${stInfo.bg} ${stInfo.text} ${stInfo.border} ring-2 ring-indigo-500/20 scale-[1.03]` 
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${stInfo.dot} ${active ? 'scale-110' : 'opacity-40'}`} />
                      <span>{st}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic inline Sold inputs form inside the slider drawer */}
              {showSoldForm && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-indigo-500/5 border border-indigo-500/20 p-4 rounded-2xl space-y-3 mt-2.5"
                >
                  <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full inline-block" />
                    Enter Sold Details
                  </h4>
                  <div className="grid grid-cols-2 gap-3 pb-1">
                    <div>
                      <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Sell Amt *</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Sell Amt"
                        value={soldSellAmount}
                        onChange={(e) => {
                          setSoldSellAmount(e.target.value);
                          if (!soldReceivedAmount || soldReceivedAmount === soldSellAmount) {
                            setSoldReceivedAmount(e.target.value);
                          }
                        }}
                        className="w-full text-xs p-2.5 bg-slate-900 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-extrabold text-[#38BDF8] uppercase tracking-wider mb-1">Received Amt *</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Received Amt"
                        value={soldReceivedAmount}
                        onChange={(e) => setSoldReceivedAmount(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-900 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Device Price *</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Device Price"
                        value={soldDevicePrice}
                        onChange={(e) => setSoldDevicePrice(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-900 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Target Amt *</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Target Amt"
                        value={soldTargetAmount}
                        onChange={(e) => setSoldTargetAmount(e.target.value)}
                        className="w-full text-xs p-2.5 bg-slate-900 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 text-xs border-t border-white/5 pt-2">
                    <button
                      type="button"
                      disabled={statusUpdating}
                      onClick={() => setShowSoldForm(false)}
                      className="px-3 py-1.5 border border-white/10 rounded-lg text-slate-300 bg-transparent hover:bg-white/5 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={statusUpdating}
                      onClick={confirmSoldStatus}
                      className="px-3.5 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg font-bold shadow-md shadow-indigo-500/25 active:scale-95 transition cursor-pointer"
                    >
                      {statusUpdating ? 'Updating...' : 'Confirm Sold Status 💰'}
                    </button>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Remark Form System */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Log New Remark / Interaction
              </label>
              <form onSubmit={handleAddRemark} className="space-y-2">
                <textarea
                  value={newRemarkText}
                  onChange={(e) => setNewRemarkText(e.target.value)}
                  placeholder="Type a new remark about this call (e.g. 'Customer is interested in premium tier; schedule demo next week')..."
                  rows={3}
                  className="w-full text-sm p-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white placeholder-slate-400 resize-none"
                  required
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingRemark || !newRemarkText.trim()}
                    className="bg-indigo-500 hover:bg-indigo-600 disabled:bg-white/10 text-white disabled:text-slate-500 px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
                  >
                    {savingRemark ? (
                      <span className="w-3.5 h-3.5 border-2 border-slate-400 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Save Remark</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Timeline Log History */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono">
                  Activity Timeline History
                </h4>
                <span className="text-[10px] text-indigo-300 bg-white/5 px-2 py-0.5 rounded-full font-semibold font-mono">
                  {remarks.length} Remarks
                </span>
              </div>

              {remarksLoading ? (
                <div className="py-8 text-center text-slate-400 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                  <span className="text-xs font-medium">Fetching historical remarks...</span>
                </div>
              ) : remarks.length > 0 ? (
                <div className="relative pl-4 space-y-4 border-l border-white/10 mt-2 ml-1 pb-4">
                  {remarks.map((rm) => {
                    const isSystemLog = rm.text.startsWith('Updated lead status from') || rm.text.startsWith('Initiated lead registration');
                    return (
                      <div key={rm.id} className="relative group/timeline text-sm">
                        {/* Timeline point indicator */}
                        <div className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border-2 ${
                          isSystemLog 
                            ? 'bg-slate-800 border-indigo-500/40' 
                            : 'bg-[#0F172A] border-slate-400 group-hover/timeline:border-indigo-505 transition'
                        }`} />

                        <div className={`rounded-xl p-3 border ${
                          isSystemLog 
                            ? 'bg-white/5 border-white/5 text-slate-400 text-xs italic' 
                            : 'bg-white/5 border-white/10 text-slate-200 shadow-xl'
                        }`}>
                          <div className="flex items-center justify-between text-[11px] text-slate-400 font-sans gap-2 mb-1.5 border-b border-white/5 pb-1">
                            {/* Author tag */}
                            <span className="font-semibold text-indigo-300 truncate max-w-[200px]" title={rm.createdByEmail}>
                              {rm.createdByEmail}
                            </span>
                            {/* Date timestamp */}
                            <span className="font-mono bg-white/5 text-[10px] text-slate-400 px-1.5 py-0.5 rounded border border-white/5 shrink-0">
                              {formatDate(rm.createdAt)}
                            </span>
                          </div>
                          
                          <p className="whitespace-pre-line text-sm break-words leading-relaxed">
                            {rm.text}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white/5 rounded-xl p-6 text-center border border-dashed border-white/10">
                  <MessageCircle className="w-6 h-6 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-400 font-medium mt-1.5">No comments or interaction logged yet.</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Use the box above to write your first interaction remark.</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
