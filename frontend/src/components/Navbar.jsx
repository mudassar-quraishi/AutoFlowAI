import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Navbar({ user, title = "System Overview" }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <header className="h-16 border-b border-border bg-surface flex items-center justify-between px-8 shrink-0 shadow-sm z-10">
      <div>
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      </div>
      <div className="flex items-center gap-4">
         <span className="flex items-center gap-2 text-sm font-medium text-success bg-success/10 px-3 py-1.5 rounded-full border border-success/20">
           <span className="w-2 h-2 rounded-full bg-success animate-pulse-subtle"></span> System Operational
         </span>
         <div className="group relative">
           <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs uppercase cursor-pointer">
             {user?.name?.substring(0, 2).toUpperCase() || '??'}
           </div>
           <div className="absolute right-0 top-full mt-2 w-48 bg-surface border border-border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
             <div className="p-3 border-b border-border">
               <p className="text-sm font-bold">{user?.name}</p>
               <p className="text-xs text-textMuted">{user?.role}</p>
             </div>
             <button 
               onClick={handleLogout}
               className="w-full text-left p-3 text-sm text-danger hover:bg-danger/5 transition-colors rounded-b-lg"
             >
               Logout
             </button>
           </div>
         </div>
      </div>
    </header>
  );
}
