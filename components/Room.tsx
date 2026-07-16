'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, Pause, Users, MessageCircle, Copy, ArrowLeft, Settings, 
  Clock, UserCheck, UserPlus 
} from 'lucide-react';
// Using iframe-based YouTube for stability and better type safety
import { databases, DATABASE_ID, ROOMS_COLLECTION_ID, CHAT_COLLECTION_ID, realtime, getSafeEmbedUrl, detectMediaType } from '../lib/appwrite';
import { ID, Query, Permission, Role } from 'appwrite';
import type { Room, RoomMember, ChatMessage } from '../types';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface RoomProps {
  roomCode: string;
  userId: string;
  userName: string;
  onLeave: () => void;
}

export default function Room({ roomCode, userId, userName, onLeave }: RoomProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [isCoHost, setIsCoHost] = useState(false);
  const [canControl, setCanControl] = useState(false);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [playerReady, setPlayerReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState(0);
  const [showChat, setShowChat] = useState(true);
  const [embedUrl, setEmbedUrl] = useState('');
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing'>('synced');

  const playerRef = useRef<any>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const chatUnsubscribeRef = useRef<(() => void) | null>(null);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSeekRef = useRef(0);

  // Load initial room data
  const loadRoom = useCallback(async () => {
    try {
      const rooms = await databases.listDocuments(
        DATABASE_ID,
        ROOMS_COLLECTION_ID,
        [Query.equal('code', roomCode), Query.limit(1)]
      );

      if (rooms.documents.length === 0) {
        toast.error('Room not found');
        onLeave();
        return;
      }

      const roomData = rooms.documents[0];
      const parsedRoom: Room = {
        $id: roomData.$id,
        code: roomData.code,
        hostId: roomData.hostId,
        hostName: roomData.hostName,
        coHostIds: roomData.coHostIds || [],
        mediaUrl: roomData.mediaUrl,
        mediaType: roomData.mediaType,
        playbackState: roomData.playbackState,
        currentTime: roomData.currentTime || 0,
        lastSync: roomData.lastSync,
        members: JSON.parse(roomData.members || '[]'),
        createdAt: roomData.createdAt,
        updatedAt: roomData.updatedAt,
      };

      setRoom(parsedRoom);
      
      const mediaUrl = parsedRoom.mediaUrl;
      const type = detectMediaType(mediaUrl);
      const safeUrl = getSafeEmbedUrl(mediaUrl);
      setEmbedUrl(safeUrl);

      // Check user role
      const currentMember = parsedRoom.members.find(m => m.id === userId);
      const isHostUser = parsedRoom.hostId === userId;
      const isCoHostUser = parsedRoom.coHostIds.includes(userId);
      
      setIsHost(isHostUser);
      setIsCoHost(isCoHostUser);
      setCanControl(isHostUser || isCoHostUser);

      // Join as member if not already present
      if (!currentMember) {
        await joinRoom(parsedRoom);
      } else {
        setMembers(parsedRoom.members);
      }

      // Load chat messages
      await loadChatMessages();

      setIsPlaying(parsedRoom.playbackState === 'playing');
      setCurrentTime(parsedRoom.currentTime || 0);

      setLoading(false);
    } catch (error) {
      console.error('Error loading room:', error);
      toast.error('Failed to load room');
      onLeave();
    }
  }, [roomCode, userId, onLeave]);

  const joinRoom = async (currentRoom: Room) => {
    try {
      const newMember: RoomMember = {
        id: userId,
        name: userName,
        joinedAt: new Date().toISOString(),
        isHost: false,
        isCoHost: false,
      };

      const updatedMembers = [...currentRoom.members, newMember];

      await databases.updateDocument(
        DATABASE_ID,
        ROOMS_COLLECTION_ID,
        currentRoom.$id,
        {
          members: JSON.stringify(updatedMembers),
          updatedAt: new Date().toISOString(),
        }
      );

      setMembers(updatedMembers);
    } catch (error) {
      console.error('Error joining room:', error);
    }
  };

  const loadChatMessages = async () => {
    try {
      const chatDocs = await databases.listDocuments(
        DATABASE_ID,
        CHAT_COLLECTION_ID,
        [
          Query.equal('roomCode', roomCode),
          Query.orderAsc('timestamp'),
          Query.limit(50)
        ]
      );

      setMessages(chatDocs.documents.map(doc => ({
        $id: doc.$id,
        roomCode: doc.roomCode,
        userId: doc.userId,
        username: doc.username,
        message: doc.message,
        timestamp: doc.timestamp,
      })) as ChatMessage[]);
    } catch (error) {
      console.error('Error loading chat:', error);
    }
  };

  // Setup realtime subscriptions
  const setupRealtime = useCallback(() => {
    // Room subscription
    const roomChannel = `databases.${DATABASE_ID}.collections.${ROOMS_COLLECTION_ID}.documents`;
    
    realtime.subscribe(roomChannel, (response: any) => {
      if (response.events.includes('databases.*.collections.*.documents.*.update')) {
        const updatedDoc = response.payload;
        
        if (updatedDoc.code === roomCode) {
          const parsedRoom: Room = {
            $id: updatedDoc.$id,
            code: updatedDoc.code,
            hostId: updatedDoc.hostId,
            hostName: updatedDoc.hostName,
            coHostIds: updatedDoc.coHostIds || [],
            mediaUrl: updatedDoc.mediaUrl,
            mediaType: updatedDoc.mediaType,
            playbackState: updatedDoc.playbackState,
            currentTime: updatedDoc.currentTime || 0,
            lastSync: updatedDoc.lastSync,
            members: JSON.parse(updatedDoc.members || '[]'),
            createdAt: updatedDoc.createdAt,
            updatedAt: updatedDoc.updatedAt,
          };

          setRoom(parsedRoom);
          setMembers(parsedRoom.members);

          // Sync playback state
          const shouldSync = Math.abs((parsedRoom.currentTime || 0) - currentTime) > 3;
          
          if (shouldSync && !canControl) {
            setSyncStatus('syncing');
            
            // Only try seekTo if this is a YouTube player (ReactPlayer)
            if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
              try {
                if (parsedRoom.playbackState === 'playing' && !isPlaying) {
                  playerRef.current.seekTo(parsedRoom.currentTime || 0);
                  playerRef.current.getInternalPlayer?.()?.playVideo?.();
                } else if (parsedRoom.playbackState === 'paused') {
                  playerRef.current.seekTo(parsedRoom.currentTime || 0);
                  playerRef.current.getInternalPlayer?.()?.pauseVideo?.();
                } else {
                  playerRef.current.seekTo(parsedRoom.currentTime || 0);
                }
              } catch (e) {}
            }
            
            setIsPlaying(parsedRoom.playbackState === 'playing');
            setCurrentTime(parsedRoom.currentTime || 0);
            
            setTimeout(() => setSyncStatus('synced'), 1200);
          }
        }
      }
    });

    // Chat subscription
    const chatChannel = `databases.${DATABASE_ID}.collections.${CHAT_COLLECTION_ID}.documents`;
    
    realtime.subscribe(chatChannel, (response: any) => {
      if (response.events.includes('databases.*.collections.*.documents.*.create')) {
        const newMessage = response.payload as ChatMessage;
        if (newMessage.roomCode === roomCode) {
          setMessages(prev => [...prev, newMessage]);
          
          // Scroll to bottom
          setTimeout(() => {
            if (chatContainerRef.current) {
              chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
            }
          }, 100);
        }
      }
    });
  }, [roomCode, currentTime, canControl, isPlaying]);

  // Update room state (only when changes occur)
  const updateRoomState = async (updates: Partial<Room>) => {
    if (!room || !canControl) return;

    try {
      const updateData: any = {
        ...updates,
        updatedAt: new Date().toISOString(),
        lastSync: new Date().toISOString(),
      };

      if (updates.members) {
        updateData.members = JSON.stringify(updates.members);
      }

      await databases.updateDocument(
        DATABASE_ID,
        ROOMS_COLLECTION_ID,
        room.$id,
        updateData
      );
    } catch (error: any) {
      console.error('Update error:', error);
      if (!error.message?.includes('already')) {
        toast.error('Sync error. Retrying...');
      }
    }
  };

  // Player event handlers
  const handleProgress = useCallback((state: any) => {
    if (!canControl) return;
    
    const newTime = state.playedSeconds;
    setCurrentTime(newTime);

    // Throttle DB writes - only sync every 8 seconds or on significant change
    const now = Date.now();
    if (now - lastSeekRef.current > 8000) {
      lastSeekRef.current = now;
      
      if (room) {
        updateRoomState({
          currentTime: newTime,
          lastSync: new Date().toISOString(),
        } as any);
      }
    }
  }, [canControl, room]);

  const handlePlay = useCallback(() => {
    if (!canControl || !room) return;

    setIsPlaying(true);
    updateRoomState({
      playbackState: 'playing',
      currentTime: currentTime,
    } as any);
  }, [canControl, room, currentTime]);

  const handlePause = useCallback(() => {
    if (!canControl || !room) return;

    setIsPlaying(false);
    updateRoomState({
      playbackState: 'paused',
      currentTime: currentTime,
    } as any);
  }, [canControl, room, currentTime]);

  const handleSeek = useCallback((seconds: number) => {
    if (!canControl || !room) return;

    setCurrentTime(seconds);
    lastSeekRef.current = Date.now();

    updateRoomState({
      currentTime: seconds,
      playbackState: isPlaying ? 'playing' : 'paused',
    } as any);
  }, [canControl, room, isPlaying]);

  const togglePlay = () => {
    if (!canControl || !playerRef.current) return;

    if (isPlaying) {
      playerRef.current.getInternalPlayer()?.pauseVideo?.();
      handlePause();
    } else {
      playerRef.current.getInternalPlayer()?.playVideo?.();
      handlePlay();
    }
  };

  const seekTo = (seconds: number) => {
    if (!playerRef.current || !canControl) return;
    
    playerRef.current.seekTo(seconds);
    handleSeek(seconds);
  };

  // Chat functionality
  const sendMessage = async () => {
    if (!chatInput.trim() || !room) return;

    try {
      await databases.createDocument(
        DATABASE_ID,
        CHAT_COLLECTION_ID,
        ID.unique(),
        {
          roomCode,
          userId,
          username: userName,
          message: chatInput.trim(),
          timestamp: new Date().toISOString(),
        }
      );

      setChatInput('');
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  const handleChatKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Copy room link
  const copyRoomLink = () => {
    const url = `${window.location.origin}/room/${roomCode}`;
    navigator.clipboard.writeText(url);
    toast.success('Room link copied!');
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    toast.success('Room code copied!');
  };

  // Leave room
  const handleLeave = async () => {
    try {
      if (room && !isHost) {
        const updatedMembers = members.filter(m => m.id !== userId);
        
        await databases.updateDocument(
          DATABASE_ID,
          ROOMS_COLLECTION_ID,
          room.$id,
          {
            members: JSON.stringify(updatedMembers),
            updatedAt: new Date().toISOString(),
          }
        );
      }
    } catch (error) {
      console.error(error);
    }
    
    if (unsubscribeRef.current) unsubscribeRef.current();
    if (chatUnsubscribeRef.current) chatUnsubscribeRef.current();
    onLeave();
  };

  // Make user co-host
  const makeCoHost = async (memberId: string) => {
    if (!room || !isHost) return;

    const updatedCoHosts = [...room.coHostIds, memberId];
    const updatedMembers = members.map(m => 
      m.id === memberId ? { ...m, isCoHost: true } : m
    );

    try {
      await updateRoomState({
        coHostIds: updatedCoHosts,
        members: updatedMembers,
      } as any);
      toast.success('Co-host added');
    } catch (error) {
      toast.error('Failed to update co-host');
    }
  };

  // Remove co-host
  const removeCoHost = async (memberId: string) => {
    if (!room || !isHost) return;

    const updatedCoHosts = room.coHostIds.filter(id => id !== memberId);
    const updatedMembers = members.map(m => 
      m.id === memberId ? { ...m, isCoHost: false } : m
    );

    try {
      await updateRoomState({
        coHostIds: updatedCoHosts,
        members: updatedMembers,
      } as any);
    } catch (error) {
      toast.error('Failed to remove co-host');
    }
  };

  // Effect: load room + realtime
  useEffect(() => {
    loadRoom();
    return () => {
      if (unsubscribeRef.current) unsubscribeRef.current();
      if (chatUnsubscribeRef.current) chatUnsubscribeRef.current();
    };
  }, [loadRoom]);

  // Setup realtime once room is loaded
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    
    if (room && !loading) {
      cleanup = setupRealtime() as any;
    }
    
    return () => {
      if (cleanup) cleanup();
    };
  }, [room, loading, setupRealtime]);

  // Auto scroll chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Sync player on initial load (YouTube only)
  useEffect(() => {
    if (!room || !playerRef.current || !playerReady) return;
    
    const isYoutube = room.mediaUrl.includes('youtube') || room.mediaUrl.includes('youtu.be');
    
    if (isYoutube && typeof playerRef.current.seekTo === 'function') {
      const time = room.currentTime || 0;
      playerRef.current.seekTo(time);
      
      if (room.playbackState === 'playing') {
        setIsPlaying(true);
      }
    }
  }, [room, playerReady]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#3b82f6] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <div className="text-[#a1a1aa]">Connecting to room...</div>
        </div>
      </div>
    );
  }

  if (!room) return null;

  const mediaType = detectMediaType(room.mediaUrl);
  const isBeenar = room.mediaUrl.includes('beenar.net');

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex flex-col">
      {/* Top Bar */}
      <div className="border-b border-[#27272f] bg-[#0a0a0f]/95 backdrop-blur-xl z-50">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={handleLeave} className="flex items-center gap-2 text-sm hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" /> Leave
            </button>
            
            <div className="h-4 w-px bg-[#27272f]" />
            
            <div>
              <div className="font-semibold tracking-tight flex items-center gap-2">
                {room.hostName}&apos;s room
                <div className="px-2 py-px text-[10px] bg-[#27272f] rounded font-mono tracking-[2px] text-[#a1a1aa]">{roomCode}</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-[#a1a1aa]">
              <Users className="w-4 h-4" /> {members.length} watching
            </div>
            
            <button onClick={copyRoomLink} className="btn btn-secondary text-xs px-4 py-2 flex items-center gap-2">
              <Copy className="w-3.5 h-3.5" /> Share
            </button>
            
            <button onClick={copyRoomCode} className="btn btn-secondary text-xs px-4 py-2 font-mono">
              {roomCode}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full px-5 pt-8 pb-10">
        <div className="room-grid">
          {/* VIDEO SECTION */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <div className="font-semibold text-2xl tracking-tighter">Now watching</div>
                  {syncStatus === 'syncing' && (
                    <div className="flex items-center gap-1.5 text-xs text-[#3b82f6]">
                      <div className="w-1.5 h-1.5 bg-[#3b82f6] rounded-full sync-dot" /> Syncing
                    </div>
                  )}
                </div>
                <div className="text-xs text-[#a1a1aa] mt-px">Source: {mediaType}</div>
              </div>

              {canControl && (
                <div className="flex items-center gap-2">
                  <div className="text-xs px-3 py-1 rounded-full bg-[#16161c] border border-[#27272f] flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-[#22c55e] rounded-full" /> HOST CONTROLS
                  </div>
                </div>
              )}
            </div>

            {/* PLAYER - YouTube + Embed Support (Production Stable) */}
            <div className="player-container bg-black">
              {mediaType === 'youtube' ? (
                <iframe
                  ref={playerRef}
                  src={embedUrl + (embedUrl.includes('?') ? '&' : '?') + 'enablejsapi=1&autoplay=0&controls=1&modestbranding=1&rel=0'}
                  width="100%"
                  height="100%"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="embed-frame"
                  onLoad={() => setPlayerReady(true)}
                />
              ) : mediaType === 'embed' ? (
                <iframe
                  src={embedUrl}
                  width="100%"
                  height="100%"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="embed-frame"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-top-navigation"
                  onLoad={() => setPlayerReady(true)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-black text-[#a1a1aa]">
                  <div className="text-center px-8">
                    <div className="mb-4">Direct video link</div>
                    <a href={room.mediaUrl} target="_blank" rel="noopener noreferrer" className="text-[#3b82f6] hover:underline text-sm">Open video in new tab →</a>
                  </div>
                </div>
              )}
            </div>

            {/* HOST CONTROLS — Only show seek for YouTube */}
            {canControl && mediaType === 'youtube' && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={togglePlay} 
                    className="control-btn"
                  >
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>
                  
                  <div className="flex items-center gap-1 text-xs text-[#a1a1aa]">
                    <Clock className="w-3.5 h-3.5" /> 
                    {Math.floor(currentTime)}s
                  </div>
                </div>

                <div className="flex gap-2">
                  <button onClick={() => seekTo(currentTime - 15)} className="btn btn-secondary px-5 text-sm">-15s</button>
                  <button onClick={() => seekTo(currentTime + 15)} className="btn btn-secondary px-5 text-sm">+15s</button>
                  <button onClick={() => seekTo(0)} className="btn btn-secondary px-5 text-sm">Reset</button>
                </div>
              </div>
            )}

            {!canControl && (
              <div className="mt-4 px-4 py-3 bg-[#16161c] border border-[#27272f] rounded-2xl text-xs text-[#a1a1aa] flex items-center justify-center gap-2">
                <UserCheck className="w-4 h-4" /> Watching in sync. Only the host can control playback.
              </div>
            )}
          </div>

          {/* SIDEBAR: MEMBERS + CHAT */}
          <div className="flex flex-col gap-6">
            {/* Members */}
            <div className="card p-5">
              <div className="flex justify-between items-center mb-4 px-1">
                <div className="font-semibold flex items-center gap-2 text-sm">
                  <Users className="w-4 h-4" /> IN ROOM ({members.length})
                </div>
              </div>

              <div className="space-y-1 max-h-[180px] overflow-auto pr-1">
                {members.map((member) => (
                  <div key={member.id} className="member group">
                    <div className="w-8 h-8 bg-[#27272f] rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0">
                      {member.name[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">{member.name}</span>
                        {member.id === room.hostId && <span className="badge badge-host">HOST</span>}
                        {member.isCoHost && <span className="badge badge-cohost">CO-HOST</span>}
                      </div>
                    </div>

                    {isHost && member.id !== userId && (
                      <div className="opacity-0 group-hover:opacity-100 transition flex gap-1">
                        {!member.isCoHost ? (
                          <button onClick={() => makeCoHost(member.id)} className="text-[#3b82f6] hover:text-white p-1">
                            <UserPlus className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button onClick={() => removeCoHost(member.id)} className="text-[#ef4444] hover:text-white p-1">
                            <UserCheck className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Chat */}
            <div className="card flex-1 flex flex-col min-h-[380px]">
              <div className="px-5 pt-5 pb-3 border-b border-[#27272f] flex items-center justify-between">
                <div className="font-semibold flex items-center gap-2 text-sm">
                  <MessageCircle className="w-4 h-4" /> CHAT
                </div>
                <button 
                  onClick={() => setShowChat(!showChat)} 
                  className="text-xs text-[#a1a1aa] hover:text-white"
                >
                  {showChat ? 'Hide' : 'Show'}
                </button>
              </div>

              {showChat && (
                <>
                  <div ref={chatContainerRef} className="chat-messages flex-1">
                    {messages.length === 0 && (
                      <div className="text-center text-[#a1a1aa] text-sm py-8">No messages yet.</div>
                    )}
                    {messages.map((msg, index) => (
                      <div 
                        key={index} 
                        className={`chat-message flex flex-col ${msg.userId === userId ? 'chat-message-host ml-auto' : 'chat-message-user'}`}
                      >
                        <div className="text-[10px] opacity-75 mb-px tracking-wide">
                          {msg.username}
                        </div>
                        <div>{msg.message}</div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 border-t border-[#27272f]">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={handleChatKeyDown}
                        placeholder="Send a message..."
                        className="input flex-1 py-3 text-sm"
                      />
                      <button 
                        onClick={sendMessage} 
                        disabled={!chatInput.trim()}
                        className="btn btn-primary px-5"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-8 text-center text-[10px] text-[#a1a1aa]">
          Room created {format(new Date(room.createdAt), 'MMM dd, HH:mm')} • Real-time sync powered by Appwrite
        </div>
      </div>
    </div>
  );
}
