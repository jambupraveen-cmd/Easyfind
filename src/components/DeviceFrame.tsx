import React, { useState, useEffect } from 'react';
import { Smartphone, Monitor, Shield, Battery, Wifi, Signal, Maximize2, Minimize2 } from 'lucide-react';

interface DeviceFrameProps {
  children: React.ReactNode;
}

export default function DeviceFrame({ children }: DeviceFrameProps) {
  const [mode, setMode] = useState<'ios' | 'android' | 'web'>('ios');
  const [time, setTime] = useState('');
  const [isRealMobile, setIsRealMobile] = useState(false);
  const [hideFrame, setHideFrame] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const checkMobile = () => {
      setIsRealMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Real mobile users get direct, beautiful full-screen natively
  if (isRealMobile) {
    return (
      <div className="w-full min-h-screen bg-slate-950 text-slate-100 relative flex flex-col overflow-x-hidden">
        {children}
      </div>
    );
  }

  // Fullscreen sandbox mode on desktop
  if (hideFrame) {
    return (
      <div className="w-full min-h-screen bg-slate-950 text-slate-100 relative flex flex-col overflow-x-hidden">
        {children}
        <button
          onClick={() => setHideFrame(false)}
          className="fixed bottom-6 right-6 z-50 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-2xl transition-all hover:scale-105 active:scale-95 flex items-center gap-2 text-xs font-bold font-sans border border-blue-500/30"
          title="Restore Simulator Frame"
        >
          <Minimize2 className="w-4 h-4" />
          <span>Restore Device View</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center min-h-screen bg-slate-900 text-slate-100 p-2 md:p-6 transition-colors duration-300">
      {/* Simulation Header */}
      <div className="w-full max-w-5xl flex flex-col md:flex-row items-center justify-between mb-4 gap-4 px-4 py-2 bg-slate-800/80 backdrop-blur-md rounded-2xl border border-slate-700/50 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/10 rounded-xl">
            <Shield className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-md font-bold tracking-tight text-white flex items-center gap-2">
              Vanguard Sandbox
              <span className="text-xs font-mono font-normal bg-blue-600/20 text-blue-300 px-2 py-0.5 rounded-full">
                Secure SSL 256-Bit
              </span>
            </h1>
            <p className="text-xs text-slate-400">Previewing Android & iOS native viewport behaviors</p>
          </div>
        </div>

        {/* Device Switcher */}
        <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMode('ios')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                mode === 'ios'
                  ? 'bg-blue-600 text-white shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              iPhone 15 Pro
            </button>
            <button
              onClick={() => setMode('android')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                mode === 'android'
                  ? 'bg-blue-600 text-white shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Pixel 8 Pro
            </button>
            <button
              onClick={() => setMode('web')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                mode === 'web'
                  ? 'bg-blue-600 text-white shadow-md font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Responsive Web
            </button>
          </div>

          <div className="h-6 w-px bg-slate-800 mx-1" />

          {/* Toggle Fullscreen */}
          <button
            onClick={() => setHideFrame(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-900 transition-all text-xs font-medium"
            title="View full width page layout"
          >
            <Maximize2 className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden md:inline">Full Page</span>
          </button>
        </div>
      </div>

      {/* Main Preview Container */}
      <div className="w-full flex justify-center items-center flex-1">
        {mode === 'ios' && (
          /* iPhone 15 Pro frame */
          <div className="relative mx-auto w-[390px] h-[812px] bg-black rounded-[55px] shadow-[0_0_60px_rgba(0,0,0,0.8)] border-[12px] border-slate-800 p-2 flex flex-col overflow-hidden ring-1 ring-slate-700/50">
            {/* Dynamic Island */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-7 bg-black rounded-full z-50 flex items-center justify-center border border-slate-900">
              <div className="w-2 h-2 rounded-full bg-slate-950 absolute left-4 border border-slate-900/50" />
              <div className="w-1.5 h-1.5 rounded-full bg-slate-900/30 absolute right-6" />
            </div>

            {/* iOS Status Bar */}
            <div className="h-10 w-full flex items-center justify-between px-6 pt-2 text-xs text-white font-medium z-40 select-none bg-slate-950">
              <span>{time}</span>
              <div className="flex items-center gap-1.5">
                <Signal className="w-3.5 h-3.5" />
                <Wifi className="w-3.5 h-3.5" />
                <Battery className="w-4 h-4 text-teal-400" />
              </div>
            </div>

            {/* Simulated Native Screen */}
            <div className="flex-1 bg-slate-950 rounded-[38px] overflow-hidden relative flex flex-col">
              {children}
            </div>

            {/* iOS Home Bar Indicator */}
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/80 rounded-full z-50 select-none pointer-events-none" />
          </div>
        )}

        {mode === 'android' && (
          /* Pixel 8 Pro frame */
          <div className="relative mx-auto w-[393px] h-[815px] bg-black rounded-[42px] shadow-[0_0_60px_rgba(0,0,0,0.8)] border-[10px] border-slate-700 p-1.5 flex flex-col overflow-hidden ring-1 ring-slate-600/50">
            {/* Pinhole Camera */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 w-4.5 h-4.5 bg-black rounded-full z-50 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-900" />
            </div>

            {/* Android Status Bar */}
            <div className="h-8 w-full flex items-center justify-between px-6 pt-1 text-xs text-white font-medium z-40 select-none bg-slate-950">
              <span className="text-xs">{time}</span>
              <div className="flex items-center gap-1.5">
                <Signal className="w-3.5 h-3.5 text-slate-300" />
                <Wifi className="w-3.5 h-3.5 text-slate-300" />
                <Battery className="w-4 h-4 text-emerald-400" />
              </div>
            </div>

            {/* Screen Content */}
            <div className="flex-1 bg-slate-950 rounded-[30px] overflow-hidden relative flex flex-col">
              {children}
            </div>

            {/* Android Soft Nav Bar Indicator */}
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-24 h-1 bg-slate-400/50 rounded-full z-50 select-none pointer-events-none" />
          </div>
        )}

        {mode === 'web' && (
          /* Normal responsive browser wrap */
          <div className="w-full max-w-5xl h-[810px] bg-slate-950 rounded-2xl border border-slate-800 shadow-[0_15px_40px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden">
            {/* Browser chrome */}
            <div className="h-10 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4 select-none">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
              </div>
              <div className="flex-1 max-w-md mx-4 bg-slate-950/80 border border-slate-800 px-3 py-1 rounded-lg text-xs text-slate-400 text-center truncate">
                https://easyfind0-storefront-ssl.api/explore
              </div>
              <div className="w-16" />
            </div>

            <div className="flex-1 relative overflow-auto bg-slate-950">
              {children}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
