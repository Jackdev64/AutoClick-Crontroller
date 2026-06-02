import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Gamepad2, Plus, Play, Square, Settings, 
  Trash2, X, Activity, Zap, PlayCircle, StopCircle, 
  ChevronDown, Joystick, Shield, Crosshair
} from 'lucide-react';
import { useGamepad, BUTTON_NAMES } from './hooks/useGamepad';

// --- TYPES ---
export type AutoMode = 'turbo' | 'hold' | 'spam' | 'smart';

export interface KeyConfig {
  id: string;
  buttonIndex: number;
  mode: AutoMode;
  cps: number;
  delay: number;
}

export interface Profile {
  id: string;
  name: string;
  icon: 'crosshair' | 'joystick' | 'shield';
  keys: KeyConfig[];
}

const DEFAULT_PROFILES: Profile[] = [
  { id: 'p1', name: 'FPS Shooter', icon: 'crosshair', keys: [] },
  { id: 'p2', name: 'Racing', icon: 'joystick', keys: [] },
  { id: 'p3', name: 'Fighting', icon: 'shield', keys: [] }
];

export default function App() {
  const { connected, gamepadName, listening, startListening, stopListening, lastPressedButton, activeButtons } = useGamepad();

  const [profiles, setProfiles] = useState<Profile[]>(DEFAULT_PROFILES);
  const [activeProfileId, setActiveProfileId] = useState<string>('p1');
  const [isAppActive, setIsAppActive] = useState(false);
  
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [configDraft, setConfigDraft] = useState<Partial<KeyConfig> | null>(null);
  
  const [simulatedClicks, setSimulatedClicks] = useState<Record<number, boolean>>({});

  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0];

  // --- LOGIC: Simulation of Auto-Fire (Visual Feedback) ---
  useEffect(() => {
    if (!isAppActive) {
      setSimulatedClicks({});
      return;
    }

    const intervals: Record<number, NodeJS.Timeout> = {};

    activeProfile.keys.forEach(keyConf => {
      // If the real button is held down, simulate the turbo clicking
      if (activeButtons.includes(keyConf.buttonIndex)) {
        if (keyConf.mode === 'turbo' || keyConf.mode === 'spam') {
          const fps = keyConf.mode === 'spam' ? 60 : keyConf.cps;
          const delayMs = keyConf.delay;
          const intervalMs = (1000 / fps) + delayMs;
          
          intervals[keyConf.id] = setInterval(() => {
            setSimulatedClicks(prev => ({ ...prev, [keyConf.buttonIndex]: true }));
            setTimeout(() => {
              setSimulatedClicks(prev => ({ ...prev, [keyConf.buttonIndex]: false }));
            }, intervalMs / 2); // Pulse
          }, intervalMs);
        } else if (keyConf.mode === 'hold') {
          // just held solid
          setSimulatedClicks(prev => ({ ...prev, [keyConf.buttonIndex]: true }));
        }
      } else {
        // Button released
        setSimulatedClicks(prev => ({ ...prev, [keyConf.buttonIndex]: false }));
      }
    });

    return () => {
      Object.values(intervals).forEach(clearInterval);
    };
  }, [activeButtons, isAppActive, activeProfile.keys]);


  // --- HANDLERS ---
  const handleAddNewKey = () => {
    startListening();
  };

  useEffect(() => {
    if (lastPressedButton !== null) {
      setConfigDraft({
        id: Math.random().toString(36).substring(7),
        buttonIndex: lastPressedButton,
        mode: 'turbo',
        cps: 30,
        delay: 0
      });
      setShowConfigModal(true);
      stopListening();
    }
  }, [lastPressedButton, stopListening]);

  const handleSaveConfig = () => {
    if (!configDraft) return;
    setProfiles(prev => prev.map(p => {
      if (p.id === activeProfileId) {
        // replace if same button already exists, or append
        const existIdx = p.keys.findIndex(k => k.buttonIndex === configDraft.buttonIndex);
        let newKeys = [...p.keys];
        if (existIdx >= 0) {
          newKeys[existIdx] = configDraft as KeyConfig;
        } else {
          newKeys.push(configDraft as KeyConfig);
        }
        return { ...p, keys: newKeys };
      }
      return p;
    }));
    setShowConfigModal(false);
    setConfigDraft(null);
  };

  const handleDeleteConfig = (id: string) => {
    setProfiles(prev => prev.map(p => {
      if (p.id === activeProfileId) {
        return { ...p, keys: p.keys.filter(k => k.id !== id) };
      }
      return p;
    }));
  };

  // --- FLOATING WIDGET (OVERLAY) SIMULATION ---
  const FloatingWidget = () => (
    <motion.div 
      drag
      dragConstraints={{ top: -400, left: -200, right: 200, bottom: 400 }}
      className="fixed bottom-6 right-6 z-50 flex items-center bg-[#1A1A1A] border border-white/10 p-2 rounded-full shadow-2xl cursor-grab active:cursor-grabbing"
    >
      <button 
        onClick={() => setIsAppActive(!isAppActive)}
        className={`w-12 h-12 flex items-center justify-center rounded-full transition-colors ${
          isAppActive ? 'bg-[#00FF66] text-black shadow-[0_0_15px_rgba(0,255,102,0.6)]' : 'bg-[#222] text-gray-400'
        }`}
      >
        {isAppActive ? <Square size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
      </button>
      
      <div className="mx-3 text-sm font-medium text-gray-300">
        {activeProfile.name}
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col font-sans">
      {/* HEADER */}
      <header className="px-6 border-b border-white/5 bg-[#050505] top-0 sticky z-30">
        <div className="max-w-xl mx-auto py-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-[#00FF66] rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(0,255,102,0.4)]">
              <Zap className="text-black" size={24} fill="currentColor" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tighter">AUTOCLICK <span className="text-[#00FF66]">PRO</span></h1>
              <p className="text-xs text-gray-500 font-mono">CONTROLLER EDITION</p>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-[#111] px-4 py-2 sm:px-6 sm:py-3 rounded-full border border-white/10">
            {connected ? (
              <>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#00FF66] animate-pulse" />
                  <span className="hidden sm:inline text-sm font-bold uppercase tracking-widest text-gray-300">{gamepadName || 'Connected'}</span>
                  <span className="sm:hidden text-sm font-bold uppercase tracking-widest text-gray-300">Connected</span>
                </div>
                <div className="h-4 w-[1px] bg-white/20"></div>
                <Gamepad2 size={18} className="text-[#00FF66]" />
              </>
            ) : (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#FF0055]" />
                <span className="text-xs sm:text-sm font-bold uppercase tracking-widest text-gray-300">Wait...</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 max-w-xl mx-auto w-full p-4 pb-32">
        
        {/* PROFILES TABS */}
        <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
          {profiles.map(p => (
            <button
              key={p.id}
              onClick={() => setActiveProfileId(p.id)}
              className={`flex-shrink-0 px-6 py-4 rounded-3xl text-sm font-bold transition-all border ${
                activeProfileId === p.id 
                  ? 'bg-[#00FF66] text-black border-transparent shadow-[0_10px_30px_rgba(0,255,102,0.2)]' 
                  : 'bg-[#1A1A1A] text-white/60 border-white/5 hover:bg-[#222]'
              }`}
            >
              {p.icon === 'crosshair' && <Crosshair size={16} className="inline mr-2" />}
              {p.icon === 'joystick' && <Joystick size={16} className="inline mr-2" />}
              {p.icon === 'shield' && <Shield size={16} className="inline mr-2" />}
              {p.name}
            </button>
          ))}
        </div>

        {/* ACTIVATION CARD */}
        <div className="bg-[#111] border border-white/5 rounded-[40px] p-6 sm:p-8 mb-6 mt-2 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-[#00FF66]/5 to-transparent pointer-events-none" />
          <div className="flex items-center justify-between relative z-10">
            <div>
              <h2 className="text-xl font-bold mb-1">Globally {isAppActive ? 'Active' : 'Stopped'}</h2>
              <p className="text-sm text-gray-400">Settings applied while gaming</p>
            </div>
            
            <button 
              onClick={() => setIsAppActive(!isAppActive)}
              className={`flex items-center justify-center p-5 rounded-[32px] font-black transition-all duration-300 ${
                isAppActive 
                  ? 'bg-[#00FF66] text-black shadow-[0_15px_40px_rgba(0,255,102,0.3)] hover:scale-[1.02]'
                  : 'bg-[#FF0055] text-white shadow-[0_15px_40px_rgba(255,0,85,0.2)] hover:scale-[1.02]'
              }`}
            >
              {isAppActive ? <Square size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
            </button>
          </div>
        </div>

        {/* KEYS LIST */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 px-2">
            Active Bindings ({activeProfile.keys.length})
          </h3>

          <AnimatePresence>
            {activeProfile.keys.map((key) => {
              const isSimulating = simulatedClicks[key.buttonIndex];
              const isRealPressed = activeButtons.includes(key.buttonIndex);

              return (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  key={key.id} 
                  className="bg-[#1A1A1A] border border-white/10 rounded-3xl p-6 flex gap-4 items-center group relative overflow-hidden transition-colors hover:border-[#00FF66]"
                >
                  {/* Visual trigger indicator background */}
                  {isSimulating && (
                    <div className="absolute inset-0 bg-[#00FF66]/10 pointer-events-none transition-colors duration-75" />
                  )}

                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg border transition-transform group-hover:scale-110 ${
                    isAppActive && isSimulating
                      ? 'bg-black text-[#00FF66] border-[#00FF66]/20'
                      : isRealPressed 
                        ? 'bg-[#222] text-white border-white/20'
                        : 'bg-black text-white/50 border-white/10'
                  }`}>
                    {BUTTON_NAMES[key.buttonIndex]?.split('/')[0]?.trim() || `BTN ${key.buttonIndex}`}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold">{key.mode.toUpperCase()}</h3>
                      <span className={`text-[10px] px-3 py-1 rounded-full font-black ${isAppActive ? 'bg-[#00FF66]/10 text-[#00FF66]' : 'bg-[#FF0055]/10 text-[#FF0055]'}`}>
                        {isAppActive ? 'ACTIVE' : 'READY'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 font-mono">
                      {key.mode === 'hold' ? 'Hold ON' : `${key.cps} CPS`} · {key.delay}ms Delay
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => {
                        setConfigDraft(key);
                        setShowConfigModal(true);
                      }}
                      className="p-3 text-gray-500 hover:text-[#00FF66] hover:bg-black rounded-2xl transition-colors"
                    >
                      <Settings size={20} />
                    </button>
                    <button 
                      onClick={() => handleDeleteConfig(key.id)}
                      className="p-3 text-gray-500 hover:text-[#FF0055] hover:bg-black rounded-2xl transition-colors"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {activeProfile.keys.length === 0 && (
            <div className="text-center py-12 px-4 border-2 border-dashed border-white/10 rounded-3xl bg-[#111]">
              <Gamepad2 size={40} className="mx-auto text-gray-500 mb-3" />
              <p className="text-gray-400 font-bold">No bindings active.</p>
              <p className="text-sm text-gray-600 mt-1">Click below to map a new key.</p>
            </div>
          )}

          <button 
            onClick={handleAddNewKey}
            className="w-full mt-4 bg-black hover:border-[#00FF66] hover:text-[#00FF66] text-gray-500 font-bold py-6 rounded-3xl flex flex-col items-center justify-center gap-2 border-2 border-dashed border-white/10 transition-all group"
          >
            <div className="w-10 h-10 rounded-full bg-[#222] flex items-center justify-center group-hover:bg-[#00FF66] group-hover:text-black transition-colors">
              <Plus size={20} />
            </div>
            <span>Click to map new key</span>
          </button>
        </div>
      </main>

      <FloatingWidget />

      {/* --- MODAL: LISTENING FOR INPUT --- */}
      <AnimatePresence>
        {listening && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-[#111] border border-white/5 rounded-[40px] p-8 max-w-sm w-full text-center relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-[#00FF66]/10 animate-pulse pointer-events-none" />
              <button 
                onClick={stopListening}
                className="absolute top-4 right-4 p-2 text-gray-500 hover:text-white"
              >
                <X size={20} />
              </button>
              
              <div className="w-20 h-20 bg-black rounded-full mx-auto mb-6 flex items-center justify-center border-2 border-[#00FF66]/50 shadow-[0_0_30px_rgba(0,255,102,0.3)]">
                <Gamepad2 size={36} className="text-[#00FF66] animate-bounce" />
              </div>
              
              <h3 className="text-xl font-bold mb-2">Press any button</h3>
              <p className="text-gray-400 text-sm">Waiting for input from the controller...</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>


      {/* --- MODAL: CONFIGURATION FORM --- */}
      <AnimatePresence>
        {showConfigModal && configDraft && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4">
            <motion.div 
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="bg-[#111] border-t sm:border border-white/5 rounded-t-[40px] sm:rounded-[40px] p-6 sm:p-8 w-full max-w-md max-h-[90vh] overflow-y-auto relative shadow-2xl"
            >
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-sm font-bold text-[#00FF66] uppercase mb-1 tracking-widest">
                    {BUTTON_NAMES[configDraft.buttonIndex as number]?.split('/')[0]?.trim() || `BTN ${configDraft.buttonIndex}`} CONFIG
                  </h3>
                </div>
                <button 
                  onClick={() => setShowConfigModal(false)}
                  className="p-2 text-gray-500 hover:text-white bg-black rounded-full"
                >
                  <X size={20} />
                </button>
              </div>

              {/* MODE SELECTOR */}
              <div className="mb-6 bg-black/40 p-4 rounded-2xl">
                <label className="text-[10px] text-gray-500 font-bold uppercase block mb-3">Mode Selection</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'turbo', label: 'TURBO' },
                    { id: 'hold', label: 'HOLD' },
                    { id: 'spam', label: 'SPAM' },
                    { id: 'smart', label: 'SMART' }
                  ].map((modeItem) => (
                    <button
                      key={modeItem.id}
                      onClick={() => setConfigDraft({ ...configDraft, mode: modeItem.id as AutoMode })}
                      className={`py-2 rounded-lg text-[10px] font-black transition-all ${
                        configDraft.mode === modeItem.id 
                          ? 'bg-[#00FF66] text-black shadow-[0_5px_15px_rgba(0,255,102,0.2)]' 
                          : 'bg-white/5 text-white/40 hover:bg-white/10'
                      }`}
                    >
                      {modeItem.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* SLIDERS (only show if not HOLD mode) */}
              {configDraft.mode !== 'hold' && (
                <div className="space-y-4 mb-8">
                  <div className="bg-black/40 p-4 rounded-2xl">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-[10px] text-gray-500 font-bold uppercase">Speed (CPS)</label>
                      <span className="text-2xl font-black font-mono">{configDraft.cps}</span>
                    </div>
                    <input 
                      type="range" 
                      min="1" max="100" 
                      value={configDraft.cps}
                      onChange={(e) => setConfigDraft({ ...configDraft, cps: parseInt(e.target.value) })}
                      className="w-full accent-[#00FF66] h-1 bg-white/10 rounded-full appearance-none cursor-pointer"
                    />
                  </div>

                  <div className="bg-black/40 p-4 rounded-2xl">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-[10px] text-gray-500 font-bold uppercase">Initial Delay</label>
                      <span className="text-2xl font-black font-mono">{configDraft.delay}s</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" max="2000" step="50"
                      value={configDraft.delay}
                      onChange={(e) => setConfigDraft({ ...configDraft, delay: parseInt(e.target.value) })}
                      className="w-full accent-[#00FF66] h-1 bg-white/10 rounded-full appearance-none cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {/* BUTTONS */}
              <div className="flex flex-col gap-3 pt-2">
                <button 
                  onClick={handleSaveConfig}
                  className="w-full py-4 bg-[#00FF66] text-black rounded-2xl font-black text-sm shadow-[0_10px_20px_rgba(0,255,102,0.15)] hover:scale-[1.02] transition-all"
                >
                  SAVE CHANGES
                </button>
                <button 
                  onClick={() => setShowConfigModal(false)}
                  className="w-full py-4 bg-white/5 text-[#FF0055] rounded-2xl font-black text-sm hover:bg-white/10 transition-colors"
                >
                  CANCEL
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
