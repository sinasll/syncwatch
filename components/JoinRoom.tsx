'use client';

import React, { useState } from 'react';
import { ArrowLeft, Users } from 'lucide-react';
import { databases, DATABASE_ID, ROOMS_COLLECTION_ID } from '../lib/appwrite';
import { Query } from 'appwrite';
import { toast } from 'sonner';

interface JoinRoomProps {
  onRoomJoined: (code: string, userId: string, userName: string) => void;
  onBack: () => void;
}

export default function JoinRoom({ onRoomJoined, onBack }: JoinRoomProps) {
  const [roomCode, setRoomCode] = useState('');
  const [userName, setUserName] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const handleJoin = async () => {
    if (!userName.trim()) {
      toast.error('Please enter your name');
      return;
    }
    if (!roomCode.trim()) {
      toast.error('Please enter a room code');
      return;
    }

    const code = roomCode.trim().toUpperCase();
    setIsJoining(true);

    try {
      const rooms = await databases.listDocuments(
        DATABASE_ID,
        ROOMS_COLLECTION_ID,
        [Query.equal('code', code), Query.limit(1)]
      );

      if (rooms.documents.length === 0) {
        toast.error('Room not found');
        setIsJoining(false);
        return;
      }

      const room = rooms.documents[0];
      const userId = `guest-${Date.now()}`;
      
      onRoomJoined(code, userId, userName.trim());
    } catch (error: any) {
      console.error(error);
      toast.error('Failed to join room');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <button 
          onClick={onBack} 
          className="flex items-center gap-2 text-sm text-[#a1a1aa] hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to home
        </button>

        <div className="card p-9">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-9 h-9 bg-[#3b82f6] rounded-2xl flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-3xl tracking-tighter">Join room</div>
              <div className="text-[#a1a1aa] text-sm">Enter the room code</div>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-xs font-medium tracking-widest text-[#a1a1aa] mb-2">YOUR NAME</label>
              <input 
                type="text" 
                value={userName} 
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Taylor Kim" 
                className="input" 
              />
            </div>

            <div>
              <label className="block text-xs font-medium tracking-widest text-[#a1a1aa] mb-2">ROOM CODE</label>
              <input 
                type="text" 
                value={roomCode} 
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="ABC123" 
                maxLength={6}
                className="input text-center tracking-[6px] font-mono text-2xl" 
              />
              <p className="text-xs text-[#a1a1aa] mt-2 text-center">6 character code</p>
            </div>

            <button 
              onClick={handleJoin} 
              disabled={isJoining}
              className="btn btn-primary w-full py-4 text-base mt-4"
            >
              {isJoining ? 'Joining...' : 'Join watch party'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
