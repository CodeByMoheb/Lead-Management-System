import React, { useState } from 'react';
import { Search, Filter, Copy, Check, MessageSquare, PhoneCall, ArrowUpDown, ChevronRight, Calendar, X } from 'lucide-react';
import { Lead, LeadStatus, UserSettings } from '../types';

interface LeadTableProps {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
  onOpenCreateModal: () => void;
  settings?: UserSettings;
}

export const STATUS_COLORS: Record<LeadStatus, { bg: string; text: string; border: string; dot: string }> = {
  'Hot': { bg: 'bg-red-500/20', text: 'text-red-300', border: 'border-red-500/30', dot: 'bg-red-400' },
  'Warm': { bg: 'bg-orange-500/20', text: 'text-orange-300', border: 'border-orange-500/30', dot: 'bg-orange-400' },
  'Cold': { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-500/30', dot: 'bg-blue-400' },
  'Not Reached': { bg: 'bg-indigo-500/20', text: 'text-indigo-300', border: 'border-indigo-505/30', dot: 'bg-indigo-400' },
  'Fake': { bg: 'bg-purple-500/20', text: 'text-purple-300', border: 'border-purple-500/30', dot: 'bg-purple-400' },
  'Sold': { bg: 'bg-emerald-500/20', text: 'text-emerald-300', border: 'border-emerald-500/30', dot: 'bg-emerald-400' },
};

export default function LeadTable({ leads, onSelectLead, onOpenCreateModal, settings }: LeadTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'All'>('All');
  const [dateFilter, setDateFilter] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showKPIs, setShowKPIs] = useState(false);
  const [showSearchFilters, setShowSearchFilters] = useState(false);

  // Sorting
  const [sortField, setSortField] = useState<'name' | 'status' | 'updatedAt'>('updatedAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const toggleSort = (field: 'name' | 'status' | 'updatedAt') => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Filter leads
  const filteredLeads = leads.filter(lead => {
    const matchesSearch = lead.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          lead.phone.includes(searchTerm);
    const matchesStatus = statusFilter === 'All' || lead.status === statusFilter;
    
    let matchesDate = true;
    if (dateFilter) {
      if (lead.createdAt) {
        const leadDate = new Date(lead.createdAt.seconds * 1000);
        const year = leadDate.getFullYear();
        const month = String(leadDate.getMonth() + 1).padStart(2, '0');
        const day = String(leadDate.getDate()).padStart(2, '0');
        const formattedLeadDate = `${year}-${month}-${day}`;
        matchesDate = formattedLeadDate === dateFilter;
      } else {
        matchesDate = false;
      }
    }
    
    return matchesSearch && matchesStatus && matchesDate;
  });

  // Sort leads
  const sortedLeads = [...filteredLeads].sort((a, b) => {
    let rawA = a[sortField];
    let rawB = b[sortField];

    // Handle timestamps
    if (sortField === 'updatedAt') {
      const timeA = a.updatedAt?.seconds || 0;
      const timeB = b.updatedAt?.seconds || 0;
      return sortDirection === 'asc' ? timeA - timeB : timeB - timeA;
    }

    const valA = String(rawA).toLowerCase();
    const valB = String(rawB).toLowerCase();
    
    if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
    if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  // KPI calculations
  const totalCount = leads.length;
  const hotCount = leads.filter(l => l.status === 'Hot').length;
  const warmCount = leads.filter(l => l.status === 'Warm').length;
  const pendingCount = leads.filter(l => l.status === 'Not Reached').length;
  const soldCount = leads.filter(l => l.status === 'Sold').length;

  // Monthly Sold analytics (Counting from 11th of current/previous month to 10th of next month)
  const now = new Date();
  let startCycleDate: Date;
  let endCycleDate: Date;

  if (now.getDate() >= 11) {
    startCycleDate = new Date(now.getFullYear(), now.getMonth(), 11, 0, 0, 0, 0);
    endCycleDate = new Date(now.getFullYear(), now.getMonth() + 1, 11, 0, 0, 0, 0);
  } else {
    startCycleDate = new Date(now.getFullYear(), now.getMonth() - 1, 11, 0, 0, 0, 0);
    endCycleDate = new Date(now.getFullYear(), now.getMonth(), 11, 0, 0, 0, 0);
  }

  const formatCycleDate = (d: Date) => {
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const cyclePeriodStr = `${formatCycleDate(startCycleDate)} – ${formatCycleDate(endCycleDate)}`;

  const monthlySoldLeads = leads.filter(l => {
    if (l.status !== 'Sold') return false;
    if (!l.createdAt) return false;
    const leadDate = l.createdAt.seconds ? new Date(l.createdAt.seconds * 1000) : new Date(l.createdAt);
    return leadDate >= startCycleDate && leadDate < endCycleDate;
  });

  const monthlyTarget = settings?.monthlyTarget !== undefined ? settings.monthlyTarget : 100000;
  const totalSaleAmount = monthlySoldLeads.reduce((sum, l) => sum + (l.sellAmount || 0), 0);
  const totalReceive = monthlySoldLeads.reduce((sum, l) => sum + (l.receivedAmount !== undefined ? l.receivedAmount : (l.sellAmount || 0)), 0);
  const totalDue = Math.max(0, totalSaleAmount - totalReceive);
  const targetSaleAmount = monthlySoldLeads.reduce((sum, l) => sum + (l.targetAmount || 0), 0);
  const targetLeftAmount = monthlyTarget - targetSaleAmount;
  const monthlyDevicePrice = monthlySoldLeads.reduce((sum, l) => sum + (l.devicePrice || 0), 0);
  
  const targetProcessPercent = monthlyTarget > 0 ? Math.round((targetSaleAmount / monthlyTarget) * 100) : 0;
  
  // Target report metrics
  const metTargetsCount = monthlySoldLeads.filter(l => (l.sellAmount || 0) >= (l.targetAmount || 0)).length;
  const missedTargetsCount = monthlySoldLeads.length - metTargetsCount;
  const netEarnings = totalSaleAmount - monthlyDevicePrice;

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'No date';
    const date = new Date(timestamp.seconds * 1000);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const getInitials = (email: string) => {
    if (!email) return 'M';
    return email.charAt(0).toUpperCase();
  };

  return (
    <div id="lead-table-panel" className="space-y-6">
      
      {/* 1. Search, Filter & Actions bar (Placed first for instant accessibility) */}
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-3 shadow-xl flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Mobile-only compact Toggle Bar with Filters & elegant static + New Lead button */}
        <div className="sm:hidden flex items-center justify-between gap-2">
          <button
            onClick={() => setShowSearchFilters(!showSearchFilters)}
            className="flex items-center justify-between flex-1 bg-white/5 hover:bg-white/10 border border-white/10 p-2.5 rounded-xl transition duration-150 active:scale-[0.98] text-xs font-bold text-slate-300 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-indigo-400" />
              <span>
                {searchTerm || statusFilter !== 'All' || dateFilter
                  ? 'Active Filters'
                  : 'Search & Filters'}
              </span>
              {(searchTerm || statusFilter !== 'All' || dateFilter) && (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
              )}
            </div>
            <div className="flex items-center gap-1 text-indigo-400">
              <span>{showSearchFilters ? '✕' : '🔍'}</span>
            </div>
          </button>

          <button
            onClick={onOpenCreateModal}
            className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition duration-150 flex items-center gap-1 active:scale-[0.98] shrink-0 cursor-pointer"
          >
            <span>+ New Lead</span>
          </button>
        </div>

        <div className={`${showSearchFilters ? 'grid' : 'hidden sm:grid'} grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 max-w-3xl`}>
          {/* Search container */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Search className="h-3.5 w-3.5 text-slate-400" />
            </span>
            <input
              id="search-input"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or phone..."
              className="w-full text-xs pl-8.5 pr-3 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-white placeholder-slate-400"
            />
          </div>

          {/* Filter Dropdown */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
            </span>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as LeadStatus | 'All')}
              className="w-full text-xs font-semibold pl-8.5 pr-8 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-slate-200 cursor-pointer appearance-none"
              style={{ backgroundImage: `url("data:image/svg+xml;utf8,<svg fill='none' stroke='white' stroke-width='2' viewBox='0 0 24 24' xmlns='http://www.w3.org/2005/svg'><path d='M19 9l-7 7-7-7'></path></svg>")`, backgroundPosition: 'right 12px center', backgroundSize: '16px', backgroundRepeat: 'no-repeat' }}
            >
              <option value="All" className="bg-[#1E293B] text-slate-205 text-slate-200 text-xs">All Statuses</option>
              <option value="Hot" className="bg-[#1E293B] text-slate-200 text-xs">🔥 Hot</option>
              <option value="Warm" className="bg-[#1E293B] text-slate-200 text-xs">⚡ Warm</option>
              <option value="Cold" className="bg-[#1E293B] text-slate-200 text-xs">❄️ Cold</option>
              <option value="Not Reached" className="bg-[#1E293B] text-slate-200 text-xs">📞 Not Reached</option>
              <option value="Fake" className="bg-[#1E293B] text-slate-200 text-xs">⚠️ Fake</option>
              <option value="Sold" className="bg-[#1E293B] text-slate-200 text-xs">💰 Sold</option>
            </select>
          </div>

          {/* Date Filter */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
            </span>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full text-xs font-semibold pl-8.5 pr-8 py-2 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition duration-150 text-slate-200 cursor-pointer"
              style={{ colorScheme: 'dark' }}
              title="Filter by creation date"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="absolute inset-y-0 right-1 px-1.5 flex items-center text-slate-400 hover:text-white transition cursor-pointer"
                title="Clear date filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Action Button (Visible on tablet & desktop, hidden on mobile since it is duplicated in optimal thumb-reach top positions) */}
        <button
          id="btn-add-lead-trigger"
          onClick={onOpenCreateModal}
          className="hidden sm:flex bg-indigo-500 hover:bg-indigo-600 text-white font-semibold text-xs py-2 px-4 rounded-xl transition duration-150 items-center justify-center gap-2 hover:shadow-lg hover:shadow-indigo-500/25 active:scale-[0.98] shrink-0 cursor-pointer"
        >
          <span>+ Create New Lead</span>
        </button>
      </div>

      {/* 2. Compact pipeline status toggle for mobile to save tremendous vertical space */}
      <div className="md:hidden flex justify-between items-center bg-white/5 border border-white/10 rounded-2xl p-3 shadow-md">
        <span className="text-xs font-semibold text-slate-300 flex items-center gap-2 pl-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          {totalCount} Total Pipeline Leads
        </span>
        <button
          onClick={() => setShowKPIs(!showKPIs)}
          className="text-xs font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 rounded-xl active:scale-95 transition cursor-pointer"
        >
          {showKPIs ? 'Hide Statistics 📊' : 'View Statistics 📊'}
        </button>
      </div>

      {/* 3. KPI Section (Collapsible on mobile via toggle, always fully visible on desktop) */}
      <div className={`${showKPIs ? 'grid' : 'hidden md:grid'} grid-cols-2 md:grid-cols-4 gap-3.5 md:gap-4`}>
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4.5 shadow-xl">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Active Leads</p>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl md:text-3xl font-bold text-white">{totalCount}</span>
            <span className="text-xs text-indigo-300">Pipeline</span>
          </div>
        </div>
        
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4.5 shadow-xl">
          <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest font-sans">🔥 Hot Status</p>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl md:text-3xl font-bold text-white">{hotCount}</span>
            <span className="text-xs text-red-300 font-semibold font-mono">
              {totalCount > 0 ? Math.round((hotCount / totalCount) * 100) : 0}% of total
            </span>
          </div>
        </div>

        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4.5 shadow-xl">
          <p className="text-[10px] font-bold text-orange-400 uppercase tracking-widest font-sans">⚡ Warm Status</p>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl md:text-3xl font-bold text-white">{warmCount}</span>
            <span className="text-xs font-semibold font-mono text-orange-300">
              {totalCount > 0 ? Math.round((warmCount / totalCount) * 100) : 0}% of total
            </span>
          </div>
        </div>

        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4.5 shadow-xl">
          <p className="text-[10px] font-bold text-slate-450 text-slate-400 uppercase tracking-widest">📞 Unreached</p>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl md:text-3xl font-bold text-white">{pendingCount}</span>
            <span className="text-xs text-indigo-300">Awaiting contact</span>
          </div>
        </div>
      </div>

      {/* 3.5. Monthly Sales & Target Performance board (Fully responsive structure, toggled with metrics on mobile) */}
      <div className={`${showKPIs ? 'block' : 'hidden md:block'} space-y-4`}>
        <div className="border-t border-white/5 pt-1.5" />
        <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-wider font-mono flex items-center gap-2 px-1">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
          BDT Sales Performance Cycle ({cyclePeriodStr})
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 md:gap-4">
          {/* 1. Total Sale Amount */}
          <div className="bg-white/5 backdrop-blur-md border border-emerald-500/10 rounded-2xl p-4.5 shadow-xl overflow-hidden relative group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition duration-300" />
            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest font-mono">Total Sale Amount</p>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-xl md:text-2xl font-extrabold text-white font-mono">৳{totalSaleAmount.toLocaleString()}</span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
              <span>Margins:</span>
              <span className={`font-mono font-bold ${netEarnings >= 0 ? 'text-emerald-400' : 'text-rose-450'}`}>
                ৳{netEarnings.toLocaleString()}
              </span>
            </div>
          </div>

          {/* 2. Total Receive */}
          <div className="bg-white/5 backdrop-blur-md border border-sky-500/10 rounded-2xl p-4.5 shadow-xl overflow-hidden relative group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition duration-300" />
            <p className="text-[10px] font-bold text-sky-400 uppercase tracking-widest font-mono">Total Receive</p>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-xl md:text-2xl font-extrabold text-white font-mono">৳{totalReceive.toLocaleString()}</span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
              <span>Collected:</span>
              <span className="font-semibold text-sky-400 font-mono">
                {totalSaleAmount > 0 ? Math.round((totalReceive / totalSaleAmount) * 100) : 100}%
              </span>
            </div>
          </div>

          {/* 3. Total Due */}
          <div className="bg-white/5 backdrop-blur-md border border-amber-500/10 rounded-2xl p-4.5 shadow-xl overflow-hidden relative group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition duration-300" />
            <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest font-mono">Total Due</p>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-xl md:text-2xl font-extrabold text-white font-mono">৳{totalDue.toLocaleString()}</span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
              <span>Outstanding:</span>
              <span className="font-semibold text-amber-500 font-mono">
                {totalSaleAmount > 0 ? Math.round((totalDue / totalSaleAmount) * 100) : 0}%
              </span>
            </div>
          </div>

          {/* 4. Target Sale Amount */}
          <div className="bg-white/5 backdrop-blur-md border border-indigo-500/10 rounded-2xl p-4.5 shadow-xl overflow-hidden relative group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition duration-300" />
            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest font-mono">Target Sale Amount</p>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-xl md:text-2xl font-extrabold text-white font-mono">৳{targetSaleAmount.toLocaleString()}</span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
              <span>Achievement:</span>
              <span className="font-semibold text-white font-mono">{targetProcessPercent}%</span>
            </div>
          </div>

          {/* 5. Target Left Amount */}
          <div className="bg-white/5 backdrop-blur-md border border-rose-500/10 rounded-2xl p-4.5 shadow-xl overflow-hidden relative group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition duration-300" />
            <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest font-mono">Target Left Amount</p>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="text-xl md:text-2xl font-extrabold text-white font-mono">
                {targetLeftAmount <= 0 ? '৳0' : `৳${targetLeftAmount.toLocaleString()}`}
              </span>
            </div>
            <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
              {targetLeftAmount <= 0 ? (
                <span className="text-emerald-400 font-bold">Goal Achieved! 🎉</span>
              ) : (
                <>
                  <span>Deficit:</span>
                  <span className="font-semibold text-rose-450 font-mono">৳{targetLeftAmount.toLocaleString()}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 6. Overall Target Progress visual progress bar container */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4.5 shadow-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider font-mono">Overall Target Progress Summary</span>
              {targetProcessPercent >= 100 && (
                <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold px-2 py-0.5 rounded-full font-mono">
                  Monthly Target Met! 🪽
                </span>
              )}
            </div>
            <span className="text-xs font-extrabold text-white font-mono bg-white/5 px-2 py-0.5 rounded border border-white/10">{targetProcessPercent}% Achieved</span>
          </div>
          
          <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden shadow-inner">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                targetProcessPercent >= 100 
                  ? 'bg-emerald-500 shadow-md shadow-emerald-500/40' 
                  : targetProcessPercent >= 50 
                    ? 'bg-yellow-500' 
                    : 'bg-indigo-500'
              }`}
              style={{ width: `${Math.min(targetProcessPercent, 100)}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-2 font-sans pt-0.5">
            <div>
              <span>Current Cycle Hits: </span>
              <span className="font-bold text-white font-mono">৳{targetSaleAmount.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-3">
              <div>
                <span>Device Cost: </span>
                <span className="font-bold text-blue-400 font-mono">৳{monthlyDevicePrice.toLocaleString()}</span>
              </div>
              <div className="w-1.5 h-1.5 bg-slate-600 rounded-full" />
              <div>
                <span>Sales Goal: </span>
                <span className="font-bold text-indigo-400 font-mono">৳{monthlyTarget.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Desktop Leads Table Section (Only rendered on desktop/tablet viewports) */}
      <div className="hidden md:block bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/10 border-b border-white/10 text-slate-400 font-semibold text-[10px] tracking-wider uppercase font-mono">
                <th 
                  className="px-6 py-4 cursor-pointer hover:bg-white/5 hover:text-white transition-colors"
                  onClick={() => toggleSort('name')}
                >
                  <div className="flex items-center gap-1.5">
                    <span>Lead Name & Business</span>
                    <ArrowUpDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  </div>
                </th>
                <th className="px-6 py-4 text-slate-400 header-phone_col">Phone Number</th>
                <th 
                  className="px-6 py-4 cursor-pointer hover:bg-white/5 hover:text-white transition-colors"
                  onClick={() => toggleSort('status')}
                >
                  <div className="flex items-center gap-1.5">
                    <span>Current Status</span>
                    <ArrowUpDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  </div>
                </th>
                <th 
                  className="px-6 py-4 cursor-pointer hover:bg-white/5 hover:text-white transition-colors"
                  onClick={() => toggleSort('updatedAt')}
                >
                  <div className="flex items-center gap-1.5">
                    <span>Last Update</span>
                    <ArrowUpDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  </div>
                </th>
                <th className="px-6 py-4 text-right text-slate-400">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sortedLeads.length > 0 ? (
                sortedLeads.map((lead) => {
                  const statusInfo = STATUS_COLORS[lead.status];
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => onSelectLead(lead)}
                      className="hover:bg-white/5 cursor-pointer transition-colors group text-sm text-slate-200"
                    >
                      {/* Name / Business */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-white group-hover:text-indigo-300 transition-colors">
                            {lead.name}
                          </span>
                          <span className="text-xs text-slate-400 mt-0.5 font-sans flex items-center gap-1">
                            {lead.businessType || 'No industry designated'}
                          </span>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="px-6 py-4 font-mono text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-300 font-medium">{lead.phone}</span>
                          <button
                            onClick={(e) => handleCopy(e, lead.phone, lead.id)}
                            className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white transition cursor-pointer"
                            title="Copy Phone Number"
                          >
                            {copiedId === lead.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${statusInfo.bg} ${statusInfo.text} ${statusInfo.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                          {lead.status}
                        </span>
                      </td>

                      {/* Last updated marketer */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center font-bold text-[10px] text-indigo-200 shrink-0 select-none">
                            {getInitials(lead.updatedByEmail)}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold text-slate-200 truncate max-w-[150px]" title={lead.updatedByEmail}>
                              {lead.updatedByEmail}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono mt-0.5">
                              {formatDate(lead.updatedAt)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Action trigger */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-xs text-indigo-400 font-semibold group-hover:translate-x-[-2px] transition duration-150 flex items-center gap-0.5 animate-pulse">
                            Timeline & Details
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <MessageSquare className="w-8 h-8 text-slate-500" />
                      <p className="text-sm font-semibold">No sales leads found matching criteria.</p>
                      <p className="text-xs text-slate-400">Try adjusting your filters or search criteria, or create a brand new lead.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Mobile Native-feel Card List (Always visible on mobile, completely hidden on desktop/tablet) */}
      <div className="md:hidden space-y-4">
        {sortedLeads.length > 0 ? (
          sortedLeads.map((lead) => {
            const statusInfo = STATUS_COLORS[lead.status];
            return (
              <div
                key={lead.id}
                onClick={() => onSelectLead(lead)}
                className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4 space-y-4 active:bg-white/10 transition duration-150 cursor-pointer relative overflow-hidden shadow-xl"
              >
                {/* Visual indicator bar representing the current pipeline status color */}
                <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${statusInfo.dot}`} />
                
                {/* Row 1: Name, Business & Badge */}
                <div className="flex items-start justify-between gap-3 pl-2.5">
                  <div className="space-y-0.5">
                    <h4 className="font-bold text-white text-base tracking-tight">{lead.name}</h4>
                    <p className="text-xs text-slate-400 font-medium">{lead.businessType || 'No industry designated'}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold uppercase rounded-full border ${statusInfo.bg} ${statusInfo.text} ${statusInfo.border} shrink-0`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                    {lead.status}
                  </span>
                </div>

                {/* Row 2: Phone info & Attribute Log in a grid layout */}
                <div className="pl-2.5 grid grid-cols-2 gap-4 pt-3.5 border-t border-white/10 text-xs">
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono font-bold">Phone Contact</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-white select-all font-semibold">{lead.phone}</span>
                      <button
                        onClick={(e) => handleCopy(e, lead.phone, lead.id)}
                        className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white transition cursor-pointer"
                        title="Copy phone"
                      >
                        {copiedId === lead.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-405 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-1 text-right">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono font-bold">Last Editor</span>
                    <p className="text-slate-300 font-semibold truncate max-w-[140px] ml-auto">{lead.updatedByEmail}</p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">{formatDate(lead.updatedAt)}</p>
                  </div>
                </div>

                {/* Row 3: Quick tap response guide */}
                <div className="pl-2.5 pt-1.5 flex items-center justify-between text-xs text-indigo-400 font-semibold">
                  <span className="text-[10px] text-slate-500 font-mono">ID: {lead.id.substring(0, 8)}...</span>
                  <span className="flex items-center gap-0.5">
                    Review History & Timeline
                    <ChevronRight className="w-4 h-4 text-indigo-400" />
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white/5 backdrop-blur-md border border-white/5 rounded-2xl p-8 text-center text-slate-400 shadow-xl">
            <MessageSquare className="w-8 h-8 text-slate-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-white">No sales leads found matching criteria.</p>
            <p className="text-xs text-slate-400 mt-1">Adjust search terms or tap below to register a prospect.</p>
          </div>
        )}
      </div>


    </div>
  );
}
