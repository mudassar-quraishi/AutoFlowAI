import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { motion } from 'framer-motion';
import { useToast } from '../components/ToastProvider';
import { EmployeeDashboardSkeleton } from '../components/SkeletonBlocks';
import EmptyState from '../components/EmptyState';

export default function EmployeeDashboard() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [activeTask, setActiveTask] = useState(null);
  const [timer, setTimer] = useState(1500); // 25:00
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    let interval;
    if (isTimerRunning && timer > 0) {
      interval = setInterval(() => setTimer(t => t - 1), 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timer]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tRes, sRes] = await Promise.all([
        api.get('/tasks/me'),
        api.get('/stats')
      ]);
      setTasks(tRes.data);
      const user = JSON.parse(localStorage.getItem('user'));
      const myLoad = sRes.data.employee_load.find(e => e.name === user.name);
      setStats(myLoad);
    } catch (err) {
      console.error(err);
      showToast('Unable to sync your task board.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/tasks/${id}?status=${status}`);
      showToast(`Task marked as ${status.replace('_', ' ')}.`, 'success');
      fetchData();
      if (status === 'in_progress') setActiveTask(tasks.find(t => t.id === id));
      if (status === 'done' && activeTask?.id === id) {
        setActiveTask(null);
        setIsTimerRunning(false);
        setTimer(1500);
      }
    } catch (err) {
      showToast('Task status update failed.', 'error');
    }
  };

  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const normalized = (status) => status.replace('_', ' ');
  const shownTasks = filter === 'all' ? tasks : tasks.filter((task) => task.status === filter);

  const statusClass = (status) => {
    if (status === 'done') return 'text-emerald-200 border-emerald-300/40';
    if (status === 'escalated' || status === 'delayed') return 'text-rose-200 border-rose-300/40';
    if (status === 'approval_required') return 'text-amber-100 border-amber-200/40';
    return 'text-cyan-100 border-cyan-300/40';
  };

  if (loading) return <EmployeeDashboardSkeleton />;

  return (
    <div className="relative z-10 min-h-screen text-[#dee5ff] p-4 md:p-8">
      <div className="max-w-7xl mx-auto flex flex-col gap-8 md:gap-10">
        
        {/* Header */}
        <header className="glass p-6 md:p-8 flex flex-col md:flex-row md:justify-between md:items-end gap-5">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold font-['Plus_Jakarta_Sans'] mb-2">Orbit Workspace</h1>
            <p className="text-[#a8bad8]">Keep momentum on your autonomous task queue.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setTimer(1500)} className="btn-ghost">Reset Timer</button>
            <button 
              onClick={() => { localStorage.clear(); window.location.href = '/login'; }}
              className="glass-pill hover:bg-white/10 transition-colors"
            >
              Logout
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 xl:gap-10">
          {/* Main Column */}
          <div className="xl:col-span-8 flex flex-col gap-8">
            {/* Active Task Hero */}
            {activeTask ? (
              <motion.div 
                layoutId="active"
                className="glass p-8 bg-gradient-to-br from-orange-400/15 via-transparent to-cyan-300/10 border-orange-300/30"
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="tag glass-pill bg-orange-300/20 text-amber-100 border-orange-200/30 uppercase text-[10px] tracking-widest px-3 py-1">Current Focus</div>
                  <div className="text-3xl font-mono tracking-wider text-cyan-100 glow-cyan">{formatTime(timer)}</div>
                </div>
                <h2 className="text-3xl font-bold mb-4">{activeTask.title}</h2>
                <p className="text-lg text-[#b7c9e8] mb-8 max-w-2xl">{activeTask.description}</p>
                
                <div className="flex gap-4">
                  <button onClick={() => setIsTimerRunning(!isTimerRunning)} className="btn-primary px-8">
                    {isTimerRunning ? 'Pause Session' : 'Start Focus Session'}
                  </button>
                  <button onClick={() => updateStatus(activeTask.id, 'done')} className="btn-ghost border-emerald-300/40 text-emerald-100 hover:bg-emerald-500/10 px-8">
                    Mark as Complete
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="glass p-12 text-center border-dashed flex flex-col items-center gap-4">
                <div className="text-4xl">🌠</div>
                <div className="text-xl text-[#a8bad8]">Select a task below to open focus mode.</div>
              </div>
            )}

            {/* Task List */}
            <div className="glass p-6 flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <h3 className="text-xl font-bold">Your Assignments</h3>
                <div className="flex gap-2 flex-wrap">
                  {['all', 'todo', 'in_progress', 'done'].map((value) => (
                    <button
                      key={value}
                      onClick={() => setFilter(value)}
                      className={`glass-pill uppercase tracking-wider text-[10px] ${filter === value ? 'bg-cyan-200/15 text-cyan-100 border-cyan-200/35' : 'text-[#b9c8e8]'}`}
                    >
                      {value.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {shownTasks.length === 0 && (
                <EmptyState
                  title="No Tasks In This View"
                  description="When the orchestration engine assigns work, your queue will appear here."
                  glyph="◍"
                />
              )}

              {shownTasks.map(task => (
                <div key={task.id} className="surface-highlight p-5 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold text-lg">{task.title}</span>
                    <span className="text-sm text-[#9eb4d8]">{task.priority} priority • {normalized(task.status)}</span>
                    <span className={`text-[11px] uppercase tracking-wider border rounded-full px-2 py-1 w-fit ${statusClass(task.status)}`}>{normalized(task.status)}</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {task.status === 'todo' && (
                      <button onClick={() => updateStatus(task.id, 'in_progress')} className="btn-primary text-sm">Start</button>
                    )}
                    {task.status === 'in_progress' && (
                      <button onClick={() => updateStatus(task.id, 'done')} className="btn-ghost text-sm border-emerald-300/40 text-emerald-100">Complete</button>
                    )}
                    <button onClick={() => setActiveTask(task)} className="glass-pill bg-cyan-300/10 text-cyan-100 border-cyan-200/25">Focus</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="xl:col-span-4 flex flex-col gap-8">
            <div className="glass p-8 flex flex-col gap-6">
              <h3 className="text-xl font-bold">Productivity Vitalis</h3>
              <div className="flex flex-col gap-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-[#9eb4d8]">Daily Completion</span>
                  <span>{tasks.filter(t => t.status === 'done').length} Tasks</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-cyan-300 glow-cyan" style={{ width: `${Math.max(10, (tasks.filter(t => t.status === 'done').length / Math.max(tasks.length, 1)) * 100)}%` }} />
                </div>
                
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="bg-white/5 p-4 rounded-xl text-center">
                    <div className="text-2xl font-bold text-amber-200">{tasks.filter(t => t.status === 'in_progress').length}</div>
                    <div className="text-[10px] uppercase text-[#9eb4d8] mt-1">In Progress</div>
                  </div>
                  <div className="bg-white/5 p-4 rounded-xl text-center">
                    <div className="text-2xl font-bold text-cyan-200">{stats?.tasks ?? 0}</div>
                    <div className="text-[10px] uppercase text-[#9eb4d8] mt-1">Open Tasks</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="glass p-8 flex flex-col gap-4">
              <h3 className="text-xl font-bold">Agent Mesh Status</h3>
              <div className="flex flex-col gap-4">
                {['StructuringBot', 'CoordinationBot', 'CorrectionBot'].map(bot => (
                  <div key={bot} className="flex items-center gap-3 text-sm">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    <span>{bot}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
