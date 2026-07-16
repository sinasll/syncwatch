import { Client, Account, Databases, Realtime, ID, Query } from 'appwrite';

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1')
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '');

export const account = new Account(client);
export const databases = new Databases(client);
export const realtime = new Realtime(client);

export const DATABASE_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || '';
export const ROOMS_COLLECTION_ID = process.env.NEXT_PUBLIC_APPWRITE_ROOMS_COLLECTION || 'rooms';
export const CHAT_COLLECTION_ID = process.env.NEXT_PUBLIC_APPWRITE_CHAT_COLLECTION || 'chat';

// Helper to generate room code
export const generateRoomCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

export const detectMediaType = (url: string): 'youtube' | 'embed' | 'direct' | 'unknown' => {
  if (!url) return 'unknown';
  
  const lower = url.toLowerCase();
  
  // YouTube
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return 'youtube';
  }
  
  // Common embeddable video sources
  if (
    lower.includes('vimeo.com') ||
    lower.includes('dailymotion.com') ||
    lower.includes('twitch.tv') ||
    lower.includes('streamable.com') ||
    lower.includes('drive.google.com') ||
    lower.includes('dropbox.com') ||
    lower.includes('beenar.net') ||
    lower.match(/\.(mp4|webm|ogg|mov)$/i)
  ) {
    return 'embed';
  }
  
  // Direct video files
  if (lower.match(/\.(mp4|webm|ogg)$/i)) {
    return 'direct';
  }
  
  return 'embed';
};

export const getYouTubeEmbedUrl = (url: string): string => {
  let videoId = '';
  
  if (url.includes('youtu.be/')) {
    videoId = url.split('youtu.be/')[1]?.split('?')[0] || '';
  } else if (url.includes('youtube.com/watch')) {
    const urlObj = new URL(url);
    videoId = urlObj.searchParams.get('v') || '';
  } else if (url.includes('youtube.com/embed/')) {
    videoId = url.split('youtube.com/embed/')[1]?.split('?')[0] || '';
  }
  
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&autoplay=0&controls=1&rel=0&modestbranding=1`;
  }
  
  return url;
};

// Safe embed URL helper
export const getSafeEmbedUrl = (url: string): string => {
  const type = detectMediaType(url);
  
  if (type === 'youtube') {
    return getYouTubeEmbedUrl(url);
  }
  
  // For other embeds, return as-is (user responsibility for valid embeds)
  return url;
};