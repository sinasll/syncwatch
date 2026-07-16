'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import JoinRoom from '../../../components/JoinRoom';
import Room from '../../../components/Room';

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const roomCode = params.code?.toUpperCase() || '';
  
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [hasJoined, setHasJoined] = useState(false);

  const handleJoin = (code: string, uid: string, uname: string) => {
    setUserId(uid);
    setUserName(uname);
    setHasJoined(true);
  };

  const handleLeave = () => {
    setHasJoined(false);
    setUserId('');
    setUserName('');
    // Go back to landing
    window.location.href = '/';
  };

  if (!roomCode) {
    return <div className="min-h-screen flex items-center justify-center">Invalid room</div>;
  }

  if (!hasJoined) {
    return (
      <JoinRoom 
        onRoomJoined={handleJoin} 
        onBack={() => window.location.href = '/'} 
      />
    );
  }

  return (
    <Room 
      roomCode={roomCode} 
      userId={userId} 
      userName={userName} 
      onLeave={handleLeave} 
    />
  );
}
