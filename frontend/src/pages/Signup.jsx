import React, { useState } from 'react';
import api from '../utils/api';
import { motion } from 'framer-motion';
import { useToast } from '../components/ToastProvider';

export default function Signup() {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'EMPLOYEE' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/signup', formData);
      showToast('Registration completed. Please log in.', 'success');
      window.location.href = '/login';
    } catch (err) {
      setError(err.response?.data?.detail || 'Fleet registration failed.');
      showToast('Registration failed. Please review the form.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4">
      <div className="absolute top-[-10%] right-[-10%] w-[42%] h-[42%] bg-orange-400/22 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[42%] h-[42%] bg-cyan-300/22 blur-[120px] rounded-full" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="glass p-8 md:p-12 w-full max-w-md z-10 border-white/10"
      >
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold font-['Plus_Jakarta_Sans'] text-[#e8f1ff]">Fleet Registry</h1>
          <p className="text-[#9fb3d7] mt-2">Join the autonomous coordination network.</p>
        </div>

        {error && <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg mb-6 text-center">{error}</div>}

        <form onSubmit={handleSignup} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-[#9fb3d7] ml-1">Full Name</label>
            <input 
              type="text" 
              value={formData.name} 
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="bg-[#101f3a] border border-[#36517b] rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-300 transition-all"
              placeholder="Commander Shepherd"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-[#9fb3d7] ml-1">Identity (Email)</label>
            <input 
              type="email" 
              value={formData.email} 
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className="bg-[#101f3a] border border-[#36517b] rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-300 transition-all"
              placeholder="shepherd@normandy.space"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-[#9fb3d7] ml-1">Initial Role</label>
            <select 
              value={formData.role} 
              onChange={(e) => setFormData({...formData, role: e.target.value})}
              className="bg-[#101f3a] border border-[#36517b] rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-300 transition-all appearance-none"
            >
              <option value="EMPLOYEE">Employee Orchestrator</option>
              <option value="ADMIN">System Administrator</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-[#9fb3d7] ml-1">Secure Key</label>
            <input 
              type="password" 
              value={formData.password} 
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              className="bg-[#101f3a] border border-[#36517b] rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-300 transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary mt-4 py-4 text-lg">
            {loading ? 'Processing...' : 'Register Fleet Unit'}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-[#9fb3d7]">
          Already registered? <a href="/login" className="text-cyan-200 hover:underline">Access Registry</a>
        </div>
      </motion.div>
    </div>
  );
}
