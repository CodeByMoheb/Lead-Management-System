import { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, addDoc, doc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { Target, LogOut, RefreshCw, Layers, TrendingUp, Users, CheckCircle, ShieldCheck, Settings as SettingsIcon } from 'lucide-react';
import { auth, db, logout, testConnection, handleFirestoreError, OperationType } from './firebase';
import { Lead, LeadStatus, UserSettings } from './types';
import LoginScreen from './components/LoginScreen';
import LeadTable from './components/LeadTable';
import LeadForm from './components/LeadForm';
import LeadModal from './components/LeadModal';
import SettingsModal from './components/SettingsModal';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(true);
  
  // Modals state
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [settings, setSettings] = useState<UserSettings>({ monthlyTarget: 20000 });

  // 1. Listen for user login state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setCheckingAuth(false);

      if (currentUser) {
        // Run connectivity check on successful auth
        await testConnection();
      } else {
        setLeads([]);
        setLeadsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // 2. Stream all sales leads in real-time when authenticated
  useEffect(() => {
    if (!user) return;

    setLeadsLoading(true);
    setErrorMsg(null);
    const leadsCollectionPath = 'leads';

    // Query sorted by updatedAt (most recently modified at top)
    const q = query(
      collection(db, leadsCollectionPath),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedLeads: Lead[] = [];
        snapshot.forEach((docSnap) => {
          fetchedLeads.push({
            id: docSnap.id,
            ...docSnap.data()
          } as Lead);
        });
        setLeads(fetchedLeads);
        setLeadsLoading(false);
      },
      (error) => {
        console.error(error);
        handleFirestoreError(error, OperationType.LIST, leadsCollectionPath);
        setErrorMsg("Failed to synchronize lead list. Critical Firestore permission error.");
        setLeadsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // 2.5. Stream user settings in real-time
  useEffect(() => {
    if (!user) return;

    const unsubscribe = onSnapshot(
      doc(db, 'settings', user.uid),
      (docSnap) => {
        if (docSnap.exists()) {
          setSettings(docSnap.data() as UserSettings);
        } else {
          setSettings({ monthlyTarget: 20000 });
        }
      },
      (error) => {
        console.error("Settings stream error:", error);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // 3. Keep selected lead details current by syncing with streamed modifications
  useEffect(() => {
    if (!selectedLead) return;
    const currentLead = leads.find(l => l.id === selectedLead.id);
    if (currentLead) {
      setSelectedLead(currentLead);
    }
  }, [leads, selectedLead]);

  // 4. Create new lead handler
  const handleCreateLead = async (leadData: { 
    name: string; 
    phone: string; 
    businessType: string; 
    status: LeadStatus;
    sellAmount?: number;
    devicePrice?: number;
    targetAmount?: number;
    receivedAmount?: number;
  }) => {
    if (!user) return;

    setErrorMsg(null);
    const leadCollectionPath = 'leads';

    const newLead: any = {
      name: leadData.name,
      phone: leadData.phone,
      businessType: leadData.businessType,
      status: leadData.status,
      createdAt: serverTimestamp(),
      createdByUid: user.uid,
      createdByEmail: user.email || 'unknown@marketer.com',
      updatedAt: serverTimestamp(),
      updatedByUid: user.uid,
      updatedByEmail: user.email || 'unknown@marketer.com'
    };

    if (leadData.status === 'Sold') {
      newLead.sellAmount = leadData.sellAmount !== undefined ? Number(leadData.sellAmount) : 0;
      newLead.receivedAmount = leadData.receivedAmount !== undefined ? Number(leadData.receivedAmount) : 0;
      newLead.devicePrice = leadData.devicePrice !== undefined ? Number(leadData.devicePrice) : 0;
      newLead.targetAmount = leadData.targetAmount !== undefined ? Number(leadData.targetAmount) : 0;
    }

    try {
      // 1. Add the lead document
      const docRef = await addDoc(collection(db, leadCollectionPath), newLead);
      
      // 2. Log an initiation remark automatically (Audit history standard)
      const remarksCollectionPath = `leads/${docRef.id}/remarks`;
      await addDoc(collection(db, remarksCollectionPath), {
        text: `Initiated lead registration with status: '${leadData.status}'.`,
        createdAt: serverTimestamp(),
        createdByUid: user.uid,
        createdByEmail: user.email || 'unknown@marketer.com'
      });

    } catch (err: any) {
      console.error(err);
      handleFirestoreError(err, OperationType.CREATE, leadCollectionPath);
      throw new Error(`Permission Denied: Could not create lead record. ${err.message}`);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setSelectedLead(null);
    } catch (err) {
      console.error("Logout error", err);
    }
  };

  // Auth Loading Screen
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#0F172A] text-slate-200 flex flex-col items-center justify-center font-sans relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-[100px] pointer-events-none" />
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-400 mb-3" />
        <p className="text-slate-400 text-sm font-semibold">Authenticating Sales Session...</p>
      </div>
    );
  }

  // Not Logged In Screen
  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-[#0F172A] font-sans text-slate-200 flex flex-col pb-12 relative overflow-hidden">
      {/* Dynamic Background Blurs */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500/15 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Application Bar Header */}
      <header className="bg-white/5 backdrop-blur-xl border-b border-white/10 text-white relative z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-row items-center justify-between gap-3">
          
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="w-8.5 h-8.5 sm:w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Target className="w-4.5 h-4.5 sm:w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm sm:text-base md:text-lg font-bold tracking-tight text-white leading-tight">Lead Management System</h1>
                <span className="bg-emerald-500/10 text-emerald-400 text-[8px] sm:text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-0.5 border border-emerald-500/20 shrink-0">
                  <ShieldCheck className="w-2.5 h-2.5" /> <span className="hidden xs:inline">Locked</span>
                </span>
              </div>
              <p className="hidden xs:block text-[9px] sm:text-[10px] text-slate-400 tracking-wide font-mono mt-0.5 uppercase">
                Sales Pipeline Sync
              </p>
            </div>
          </div>

          {/* Header Action Controls (Grouped neatly on the right) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Quick Settings Action Button */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center justify-center w-8.5 h-8.5 sm:w-10 sm:h-10 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer active:scale-95"
              title="Global Settings"
              id="global-settings-trigger-button"
            >
              <SettingsIcon className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-slate-300 hover:text-indigo-400 transition duration-150" />
            </button>

            {/* User Session Profile Dropdown (Sleek small button in the top right corner) */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-1.5 sm:gap-2 p-1 rounded-full hover:bg-white/5 transition-all cursor-pointer border border-transparent hover:border-white/10 active:scale-95"
                id="user-profile-menu-button"
                aria-label="User profile menu"
              >
              <div className="w-7.5 h-7.5 sm:w-9 sm:h-9 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center font-bold text-xs text-indigo-300 uppercase select-none">
                {user.email ? user.email.charAt(0) : 'U'}
              </div>
              <span className="hidden sm:inline-block text-xs font-semibold text-slate-300 max-w-[120px] truncate pr-1">
                {user.email?.split('@')[0]}
              </span>
              <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${userMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M19 9l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {/* Dropdown Card panel */}
            <AnimatePresence>
              {userMenuOpen && (
                <>
                  {/* Click-away overlay backdrop */}
                  <div 
                    className="fixed inset-0 z-40 cursor-default" 
                    onClick={() => setUserMenuOpen(false)} 
                  />
                  
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 8 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2.5 w-60 bg-[#1E293B] border border-white/10 rounded-2xl shadow-2xl p-4.5 z-50 text-slate-200"
                  >
                    <div className="pb-3 border-b border-white/10">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Authenticated User</span>
                      <p className="text-xs font-mono font-bold text-white truncate max-w-full mt-1" title={user.email || ''}>
                        {user.email}
                      </p>
                      <p className="text-[9px] text-indigo-300 font-bold mt-1 inline-flex items-center gap-1 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                        Marketer Access
                      </p>
                    </div>
                    
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        handleLogout();
                      }}
                      className="w-full mt-3 flex items-center justify-between text-left px-3.5 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-xl font-bold text-sm transition duration-155 cursor-pointer active:scale-[0.98] border border-rose-500/10 hover:border-rose-500/25"
                    >
                      <div className="flex items-center gap-2">
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out Workspace</span>
                      </div>
                      <span className="text-[10px] text-rose-400 font-mono">⌘Q</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>

        </div>
      </header>

      {/* Main Workspace Dashboard Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 mt-8 flex-1 z-10 relative">
        
        {/* Error notification banner */}
        {errorMsg && (
          <div className="mb-6 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm rounded-2xl p-4 flex items-start gap-3">
            <Target className="w-5 h-5 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold">Security Rules Constraint Error</p>
              <p className="text-xs text-rose-300 mt-1">{errorMsg}</p>
            </div>
          </div>
        )}

        {/* Real-time sync loader status */}
        {leadsLoading && leads.length === 0 ? (
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-16 text-center space-y-3.5 flex flex-col items-center justify-center shadow-lg">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-400" />
            <div>
              <p className="text-sm font-semibold text-white">Synchronizing Shared Lead Database</p>
              <p className="text-xs text-slate-400 mt-1">Downloading team updates from live secure Firestore node...</p>
            </div>
          </div>
        ) : (
          <LeadTable
            leads={leads}
            onSelectLead={setSelectedLead}
            onOpenCreateModal={() => setIsCreateOpen(true)}
            settings={settings}
          />
        )}
      </main>

      {/* Footer with Developer credit */}
      <footer className="w-full mt-12 py-6 border-t border-white/10 bg-white/5 backdrop-blur-md text-center z-10 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-medium">© 2026 Lead Management System. All rights reserved.</p>
          <p className="font-medium">
            Developed by <span className="text-indigo-400 font-bold hover:text-indigo-300 transition-colors duration-150">Zidan Ahmed</span>
          </p>
        </div>
      </footer>



      {/* 5. Create Lead Overlay Modal */}
      <LeadForm
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateLead}
      />

      {/* 6. Lead Detail Slide-Over Panel */}
      <LeadModal
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onLeadUpdated={() => {
          // In real-time sync, Firestore auto-updates state, we just log completion
          console.log("Lead successfully updated.");
        }}
      />

      {/* 7. Settings Modal Panel */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        uid={user.uid}
        currentSettings={settings}
      />
    </div>
  );
}
