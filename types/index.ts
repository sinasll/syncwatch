export interface RoomMember {
  id: string;
  name: string;
  joinedAt: string;
  isHost: boolean;
  isCoHost: boolean;
}

export interface ChatMessage {
  $id: string;
  roomCode: string;
  userId: string;
  username: string;
  message: string;
  timestamp: string;
}

export interface Room {
  $id: string;
  code: string;
  hostId: string;
  hostName: string;
  coHostIds: string[];
  mediaUrl: string;
  mediaType: 'youtube' | 'embed' | 'direct' | 'unknown';
  playbackState: 'playing' | 'paused';
  currentTime: number;
  lastSync: string;
  members: RoomMember[];
  createdAt: string;
  updatedAt: string;
}

export interface User {
  $id: string;
  name: string;
  email?: string;
}

export type ViewMode = 'landing' | 'create' | 'join' | 'room';