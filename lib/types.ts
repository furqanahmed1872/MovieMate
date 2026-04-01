// ─── Firestore Data Models ───────────────────────────────────────────────────

export interface UserProfile {
  uid: string;
  phone: string;
  name: string;
  gender: 'male' | 'female' | 'other';
  preferredGender: 'male' | 'female' | 'any';
  age?: number;
  city: string;
  latitude: number;
  longitude: number;
  selectedMovies: string[]; // TMDB movie IDs as strings
  selectedMovieTitles?: { [id: string]: string }; // id → title map
  profileComplete: boolean;
  isBlocked: boolean;
  isActive: boolean;
  photoURL?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  overview: string;
  vote_average: number;
  genre_ids: number[];
}

export interface TMDBResponse {
  page: number;
  results: Movie[];
  total_pages: number;
  total_results: number;
}

export interface Like {
  id?: string;
  fromUid: string;
  toUid: string;
  createdAt: Date | null;
}

export interface Match {
  id?: string;
  users: [string, string];
  userNames: { [uid: string]: string };
  commonMovies: string[];
  commonMovieTitles: string[];
  city: string;
  createdAt: Date | null;
  isActive: boolean;
  lastMessage?: string;
  lastMessageAt?: Date | null;
}

export interface Message {
  id?: string;
  matchId: string;
  senderUid: string;
  text: string;
  createdAt: Date | null;
  read: boolean;
}

export interface FeedUser extends UserProfile {
  commonMovies: string[];
  commonMovieTitles: string[];
}

// ─── City Options ─────────────────────────────────────────────────────────────

export const MAJOR_INDIAN_CITIES = [
  'Mumbai',
  'Delhi',
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Ahmedabad',
  'Jaipur',
  'Surat',
  'Lucknow',
  'Kanpur',
  'Nagpur',
  'Indore',
  'Thane',
  'Bhopal',
  'Visakhapatnam',
  'Patna',
  'Vadodara',
  'Coimbatore',
];
