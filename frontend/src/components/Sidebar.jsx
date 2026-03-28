import React from 'react';
import { Activity, LayoutDashboard, Briefcase, ShieldAlert, AlertTriangle } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Sidebar({ role, onSimulateDelay }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = role === 'ADMIN';

  return (
    <aside className="w-20 md:w-64 border-r border-border bg-surface flex flex-col pt-6 pb-6 shadow-sm z-20 shrink-0">
      <div className="flex items-center gap-3 px-6 mb-8 cursor-pointer" onClick={() => navigate('/')}>
        <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shadow-sm shrink-0">
          <Activity size={18} strokeWidth={2.5}/>
        </div>
        <h1 className="text-[17px] font-bold tracking-tight hidden md:block">AutoFlow AI</h1>
      </div>

      <nav className="flex flex-col px-3 gap-1">
        <button 
          onClick={() => navigate('/')}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${location.pathname === '/' ? 'bg-primary/5 text-primary font-semibold' : 'text-textMuted hover:bg-primary/5 hover:text-primary font-medium'}`}
        >
          <LayoutDashboard size={18} /> <span className="hidden md:block text-sm">Dashboard</span>
        </button>
        <button 
          onClick={() => navigate('/projects')}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${location.pathname === '/projects' ? 'bg-primary/5 text-primary font-semibold' : 'text-textMuted hover:bg-primary/5 hover:text-primary font-medium'}`}
        >
          <Briefcase size={18} /> <span className="hidden md:block text-sm">Projects</span>
        </button>
      </nav>

      {isAdmin && (
        <div className="mt-auto px-3">
          <button onClick={onSimulateDelay} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md border border-border text-textMuted hover:text-danger hover:border-danger/30 hover:bg-danger/5 transition-all text-sm font-semibold shadow-sm">
             <AlertTriangle size={16} /> <span className="hidden md:block">Simulate Escalation</span>
          </button>
        </div>
      )}
    </aside>
  );
}
