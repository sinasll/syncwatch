'use client';

import React, { useState } from 'react';
import LandingPage from '../components/LandingPage';
import CreateRoom from '../components/CreateRoom';
import JoinRoom from '../components/JoinRoom';
import Room from '../components/Room';
import { ViewMode } from '../types';

export default function WatchPartyApp() {
  const [view, setView] = useState<ViewMode>('landing');
  const [roomCode, setRoomCode] = useState('');
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');

  const handleCreateRoom = (code: string, uid: string, uname: string) => {
    setRoomCode(code);
    setUserId(uid);
    setUserName(uname);
    setView('room');
  };

  const handleJoinRoom = (code: string, uid: string, uname: string) => {
    setRoomCode(code);
    setUserId(uid);
    setUserName(uname);
    setView('room');
  };

  const handleBackToLanding = () => {
    setView('landing');
    setRoomCode('');
    setUserId('');
    setUserName('');
  };

  const goToCreate = () => setView('create');
  const goToJoin = () => setView('join');

  return (
    <>
      {view === 'landing' && (
        <LandingPage onCreateRoom={goToCreate} onJoinRoom={goToJoin} />
      )}
      
      {view === 'create' && (
        <CreateRoom onRoomCreated={handleCreateRoom} onBack={handleBackToLanding} />
      )}
      
      {view === 'join' && (
        <JoinRoom onRoomJoined={handleJoinRoom} onBack={handleBackToLanding} />
      )}
      
      {view === 'room' && roomCode && userId && userName && (
        <Room 
          roomCode={roomCode} 
          userId={userId} 
          userName={userName} 
          onLeave={handleBackToLanding} 
        />
      )}
    </>
  );
}
