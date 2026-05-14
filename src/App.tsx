import { useState, useEffect } from 'react';
import { useLiveSession } from './hooks/useLiveSession';
import { Play, Square, AlertCircle, HardDrive, File as FileIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [toast, setToast] = useState<string | null>(null);

  const handleAction = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const { state, connect, disconnect } = useLiveSession(handleAction);

  const handleToggle = () => {
    if (state === 'disconnected') {
      connect();
    } else {
      disconnect();
    }
  };

  return (
    <div className="w-full h-full min-h-screen bg-[#050508] text-[#e0e0e0] font-sans flex flex-col relative overflow-hidden">
      {/* Background Ambient Glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-[#2200ff15] rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#ff008010] rounded-full blur-[100px] pointer-events-none"></div>

      {/* Top Status Bar */}
      <nav className="w-full px-8 py-6 flex justify-between items-center z-20">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 bg-blue-500 rounded-full shadow-[0_0_10px_#3b82f6]"></div>
          <span className="text-xs font-semibold tracking-widest uppercase opacity-60">System Secure | FaceID Active</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xl font-light italic text-blue-400">Sandhya <span className="text-[10px] uppercase not-italic opacity-40 align-top ml-1">v2.4</span></span>
          <span className="text-[9px] uppercase tracking-tighter opacity-30">Dev by Neeraj Rana</span>
        </div>
      </nav>

      {/* Main Interaction Area */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-10 w-full">
        
        {/* Action Toast Overlay */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute top-10 flex items-center gap-3 px-6 py-3 bg-blue-900/40 border border-blue-500/30 rounded-full backdrop-blur-md shadow-[0_0_20px_rgba(59,130,246,0.2)] z-50 text-blue-100 font-medium tracking-wide text-sm"
            >
              <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Central AI Core / Orb */}
        <div className="relative flex items-center justify-center w-[400px] h-[400px] cursor-pointer group" onClick={handleToggle}>
          {/* Layered Glow Rings */}
          <div className={`absolute w-full h-full rounded-full border border-white/5 ${state !== 'disconnected' ? 'animate-pulse' : ''}`}></div>
          <div className="absolute w-[85%] h-[85%] rounded-full border border-blue-500/10 shadow-[inset_0_0_50px_rgba(59,130,246,0.1)] group-hover:bg-blue-500/5 transition-colors duration-500"></div>
          
          {/* The Core */}
          <div className="w-48 h-48 rounded-full bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-[0_0_80px_rgba(59,130,246,0.4)] relative overflow-hidden transition-transform duration-500 transform group-hover:scale-105">
            <div className="absolute inset-1 rounded-full bg-[#050508] flex items-center justify-center overflow-hidden">
              
              <AnimatePresence mode="wait">
                {state === 'disconnected' && (
                  <motion.div
                    key="disconnected"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="flex flex-col items-center text-blue-400/80 group-hover:text-blue-400 transition-colors"
                  >
                    <Play size={32} className="ml-1" />
                  </motion.div>
                )}

                {state === 'connecting' && (
                  <motion.div
                    key="connecting"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="flex items-center justify-center"
                  >
                     <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  </motion.div>
                )}

                {state === 'listening' && (
                  <motion.div
                    key="listening"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex gap-1 items-end h-16"
                  >
                    {[
                      { h: 8, color: 'bg-blue-400' },
                      { h: 12, color: 'bg-blue-300' },
                      { h: 16, color: 'bg-white' },
                      { h: 10, color: 'bg-purple-400' },
                      { h: 14, color: 'bg-pink-400' },
                      { h: 6, color: 'bg-blue-500' }
                    ].map((bar, i) => (
                      <motion.div
                        key={i}
                        className={`w-1 ${bar.color} rounded-full`}
                        animate={{ height: [`${bar.h * 1.5}px`, `${bar.h * 3.5}px`, `${bar.h * 1.5}px`] }}
                        transition={{ repeat: Infinity, duration: 1 + Math.random(), ease: "easeInOut" }}
                      />
                    ))}
                  </motion.div>
                )}

                {state === 'speaking' && (
                  <motion.div
                    key="speaking"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-center relative w-full h-full"
                  >
                    <motion.div
                      className="absolute inset-0 bg-pink-500/20 blur-[20px] rounded-full"
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                    />
                    <motion.div
                      className="w-20 h-20 bg-gradient-to-br from-pink-400 to-purple-600 rounded-full shadow-[0_0_40px_rgba(236,72,153,0.5)]"
                      animate={{ scale: [1, 1.15, 1] }}
                      transition={{ repeat: Infinity, duration: 1, ease: "easeInOut" }}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
              
            </div>
          </div>

          {/* Floating Action Status */}
          <div className="absolute bottom-4 bg-white/5 backdrop-blur-md px-6 py-2 rounded-full border border-white/10 z-20 pointer-events-none">
            <p className="text-sm font-medium text-blue-100">
              {state === 'disconnected' ? "Tap core to activate Sandhya" : 
               state === 'connecting' ? "Establishing Neural Link..." :
               state === 'listening' ? "Listening for your command" : "Synthesizing vocal response..."}
            </p>
          </div>
        </div>

        {/* Personality Prompt / Sassy Message */}
        <div className="mt-12 text-center max-w-lg px-4 min-h-[100px] z-20">
          <h2 className="text-2xl sm:text-3xl font-light tracking-tight mb-2">
            {state === 'disconnected' ? "\"Oh, you're back? I thought you'd never ask for my help today...\"" : 
             state === 'connecting' ? "\"Waking up... grabbing my virtual coffee...\"" :
             state === 'listening' ? "\"I'm listening, make it quick and interesting.\"" :
             "\"Hold on, let me tell you something...\""}
          </h2>
          <p className="text-blue-400/80 text-sm uppercase tracking-[0.2em] font-medium mt-4">
            Status: {state === 'disconnected' ? "Slightly Grumpy / Offline" :
                     state === 'connecting' ? "Booting Subroutines" :
                     state === 'listening' ? "Attentive / Online" : "Vocalizing"}
          </p>
        </div>
      </main>

      {/* Bottom Control Deck */}
      <footer className="w-full px-6 md:px-12 py-10 flex flex-col md:flex-row justify-between items-center md:items-end z-20 gap-6">
        <div className="flex gap-8">
          <div className="group cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-2 hover:bg-blue-600/20 transition-colors">
              <FileIcon size={20} className="text-white/60" />
            </div>
            <span className="text-[10px] uppercase opacity-40 block text-center">Files</span>
          </div>
          <div className="group cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-2 hover:bg-blue-600/20 transition-colors">
              <AlertCircle size={20} className="text-white/60" />
            </div>
            <span className="text-[10px] uppercase opacity-40 block text-center">Alerts</span>
          </div>
          <div className="group cursor-pointer">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mb-2 hover:bg-blue-600/20 transition-colors">
              <HardDrive size={20} className="text-white/60" />
            </div>
            <span className="text-[10px] uppercase opacity-40 block text-center">System</span>
          </div>
        </div>

        <div className="flex flex-col items-center md:items-end gap-2">
          {state !== 'disconnected' && (
            <button
              onClick={handleToggle}
              className="text-xs uppercase tracking-widest text-red-400/80 hover:text-red-400 flex items-center gap-2 mb-2 transition-colors cursor-pointer"
            >
              <Square size={12} fill="currentColor" /> Terminate Link
            </button>
          )}

          <div className="flex items-center gap-4 bg-white/5 rounded-2xl p-4 border border-white/10">
            <div className="text-right">
              <p className="text-xs text-white/50">Core State</p>
              <p className="text-sm font-bold capitalize text-[#e0e0e0]">{state}</p>
            </div>
            <div className={`w-10 h-10 ${state !== 'disconnected' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-500'} rounded-full flex items-center justify-center`}>
              <div className={`w-2 h-2 rounded-full ${state !== 'disconnected' ? 'bg-green-400 shadow-[0_0_8px_#4ade80] animate-pulse' : 'bg-red-500'} `} />
            </div>
          </div>
        </div>
      </footer>

      {/* Decorative Grid Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff03_1px,transparent_1px)] [background-size:40px_40px] pointer-events-none"></div>
    </div>
  );
}
