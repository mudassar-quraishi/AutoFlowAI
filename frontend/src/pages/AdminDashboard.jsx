import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '../components/ToastProvider';
import { AdminDashboardSkeleton } from '../components/SkeletonBlocks';
import EmptyState from '../components/EmptyState';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('home');
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [audit, setAudit] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [meetingTranscript, setMeetingTranscript] = useState('');
  const [meetingBusy, setMeetingBusy] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'EMPLOYEE' });
  const [errorMsg, setErrorMsg] = useState('');
  const { showToast } = useToast();

  const fetchData = async () => {
    try {
      const [sRes, tRes, uRes, aRes, auditRes] = await Promise.all([
        api.get('/stats'),
        api.get('/tasks'),
        api.get('/users'),
        api.get('/tasks/approvals'),
        api.get('/audit')
      ]);
      setStats(sRes.data);
      setTasks(tRes.data);
      setUsers(uRes.data);
      setApprovals(aRes.data);
      setAudit(auditRes.data.slice(0, 12));
      setErrorMsg('');
    } catch (err) {
      console.error("Fetch Data Error", err);
      setErrorMsg('Failed to sync command center with server data.');
      showToast('Dashboard sync failed. Retrying soon.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const approveTask = async (id) => {
    await api.post(`/tasks/${id}/approve`);
    showToast('Task approved and routed back to queue.', 'success');
    fetchData();
  };

  const rejectTask = async (id) => {
    await api.post(`/tasks/${id}/reject`);
    showToast('Task rejected and removed from approvals.', 'info');
    fetchData();
  };

  const deleteUser = async (id) => {
    if (window.confirm("Are you sure you want to remove this employee?")) {
      await api.delete(`/users/${id}`);
      showToast('Employee removed successfully.', 'success');
      fetchData();
    }
  };

  const addUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', userForm);
      setShowUserModal(false);
      setUserForm({ name: '', email: '', password: '', role: 'EMPLOYEE' });
      showToast('Employee profile created.', 'success');
      fetchData();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Unable to create employee profile.');
      showToast('Could not create employee profile.', 'error');
    }
  };

  const submitMeeting = async (e) => {
    e.preventDefault();
    if (!meetingTranscript.trim()) {
      setErrorMsg('Meeting transcript cannot be empty.');
      showToast('Transcript is empty.', 'error');
      return;
    }
    setMeetingBusy(true);
    try {
      await api.post('/meetings', { transcript: meetingTranscript });
      setMeetingTranscript('');
      setErrorMsg('');
      showToast('Transcript sent to agent pipeline.', 'success');
      setTimeout(fetchData, 1200);
    } catch (err) {
      setErrorMsg('Failed to dispatch transcript to agent pipeline.');
      showToast('Transcript dispatch failed.', 'error');
    } finally {
      setMeetingBusy(false);
    }
  };

  const statusColor = (status) => {
    if (status === 'done') return 'text-emerald-300';
    if (status === 'escalated' || status === 'delayed') return 'text-rose-300';
    if (status === 'approval_required') return 'text-amber-200';
    return 'text-cyan-200';
  };

  const menuItems = [
    { id: 'home', label: 'Command Center', icon: '⚡' },
    { id: 'tasks', label: 'Task Oversight', icon: '📋' },
    { id: 'team', label: 'Team Matrix', icon: '👥' },
    { id: 'health', label: 'System Pulse', icon: '🩺' },
  ];

  if (loading) return <AdminDashboardSkeleton />;

  return (
    <div className="relative z-10 flex min-h-screen text-[#e8f1ff]">
      {/* Sidebar */}
      <aside className="w-72 glass m-4 mr-0 p-6 flex flex-col gap-8">
        <div className="text-2xl font-bold flex items-center gap-2">
          <span className="w-8 h-8 bg-primary-container rounded-lg flex items-center justify-center text-sm glow-primary">A</span>
          AutoFlow <span className="text-[#34d5ff]">Control</span>
        </div>
        
        <nav className="flex flex-col gap-2">
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === item.id ? 'bg-gradient-to-r from-orange-500 to-cyan-500 text-white shadow-lg shadow-cyan-500/20' : 'hover:bg-white/10 text-[#b9c8e8]'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-outline/20">
          <button onClick={() => setShowUserModal(true)} className="btn-primary w-full mb-3">+ Add Employee</button>
          <button 
            onClick={() => { localStorage.clear(); window.location.href = '/login'; }}
            className="w-full px-4 py-2 hover:bg-red-500/10 text-red-300 rounded-lg text-left text-sm"
          >
            🚪 Log Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="absolute inset-0 ambient-layer" />
        {errorMsg && (
          <div className="glass border border-rose-400/30 text-rose-100 px-4 py-3 mb-6 fade-rise">
            {errorMsg}
          </div>
        )}
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col gap-8"
            >
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="section-title mb-1">Neon Command Deck</h1>
                  <p className="text-[#a8bad8]">Orchestrating {stats?.active_workflows} active autonomous workflows in real-time.</p>
                </div>
                <div className="glass-pill text-cyan-100 border-cyan-300/20 flex items-center gap-2">
                  <span className="status-dot live" /> Live Telemetry Active
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                {[
                  { label: 'Total Tasks', value: stats?.total_tasks ?? 0, trend: 'Unified queue', color: '#ffd166' },
                  { label: 'Avg Confidence', value: Math.round((stats?.avg_confidence || 0) * 100) + '%', trend: 'Extraction quality', color: '#34d5ff' },
                  { label: 'System Health', value: `${stats?.system_health ?? 0}%`, trend: 'Stability score', color: '#34d399' },
                  { label: 'Needs Approval', value: stats?.needs_approval ?? 0, trend: 'Manager review', color: '#fbbf24' }
                ].map((s, i) => (
                  <div key={i} className="glass p-6 group metric-card hover:border-cyan-300/30 transition-colors fade-rise" style={{ animationDelay: `${i * 90}ms` }}>
                    <div className="text-sm text-[#9eb4d8] mb-2">{s.label}</div>
                    <div className="text-3xl font-bold mb-2" style={{ color: s.color }}>{s.value}</div>
                    <div className="text-xs text-cyan-100/75 uppercase tracking-wider">{s.trend}</div>
                  </div>
                ))}
              </div>

              {/* Recent Activity */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                <div className="xl:col-span-2 glass p-8">
                  <h2 className="text-xl font-bold mb-6">Recent Workflow Stream</h2>
                  <div className="flex flex-col gap-4">
                    {tasks.length === 0 && (
                      <EmptyState title="No Tasks Yet" description="Send a meeting transcript to trigger autonomous extraction and routing." glyph="⌁" />
                    )}
                    {tasks.slice(0, 5).map(task => (
                      <div key={task.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl hover:bg-white/10 transition-all border border-transparent hover:border-cyan-300/30">
                        <div className="flex items-center gap-4">
                          <div className={`w-2 h-2 rounded-full ${task.status === 'done' ? 'bg-emerald-400' : 'bg-cyan-300 animate-pulse'}`} />
                          <div>
                            <div className="font-semibold">{task.title}</div>
                            <div className="text-xs text-[#9eb4d8]">Assigned to: {task.owner || 'Unassigned'}</div>
                          </div>
                        </div>
                        <div className={`text-xs glass-pill bg-white/5 border-white/10 uppercase tracking-widest ${statusColor(task.status)}`}>{task.status}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass p-8">
                  <h2 className="text-xl font-bold mb-6">Team Load Balance</h2>
                  <div className="flex flex-col gap-6">
                    {stats?.employee_load?.length === 0 && (
                      <EmptyState title="No Team Data" description="Employee workload metrics will appear after team members are active." glyph="◎" />
                    )}
                    {stats?.employee_load?.map((emp, i) => (
                      <div key={i} className="flex flex-col gap-2">
                        <div className="flex justify-between text-sm">
                          <span>{emp.name}</span>
                          <span className="text-[#9eb4d8]">{emp.tasks} active</span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.max(8, (emp.tasks / Math.max(stats.total_tasks || 1, 1)) * 100)}%` }}
                            className="h-full bg-cyan-300 glow-cyan"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="glass p-8">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold">Launch New Agent Pipeline</h2>
                  <span className="glass-pill text-amber-100 border-amber-200/30 flex items-center gap-2"><span className="status-dot warn" /> Meeting Ingestion</span>
                </div>
                <form onSubmit={submitMeeting} className="flex flex-col gap-4">
                  <textarea
                    value={meetingTranscript}
                    onChange={(e) => setMeetingTranscript(e.target.value)}
                    rows={5}
                    placeholder="Paste meeting transcript. Tasks, owners, priorities, and deadlines will be extracted automatically."
                    className="w-full bg-[#101f3a] border border-[#36517b] rounded-xl p-4 text-sm text-[#e8f1ff] focus:outline-none focus:border-cyan-300"
                  />
                  <div className="flex justify-end">
                    <button className="btn-primary" disabled={meetingBusy}>
                      {meetingBusy ? 'Dispatching...' : 'Process Transcript'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {activeTab === 'tasks' && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="flex flex-col gap-8"
            >
              <h1 className="section-title">Task Oversight</h1>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="glass p-6">
                  <h2 className="text-lg font-bold mb-4">Requires Human Approval</h2>
                  <div className="flex flex-col gap-3">
                    {approvals.length === 0 && (
                      <EmptyState title="Approval Queue Is Clear" description="High-priority or low-confidence tasks will appear here for review." glyph="✓" />
                    )}
                    {approvals.map((task) => (
                      <div key={task.id} className="surface-highlight p-4 flex justify-between items-start gap-4">
                        <div>
                          <div className="font-semibold">{task.title}</div>
                          <div className="text-xs text-[#9eb4d8] mt-1">Owner: {task.owner || 'Unassigned'} • Priority: {task.priority}</div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => approveTask(task.id)} className="btn-primary text-sm px-3 py-2">Approve</button>
                          <button onClick={() => rejectTask(task.id)} className="btn-ghost text-sm px-3 py-2 text-rose-200 border-rose-300/40">Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="glass p-6">
                  <h2 className="text-lg font-bold mb-4">Autonomous Audit Feed</h2>
                  <div className="flex flex-col gap-3 max-h-[460px] overflow-y-auto pr-1">
                    {audit.length === 0 && (
                      <EmptyState title="Audit Feed Is Empty" description="Agent activity logs will stream here as workflows progress." glyph="◔" />
                    )}
                    {audit.map((row) => (
                      <div key={row.id} className="surface-highlight p-4">
                        <div className="text-sm font-semibold text-cyan-100">{row.event_type}</div>
                        <div className="text-xs text-[#89a6ce] mt-1">{row.agent_name}</div>
                        <div className="text-sm text-[#d8e7ff] mt-2">{row.details}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'team' && (
            <motion.div 
              key="team"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col gap-8"
            >
              <div className="flex justify-between items-center">
                <h1 className="section-title">Team Intelligence Matrix</h1>
                <button className="btn-primary" onClick={() => setShowUserModal(true)}>Add New Employee</button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {users.map(user => (
                  <div key={user.id} className="glass p-6 flex flex-col gap-4 group">
                    <div className="flex justify-between items-start">
                      <div className="flex gap-4">
                        <div className="w-12 h-12 rounded-full bg-cyan-200/10 flex items-center justify-center text-xl">👤</div>
                        <div>
                          <div className="text-xl font-bold">{user.name}</div>
                          <div className="text-sm text-cyan-200">{user.role}</div>
                        </div>
                      </div>
                      <button onClick={() => deleteUser(user.id)} className="text-red-500 hover:bg-red-500/10 p-2 rounded-lg transition-colors">🗑️</button>
                    </div>
                    <div className="text-sm text-[#9eb4d8]">{user.email}</div>
                    <div className="mt-4 pt-4 border-t border-outline/10 flex justify-between items-center text-xs">
                      <div className="uppercase tracking-widest text-[#9eb4d8]">Autonomous Sync Active</div>
                      <div className="glass-pill text-xs">View Workload</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'health' && (
            <motion.div
              key="health"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="flex flex-col gap-8"
            >
              <h1 className="section-title">System Pulse</h1>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass p-7 grid-soft">
                  <h2 className="text-lg font-bold mb-4">Core Metrics</h2>
                  <div className="space-y-4 text-sm">
                    <div className="surface-highlight p-4 flex justify-between"><span>Total Tasks</span><span className="font-semibold">{stats?.total_tasks ?? 0}</span></div>
                    <div className="surface-highlight p-4 flex justify-between"><span>Critical Tasks</span><span className="font-semibold text-rose-200">{stats?.critical_tasks ?? 0}</span></div>
                    <div className="surface-highlight p-4 flex justify-between"><span>Needs Approval</span><span className="font-semibold text-amber-200">{stats?.needs_approval ?? 0}</span></div>
                    <div className="surface-highlight p-4 flex justify-between"><span>Avg Confidence</span><span className="font-semibold text-cyan-200">{Math.round((stats?.avg_confidence || 0) * 100)}%</span></div>
                  </div>
                </div>
                <div className="glass p-7">
                  <h2 className="text-lg font-bold mb-4">Task State Distribution</h2>
                  <div className="space-y-3">
                    {['todo', 'in_progress', 'approval_required', 'delayed', 'escalated', 'done'].map((state) => {
                      const count = tasks.filter(t => t.status === state).length;
                      const width = Math.max(4, (count / Math.max(tasks.length, 1)) * 100);
                      return (
                        <div key={state}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="uppercase tracking-wider text-[#9eb4d8]">{state.replace('_', ' ')}</span>
                            <span>{count}</span>
                          </div>
                          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${width}%` }} className="h-full bg-gradient-to-r from-orange-400 via-amber-300 to-cyan-300" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {showUserModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowUserModal(false)}
          >
            <motion.form
              initial={{ scale: 0.94, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={addUser}
              className="glass w-full max-w-lg p-7 flex flex-col gap-4"
            >
              <h2 className="text-2xl font-bold">Add Employee</h2>
              <input value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} placeholder="Full name" className="bg-[#101f3a] border border-[#36517b] rounded-xl p-3 focus:outline-none focus:border-cyan-300" required />
              <input value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} placeholder="Email" type="email" className="bg-[#101f3a] border border-[#36517b] rounded-xl p-3 focus:outline-none focus:border-cyan-300" required />
              <input value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} placeholder="Temporary password" type="password" className="bg-[#101f3a] border border-[#36517b] rounded-xl p-3 focus:outline-none focus:border-cyan-300" required />
              <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="bg-[#101f3a] border border-[#36517b] rounded-xl p-3 focus:outline-none focus:border-cyan-300">
                <option value="EMPLOYEE">Employee</option>
                <option value="MANAGER">Manager</option>
                <option value="ADMIN">Admin</option>
              </select>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowUserModal(false)} className="btn-ghost">Cancel</button>
                <button type="submit" className="btn-primary">Create Employee</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
