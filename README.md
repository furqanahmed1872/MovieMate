# 🎬 MovieMate — Find Your Movie Partner

**MovieMate** is a mobile-first web application that helps users find a movie-watching partner in their city. Built with Next.js 14, Firebase, and Tailwind CSS.

---

## ✨ Features

| Feature | Status |
|---------|--------|
| 📱 Phone OTP Login (Firebase Auth) | ✅ |
| 📍 GPS Location Detection | ✅ |
| 👤 User Profile Setup | ✅ |
| 🎬 Movie Selection (TMDB API) | ✅ |
| 🃏 Profile Feed (Swipe/Like) | ✅ |
| ❤️ Matching Logic | ✅ |
| 💬 Real-time Chat (Firestore) | ✅ |
| 📲 WhatsApp Notifications (Twilio) | ✅ |
| ⚙️ Admin Dashboard | ✅ |
| 🌙 Dark Cinematic Theme | ✅ |
| 📱 Mobile-First PWA | ✅ |

---

## 🏗️ Tech Stack

```
Frontend:  Next.js 14 (App Router, TypeScript)
Auth:      Firebase Authentication (Phone OTP)
Database:  Cloud Firestore (real-time)
Storage:   Firebase Storage
Movies:    TMDB (The Movie Database) API
WhatsApp:  Twilio WhatsApp API
Styling:   Tailwind CSS (dark cinematic theme)
Deploy:    Vercel + Firebase Hosting
```

---

## 📁 Project Structure

```
moviemate/
├── app/
│   ├── page.tsx                    # Root redirect
│   ├── layout.tsx                  # Root layout
│   ├── globals.css                 # Global styles
│   ├── login/page.tsx              # Phone OTP login
│   ├── profile-setup/page.tsx      # 5-step profile wizard
│   ├── movies/page.tsx             # Movie selection grid
│   ├── feed/page.tsx               # Profile discovery feed
│   ├── matches/page.tsx            # Matches list
│   ├── chat/[matchId]/page.tsx     # Real-time chat
│   ├── profile/page.tsx            # My profile & edit
│   ├── admin/page.tsx              # Admin dashboard
│   └── api/
│       ├── whatsapp/route.ts       # WhatsApp notification
│       └── movies/route.ts         # TMDB proxy
├── components/
│   ├── BottomNav.tsx               # Mobile navigation
│   ├── LoadingSpinner.tsx          # Reusable loader
│   └── MovieCard.tsx               # Movie selection card
├── hooks/
│   ├── useAuth.ts                  # Firebase auth state
│   └── useLocation.ts              # Geolocation hook
├── lib/
│   ├── firebase.ts                 # Firebase config
│   ├── firestore.ts                # Firestore operations
│   ├── tmdb.ts                     # TMDB API helpers
│   └── types.ts                    # TypeScript interfaces
├── public/
│   └── manifest.json               # PWA manifest
├── firestore.rules                 # Firestore security rules
├── firestore.indexes.json          # Required indexes
└── .env.local.example              # Environment variables template
```

---

## 🚀 Quick Setup

### 1. Clone & Install

```bash
git clone <your-repo>
cd moviemate
npm install
```

### 2. Set Up Firebase

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project (e.g., "moviemate-prod")
3. Enable **Authentication** → **Phone** provider
4. Create a **Firestore Database** (start in production mode)
5. Copy your Firebase config from Project Settings

### 3. Get TMDB API Key

1. Register at [https://www.themoviedb.org/signup](https://www.themoviedb.org/signup)
2. Go to Settings → API
3. Request an API key (select "Developer")
4. Copy your **API Key (v3 auth)**

### 4. Set Up Twilio WhatsApp (Optional)

1. Sign up at [https://console.twilio.com](https://console.twilio.com)
2. Go to Messaging → Try it out → Send a WhatsApp message
3. Note your Account SID and Auth Token
4. Use the Twilio Sandbox number: `whatsapp:+14155238886`

### 5. Configure Environment Variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your credentials:

```env
# Firebase
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=moviemate-xxx.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=moviemate-xxx
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=moviemate-xxx.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123

# TMDB
NEXT_PUBLIC_TMDB_API_KEY=your_tmdb_key_here

# Twilio (optional for development)
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

### 6. Deploy Firestore Rules & Indexes

```bash
npm install -g firebase-tools
firebase login
firebase use --add  # select your project
firebase deploy --only firestore
```

### 7. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📦 Deploy to Vercel

### Option A: One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

### Option B: CLI

```bash
npm install -g vercel
vercel login
vercel deploy --prod
```

Set environment variables in Vercel Dashboard → Settings → Environment Variables.

---

## 🗃️ Firestore Collections

| Collection | Description |
|------------|-------------|
| `users` | User profiles, location, selected movies |
| `likes` | Who liked whom |
| `ignored` | Who ignored whom |
| `matches` | Mutual likes with common movies |
| `messages` | Chat messages per match |

### User Document Schema

```json
{
  "uid": "firebase_uid",
  "phone": "9876543210",
  "name": "Rahul",
  "gender": "male",
  "preferredGender": "female",
  "age": 25,
  "city": "Mumbai",
  "latitude": 19.0760,
  "longitude": 72.8777,
  "selectedMovies": ["12345", "67890"],
  "selectedMovieTitles": { "12345": "Stree 2", "67890": "Pushpa 2" },
  "profileComplete": true,
  "isBlocked": false,
  "isActive": true,
  "createdAt": "timestamp",
  "updatedAt": "timestamp"
}
```

---

## 🔥 Required Firestore Indexes

The app needs these composite indexes (automatically created via `firebase deploy --only firestore`):

1. `users`: city + profileComplete + isBlocked + isActive
2. `likes`: fromUid + toUid
3. `matches`: users (array) + isActive + createdAt
4. `messages`: matchId + createdAt

---

## 📱 App Flow

```
Landing → Login (Phone OTP)
        ↓
        Profile Setup (5 steps: Location → Name → Gender → Preference → Age)
        ↓
        Movie Selection (TMDB Now Playing in India)
        ↓
        Feed (Profiles in same city with same movie interest)
        ↓
        Like / Ignore
        ↓ (mutual like)
        Match Created + WhatsApp notification sent
        ↓
        Real-time Chat
```

---

## 🎨 Design System

```
Background:  #0a0a0f (cinematic dark)
Card:        #1a1a2e
Accent:      #f59e0b (amber gold)
Text:        #f9fafb
Muted:       #9ca3af
Like:        #f59e0b (amber)
Ignore:      #374151 (gray)
Match:       #10b981 (emerald)
```

---

## ⚠️ Notes for Production

1. **Firebase Phone Auth**: Requires a real phone number. Enable billing on Firebase for production OTP sending.
2. **TMDB API**: Free tier allows 1000 requests/day. Consider caching movie data.
3. **WhatsApp Twilio**: Twilio sandbox requires users to opt-in. For production, use a verified WhatsApp Business number.
4. **Admin Panel**: Currently accessible by any logged-in user. Add `NEXT_PUBLIC_ADMIN_UIDS` env var with comma-separated admin UIDs.
5. **Location**: Uses Nominatim for reverse geocoding (free, no API key). Has rate limits — add caching for production.

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

MIT License — See [LICENSE](LICENSE) for details.

---

*Made with ❤️ for movie lovers across India 🎬*
