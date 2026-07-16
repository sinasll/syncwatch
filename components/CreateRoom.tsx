'use client';

import React, { useState } from 'react';
import { ArrowLeft, Play, Users } from 'lucide-react';
import { generateRoomCode, detectMediaType } from '../lib/appwrite';
import { databases, DATABASE_ID, ROOMS_COLLECTION_ID } from '../lib/appwrite';
import { ID } from 'appwrite';
import { toast } from 'sonner';

interface CreateRoomProps {
  onRoomCreated: (code: string, userId: string, userName: string) => void;
  onBack: () => void;
}

export default function CreateRoom({ onRoomCreated, onBack }: CreateRoomProps) {
  const [roomName, setRoomName] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [hostName, setHostName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!hostName.trim()) {
      toast.error('Please enter your name');
      return;
    }
    if (!mediaUrl.trim()) {
      toast.error('Please enter a media link');
      return;
    }

    setIsCreating(true);

    try {
      const code = generateRoomCode();
      const hostId = ID.unique();
      const now = new Date().toISOString();
      
      const mediaType = detectMediaType(mediaUrl);

      const room = await databases.createDocument(
        DATABASE_ID,
        ROOMS_COLLECTION_ID,
        ID.unique(),
        {
          code,
          hostId,
          hostName: hostName.trim(),
          coHostIds: [],
          mediaUrl: mediaUrl.trim(),
          mediaType,
          playbackState: 'paused',
          currentTime: 0,
          lastSync: now,
          members: JSON.stringify([{
            id: hostId,
            name: hostName.trim(),
            joinedAt: now,
            isHost: true,
            isCoHost: false
          }]),
          createdAt: now,
          updatedAt: now
        }
      );

      toast.success('Room created! Share the link.');
      onRoomCreated(code, hostId, hostName.trim());
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'Failed to create room');
    } finally {
      setIsCreating(false);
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
              <Play className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-3xl tracking-tighter">Create room</div>
              <div className="text-[#a1a1aa] text-sm">Start a new watch party</div>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-xs font-medium tracking-widest text-[#a1a1aa] mb-2">YOUR NAME</label>
              <input 
                type="text" 
                value={hostName} 
                onChange={(e) => setHostName(e.target.value)}
                placeholder="Alex Rivera" 
                className="input" 
              />
            </div>

            <div>
              <label className="block text-xs font-medium tracking-widest text-[#a1a1aa] mb-2">MEDIA LINK</label>
              <input 
                type="text" 
                value={mediaUrl} 
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..." 
                className="input" 
              />
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-[#a1a1aa]">Supports YouTube • Vimeo • Beenar • any embed</p>
                <button 
                  type="button" 
                  onClick={() => setMediaUrl('https://beenar.net/detail-cowatching/2510?series=true')}
                  className="text-[10px] px-3 py-px rounded bg-[#27272f] hover:bg-[#3b82f6] hover:text-white transition text-[#a1a1aa]"
                >
                  Try Beenar example
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium tracking-widest text-[#a1a1aa] mb-2">ROOM NAME (OPTIONAL)</label>
              <input 
                type="text" 
                value={roomName} 
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Friday movie night" 
                className="input" 
              />
            </div>

            <button 
              onClick={handleCreate} 
              disabled={isCreating}
              className="btn btn-primary w-full py-4 text-base mt-4"
            >
              {isCreating ? 'Creating room...' : 'Create watch party'}
            </button>
          </div>
        </div>

        <div className="text-center mt-6 text-xs text-[#a1a1aa]">
          Your room will be private. Only people with the code or link can join.
        </div>
      </div>
    </div>
  );
}
