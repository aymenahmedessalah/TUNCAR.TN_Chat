// المسار: src/pages/command_center.tsx

import React, { useState, useEffect } from 'react';
import { UserProfile, SharedOrderTask, UserRole } from '../types/adminTypes';
import UsersManagement from '../components/admin/UsersManagement';
import AdminCommandRoom from '../components/command-room/AdminCommandRoom';
import { useLanguage } from '../context/LanguageContext';
import { translations } from '../translations';
import { FaShieldAlt, FaSync, FaExclamationTriangle, FaChartLine, FaUsers, FaCar, FaMapMarkerAlt, FaDollarSign, FaPowerOff } from 'react-icons/fa';
import './command_center.css';

interface CommandCenterProps {
  currentUser: UserProfile;
  users: UserProfile[];
  setUsers: React.Dispatch<React.SetStateAction<UserProfile[]>>;
  onTriggerEmergencyKillSwitch: () => void;
  onNavigateToView: (view: string) => void;
  tasks: SharedOrderTask[];
  currentRole: UserRole;
  onUpdateTaskStatus: (taskId: string, field: keyof SharedOrderTask, value: string) => void;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  currentUser,
  users,
  setUsers,
  onTriggerEmergencyKillSwitch,
  onNavigateToView,
  tasks,
  currentRole,
  onUpdateTaskStatus
}) => {
  const [sysTime, setSysTime] = useState('');
  const [activeView, setActiveView] = useState<'main' | 'users' | 'marketplace' | 'admin_room'>('main');
  const [selectedMetric, setSelectedMetric] = useState<'orders' | 'speed' | 'revenue' | 'cars' | 'regions' | 'top_entities'>('revenue');
  const [showKillConfirm, setShowKillConfirm] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { lang } = useLanguage();

  const t = translations[lang as keyof typeof translations] || translations.fr;

  useEffect(() => {
    const timer = setInterval(() => {
      setSysTime(new Date().toLocaleTimeString('en-GB'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleRefreshSystem = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1200);
  };

  return (
    <div className="cmd-container" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      
      {/* القسم العلوي */}
      <div className="cmd-top-section">
        <div className="cmd-header-bar">
          <div className="text-[#00ff66] text-sm opacity-90 font-semibold">
            {t.cmdCenter.welcome}, {currentUser.name} | [ROOT_ACCESS_ACTIVE]
          </div>

          <div className="kill-time-wrapper">
            <button onClick={() => setShowKillConfirm(true)} className="kill-switch-btn">
              <FaPowerOff />
              <span>{t.cmdCenter.kill}</span>
            </button>
            <div className="time-display">{sysTime || '00:00:00'}</div>
          </div>
        </div>

        {/* أزرار التنقل */}
        <div className="cmd-tags-container">
          {[
            { id: 'main', label: lang === 'ar' ? 'الرئيسية وحالة النظام' : lang === 'en' ? 'Dashboard & Status' : 'Tableau de bord' },
            { id: 'users', label: t.cmdCenter.usersTab },
            { id: 'marketplace', label: t.cmdCenter.marketTab },
            { id: 'admin_room', label: lang === 'ar' ? 'غرفة إدارة الطلبات (A.C.R)' : lang === 'en' ? 'Admin Command Room (A.C.R)' : 'Salle A.C.R' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id as any)}
              className={`cmd-tag-btn ${activeView === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* منطقة المحتوى الرئيسية */}
      <div className="cmd-content-area">
        {activeView === 'main' && (
          <div className="cmd-grid-layout">
            
            {/* القسم الأيسر (7fr - التحليلات والمؤشرات) */}
            <div className="flex flex-col gap-4 h-full min-w-0">
              
              {/* شريط اختيار المؤشرات */}
              <div className="bg-[#121826] border border-cyan-500/20 p-3.5 rounded-xl flex items-center gap-3 overflow-x-auto shrink-0 shadow-inner">
                {[
                  { id: 'revenue', label: lang === 'ar' ? 'نمو الأرباح' : 'Revenue Growth', icon: FaDollarSign },
                  { id: 'orders', label: lang === 'ar' ? 'حركة الطلبات' : 'Orders Flow', icon: FaChartLine },
                  { id: 'speed', label: lang === 'ar' ? 'سرعة الاستجابة' : 'Response Speed', icon: FaSync },
                  { id: 'cars', label: lang === 'ar' ? 'السيارات الأكثر شعبية' : 'Popular Cars', icon: FaCar },
                  { id: 'regions', label: lang === 'ar' ? 'المناطق النشطة' : 'Active Regions', icon: FaMapMarkerAlt },
                  { id: 'top_entities', label: lang === 'ar' ? 'أفضل العملاء والباعة' : 'Top Entities', icon: FaUsers },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedMetric(item.id as any)}
                      className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        selectedMetric === item.id 
                          ? 'bg-cyan-950 text-[#00f0ff] border border-cyan-500 shadow-md shadow-cyan-950/50' 
                          : 'bg-[#0b1329] text-slate-400 border border-slate-800 hover:text-white'
                      }`}
                    >
                      <span className="text-cyan-400 text-sm"><Icon /></span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* صندوق الرسوم البيانية التفاعلي */}
              <div className="cyber-panel rounded-xl p-6 flex flex-col justify-between shadow-lg min-h-[380px]">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-widest block mb-1">// ACTIVE_METRIC_MODULE</span>
                    <h3 className="text-white text-base font-bold m-0">
                      {selectedMetric === 'revenue' && 'Daily & Monthly Revenue Growth'}
                      {selectedMetric === 'orders' && 'Orders vs Completed Ratio'}
                      {selectedMetric === 'speed' && 'Admin Response Time & Processing Speed'}
                      {selectedMetric === 'cars' && 'Most Popular Vehicles & Parts'}
                      {selectedMetric === 'regions' && 'Regional Activity Distribution'}
                      {selectedMetric === 'top_entities' && 'Top 5 Customers & 5 Vendors'}
                    </h3>
                  </div>
                  <button 
                    onClick={handleRefreshSystem}
                    className="command-btn !py-2 !px-3 text-xs"
                  >
                    <FaSync className={isRefreshing ? 'animate-spin' : ''} />
                  </button>
                </div>

                <div className="bg-[#0b1329] border border-dashed border-slate-800 rounded-xl p-5 flex flex-col justify-between my-3 min-h-[220px]">
                  {selectedMetric === 'revenue' && (
                    <div className="w-full space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                        <div className="bg-slate-900/90 px-3.5 py-2 rounded-lg border border-slate-800 flex justify-between items-center">
                          <span className="text-slate-400">TODAY:</span>
                          <strong className="text-cyan-400">TND 14,250 <span className="text-emerald-400 text-[10px]">(+18%)</span></strong>
                        </div>
                        <div className="bg-slate-900/90 px-3.5 py-2 rounded-lg border border-slate-800 flex justify-between items-center">
                          <span className="text-slate-400">MONTH:</span>
                          <strong className="text-emerald-400">TND 415,200 <span className="text-emerald-400 text-[10px]">(+14.2%)</span></strong>
                        </div>
                      </div>
                      
                      <div className="h-40 w-full flex items-end gap-3 justify-center px-2 pt-4">
                        {[40, 65, 45, 80, 95, 70, 85, 100].map((h, i) => (
                          <div key={i} className="flex-1 bg-gradient-to-t from-cyan-950 via-cyan-800 to-cyan-400 rounded-t transition-all hover:opacity-80" style={{ height: `${h}%` }}></div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {selectedMetric === 'orders' && (
                    <div className="w-full space-y-4 font-mono text-xs px-2">
                      <div className="flex justify-between text-slate-300"><span>Total Incoming Orders:</span><span className="text-cyan-400 font-bold">1,842</span></div>
                      <div className="flex justify-between text-slate-300"><span>Successfully Completed:</span><span className="text-emerald-400 font-bold">1,690 (91.7%)</span></div>
                      <div className="w-full bg-slate-800 h-3.5 rounded-full overflow-hidden mt-4 p-0.5 border border-slate-700">
                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: '91.7%' }}></div>
                      </div>
                    </div>
                  )}
                  
                  {selectedMetric !== 'revenue' && selectedMetric !== 'orders' && (
                    <div className="py-12 text-center text-xs font-mono text-cyan-400 tracking-wider">
                      MODULE DATA STREAM ACTIVE FOR [{selectedMetric.toUpperCase()}]
                    </div>
                  )}
                </div>

                <div className="mt-2 flex justify-between items-center text-[11px] text-slate-400 font-mono pt-3 border-t border-slate-800/60">
                  <span>STATUS: SECURE_FEED_ACTIVE</span>
                  <span className="text-emerald-400 font-semibold flex items-center gap-1.5">● Live Synchronization Enabled</span>
                </div>
              </div>
            </div>

            {/* القسم الأيمن (3fr - حالة النظام والـ Logs) */}
            <div className="flex flex-col gap-4 h-full min-w-0">
              
              {/* حالة النظام والاتصال */}
              <div className="cyber-panel rounded-xl p-4 flex flex-col gap-3 shrink-0 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <h4 className="text-white font-bold text-xs flex items-center gap-2 m-0">
                    <FaShieldAlt className="text-cyan-400" /> System & Network Status
                  </h4>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-[#0b1329] p-3 rounded-lg border border-slate-800 text-xs flex flex-col justify-between">
                    <span className="text-[10px] text-slate-400 font-mono mb-1">API LATENCY</span>
                    <span className="font-bold text-emerald-400 font-mono text-sm">14ms</span>
                  </div>
                  <div className="bg-[#0b1329] p-3 rounded-lg border border-slate-800 text-xs flex flex-col justify-between">
                    <span className="text-[10px] text-slate-400 font-mono mb-1">DB INTEGRITY</span>
                    <span className="font-bold text-emerald-400 font-mono text-sm">100% Secure</span>
                  </div>
                  <div className="bg-[#0b1329] p-3 rounded-lg border border-slate-800 text-xs flex flex-col justify-between">
                    <span className="text-[10px] text-slate-400 font-mono mb-1">ACTIVE ISSUES</span>
                    <span className="font-bold text-amber-400 font-mono text-sm">02 Warnings</span>
                  </div>
                  <div className="bg-[#0b1329] p-3 rounded-lg border border-slate-800 text-xs flex flex-col justify-between">
                    <span className="text-[10px] text-slate-400 font-mono mb-1">ENCRYPTION</span>
                    <span className="font-bold text-cyan-400 font-mono text-sm">AES-256</span>
                  </div>
                </div>
              </div>

              {/* سجل الـ Logs المباشر */}
              <div className="flex flex-col flex-1 min-h-0 bg-[#121826]/40 p-3 rounded-xl border border-cyan-500/10">
                <div className="flex items-center justify-between mb-2 px-1">
                  <h4 className="text-slate-400 font-bold text-[10px] uppercase tracking-wider m-0">Realtime Stream Logs</h4>
                  <span className="text-[9px] font-mono text-emerald-500 font-bold px-2 py-0.5 bg-emerald-950/60 rounded border border-emerald-500/30 animate-pulse">REC</span>
                </div>
                <div className="terminal-box flex-1">
                  <div className="log-row success"><span className="sys-num">[18:45:01]</span> System sync completed successfully.</div>
                  <div className="log-row cyan"><span className="sys-num">[18:45:05]</span> New auto parts order detected: #TR-992</div>
                  <div className="log-row cyan"><span className="sys-num">[18:45:12]</span> Admin updated claim status for task #402.</div>
                  <div className="log-row warning"><span className="sys-num">[18:45:20]</span> Warning: Minor latency spike in node-3.</div>
                  <div className="log-row success"><span className="sys-num">[18:45:35]</span> Database cluster rebalanced automatically.</div>
                  <div className="log-row cyan"><span className="sys-num">[18:46:00]</span> Secure root token verified for session.</div>
                  <div className="log-row success"><span className="sys-num">[18:46:14]</span> New vendor registered: EuroParts TN.</div>
                </div>
              </div>

            </div>

          </div>
        )}

        {activeView === 'users' && <UsersManagement users={users} setUsers={setUsers} />}
        {activeView === 'marketplace' && (
          <div className="cyber-panel p-6 rounded-xl">
            <h3 className="text-lg font-bold text-white m-0">{t.cmdCenter.marketCardTitle}</h3>
            <p className="text-sm text-slate-400 mt-2">{t.cmdCenter.marketCardDesc}</p>
          </div>
        )}
        {activeView === 'admin_room' && (
          <AdminCommandRoom tasks={tasks} currentRole={currentRole} onUpdateTaskStatus={onUpdateTaskStatus} />
        )}
      </div>

      {showKillConfirm && (
        <div className="cmd-modal-overlay">
          <div className="cmd-modal-box">
            <h2 className="text-white text-lg font-bold mb-6 flex items-center gap-2 justify-center">
              <FaExclamationTriangle className="text-red-500" /> {t.cmdCenter.confirmTitle}
            </h2>
            <div className="flex gap-4 justify-center">
              <button onClick={() => { onTriggerEmergencyKillSwitch(); setShowKillConfirm(false); }} className="kill-switch-btn !py-2.5 !px-6">
                {t.cmdCenter.confirmBtn}
              </button>
              <button onClick={() => setShowKillConfirm(false)} className="command-btn !py-2.5 !px-6 bg-slate-700">
                {t.cmdCenter.cancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};