import React, { useState } from 'react';
import api from '../utils/api';
import { motion } from 'framer-motion';
import { useToast } from '../components/ToastProvider';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('username', email);
      formData.append('password', password);
      
      const response = await api.post('/login', formData);
      const { access_token, user } = response.data;
      
      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(user));
      showToast('Session initialized successfully.', 'success');
      
      window.location.href = '/';
    } catch (err) {
      setError('System Access Denied. Verify credentials.');
      showToast('Login failed. Check your credentials.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4">
      <div className="absolute top-[-10%] left-[-10%] w-[46%] h-[46%] bg-orange-400/25 blur-[130px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[46%] h-[46%] bg-cyan-300/25 blur-[130px] rounded-full" />

      <motion.div 
        initial={{ opacity: 0, y: 18, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="glass p-8 md:p-12 w-full max-w-md z-10 border-white/10"
      >
        <div className="text-center mb-10">
          <div className="inline-block w-12 h-12 bg-gradient-to-br from-orange-500 to-cyan-400 rounded-xl mb-4 glow-primary flex items-center justify-center font-bold text-xl">A</div>
          <h1 className="text-3xl font-bold font-['Plus_Jakarta_Sans'] text-[#e8f1ff]">AutoFlow AI</h1>
          <p className="text-[#9fb3d7] mt-2">Enter the Neon Orchestrator Gateway</p>
        </div>

        {error && <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg mb-6 text-center">{error}</div>}

        <form onSubmit={handleLogin} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-[#9fb3d7] ml-1">Identity (Email)</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              className="bg-[#101f3a] border border-[#36517b] rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-300 transition-all"
              placeholder="name@corp.com"
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs uppercase tracking-widest text-[#9fb3d7] ml-1">Access Key</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              className="bg-[#101f3a] border border-[#36517b] rounded-xl px-4 py-3 focus:outline-none focus:border-cyan-300 transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary mt-4 py-4 text-lg">
            {loading ? 'Initializing...' : 'Initialize Session'}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-[#9fb3d7]">
          Need access? <a href="/signup" className="text-cyan-200 hover:underline">Register Fleet Instance</a>
        </div>
      </motion.div>
    </div>
  );
}
