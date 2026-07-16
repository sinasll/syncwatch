# Appwrite Setup Guide for SyncWatch

Follow these exact steps to get SyncWatch running in production.

## 1. Create Appwrite Project

1. Go to https://cloud.appwrite.io
2. Create a new project
3. Note your **Project ID** (you'll need it)

## 2. Create Database

1. Go to **Databases**
2. Create a new database
3. Note the **Database ID**

## 3. Create Collections

### Rooms Collection (`rooms`)

- **Collection ID**: `rooms`
- **Permissions**: 
  - Read: `any`
  - Write: `any`

**Attributes**:

| Name          | Type      | Size | Required | Default | Array |
|---------------|-----------|------|----------|---------|-------|
| code          | String    | 10   | Yes      | —       | No    |
| hostId        | String    | 36   | Yes      | —       | No    |
| hostName      | String    | 64   | Yes      | —       | No    |
| coHostIds     | String    | 255  | No       | —       | Yes   |
| mediaUrl      | String    | 512  | Yes      | —       | No    |
| mediaType     | String    | 20   | Yes      | —       | No    |
| playbackState | String    | 10   | Yes      | paused  | No    |
| currentTime   | Float     | —    | No       | 0       | No    |
| lastSync      | DateTime  | —    | Yes      | —       | No    |
| members       | String    | 4096 | Yes      | —       | No    |
| createdAt     | DateTime  | —    | Yes      | —       | No    |
| updatedAt     | DateTime  | —    | Yes      | —       | No    |

### Chat Collection (`chat`)

- **Collection ID**: `chat`
- **Permissions**: 
  - Read: `any`
  - Write: `any`

**Attributes**:

| Name       | Type      | Size | Required | Default | Array |
|------------|-----------|------|----------|---------|-------|
| roomCode   | String    | 10   | Yes      | —       | No    |
| userId     | String    | 36   | Yes      | —       | No    |
| username   | String    | 64   | Yes      | —       | No    |
| message    | String    | 500  | Yes      | —       | No    |
| timestamp  | DateTime  | —    | Yes      | —       | No    |

## 4. Add Realtime

Realtime is enabled automatically once permissions are set to `any`.

## 5. Environment Variables

Add the following to `.env.local`:

```env
NEXT_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
NEXT_PUBLIC_APPWRITE_PROJECT_ID=your-project-id-here
NEXT_PUBLIC_APPWRITE_DATABASE_ID=your-database-id-here
NEXT_PUBLIC_APPWRITE_ROOMS_COLLECTION=rooms
NEXT_PUBLIC_APPWRITE_CHAT_COLLECTION=chat
```

## 6. Done!

You now have a fully production-ready watch party app.

The app uses **zero Appwrite Functions** for core functionality, staying extremely efficient on free tier.