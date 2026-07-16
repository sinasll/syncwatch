'use client';

import React from 'react';
import { Play, Users, Zap, Shield, Clock } from 'lucide-react';

interface LandingPageProps {
  onCreateRoom: () => void;
  onJoinRoom: () => void;
}

export default function LandingPage({ onCreateRoom, onJoinRoom }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Navbar */}
      <nav className="border-b border-[#27272f] bg-[#0a0a0f]/95 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 flex h-20 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#3b82f6] rounded-xl flex items-center justify-center">
              <Play className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-xl tracking-tight">SyncWatch</div>
              <div className="text-[10px] text-[#a1a1aa] -mt-1">WATCH TOGETHER</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={onJoinRoom}
              className="btn btn-secondary px-6 py-2.5 text-sm"
            >
              Join a room
            </button>
            <button 
              onClick={onCreateRoom}
              className="btn btn-primary px-6 py-2.5 text-sm"
            >
              Create room
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-5xl mx-auto px-6 pt-20 pb-24 text-center">
        <div className="inline-block px-4 py-1.5 rounded-full bg-[#16161c] text-xs tracking-[1.5px] font-medium mb-6 border border-[#27272f]">
          REAL-TIME • FREE • NO LIMITS
        </div>
        
        <h1 className="text-7xl sm:text-8xl font-semibold tracking-tighter leading-none mb-6">
          Watch together.<br />Perfectly synced.
        </h1>
        
        <p className="max-w-lg mx-auto text-2xl text-[#a1a1aa] tracking-tight mb-12">
          Create instant watch parties. Everyone sees the same thing at the same time.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button 
            onClick={onCreateRoom}
            className="btn btn-primary px-10 py-4 text-lg flex items-center justify-center gap-3 group"
          >
            <Play className="w-5 h-5 group-hover:scale-110 transition" /> 
            Start a watch party
          </button>
          <button 
            onClick={onJoinRoom}
            className="btn btn-secondary px-10 py-4 text-lg"
          >
            I have a room code
          </button>
        </div>

        <div className="mt-16 flex justify-center gap-10 text-sm text-[#a1a1aa]">
          <div className="flex items-center gap-2"><Users className="w-4 h-4" /> Unlimited viewers</div>
          <div className="flex items-center gap-2"><Zap className="w-4 h-4" /> Instant sync</div>
          <div className="flex items-center gap-2"><Shield className="w-4 h-4" /> Private rooms</div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-7xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: <Play className="w-6 h-6" />,
              title: "Any content",
              desc: "YouTube, Vimeo, direct video links, or any embeddable media. Works instantly."
            },
            {
              icon: <Clock className="w-6 h-6" />,
              title: "Perfect sync",
              desc: "Real-time playback sync with host controls. New joiners instantly catch up."
            },
            {
              icon: <Users className="w-6 h-6" />,
              title: "Built for groups",
              desc: "Host + co-host permissions. Live chat. Member list. Reconnect recovery."
            }
          ].map((feature, i) => (
            <div key={i} className="card p-8">
              <div className="text-[#3b82f6] mb-6">{feature.icon}</div>
              <h3 className="font-semibold text-xl mb-3 tracking-tight">{feature.title}</h3>
              <p className="text-[#a1a1aa] leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Trust footer */}
      <div className="border-t border-[#27272f] py-8 text-center">
        <div className="text-xs text-[#a1a1aa]">
          Built with Appwrite Realtime • No sign-up required for guests • Production-ready
        </div>
      </div>
    </div>
  );
}
