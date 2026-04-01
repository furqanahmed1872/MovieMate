import {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
  limit,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { UserProfile, Like, Match, Message } from './types';

// ─── User Profile ─────────────────────────────────────────────────────────────

export async function createUserProfile(uid: string, data: Partial<UserProfile>) {
  const ref = doc(db, 'users', uid);
  await setDoc(ref, {
    ...data,
    uid,
    profileComplete: false,
    isBlocked: false,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function updateUserProfile(uid: string, data: Partial<UserProfile>) {
  const ref = doc(db, 'users', uid);
  await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
}

// ─── Feed / Matching ──────────────────────────────────────────────────────────

export async function getFeedUsers(currentUser: UserProfile): Promise<UserProfile[]> {
  const usersRef = collection(db, 'users');

  // Fetch users in same city
  const q = query(
    usersRef,
    where('city', '==', currentUser.city),
    where('profileComplete', '==', true),
    where('isBlocked', '==', false),
    where('isActive', '==', true),
    limit(50)
  );

  const snapshot = await getDocs(q);
  const users = snapshot.docs
    .map(d => d.data() as UserProfile)
    .filter(u => u.uid !== currentUser.uid);

  // Fetch already liked / ignored users
  const likedQuery = query(
    collection(db, 'likes'),
    where('fromUid', '==', currentUser.uid)
  );
  const ignoredQuery = query(
    collection(db, 'ignored'),
    where('fromUid', '==', currentUser.uid)
  );

  const [likedSnap, ignoredSnap] = await Promise.all([
    getDocs(likedQuery),
    getDocs(ignoredQuery),
  ]);

  const interactedUids = new Set([
    ...likedSnap.docs.map(d => d.data().toUid),
    ...ignoredSnap.docs.map(d => d.data().toUid),
  ]);

  // Filter: gender preference + common movies + not interacted
  return users.filter(u => {
    if (interactedUids.has(u.uid)) return false;

    // Check gender preference compatibility
    const currentPrefMatch =
      currentUser.preferredGender === 'any' || currentUser.preferredGender === u.gender;
    const targetPrefMatch =
      u.preferredGender === 'any' || u.preferredGender === currentUser.gender;

    if (!currentPrefMatch || !targetPrefMatch) return false;

    // At least one common movie
    const commonMovies = currentUser.selectedMovies.filter(m =>
      u.selectedMovies.includes(m)
    );
    return commonMovies.length > 0;
  });
}

export function getCommonMovies(user1: UserProfile, user2: UserProfile) {
  return user1.selectedMovies.filter(m => user2.selectedMovies.includes(m));
}

// ─── Likes / Ignores ─────────────────────────────────────────────────────────

export async function likeUser(fromUid: string, toUid: string): Promise<boolean> {
  // Store like
  await addDoc(collection(db, 'likes'), {
    fromUid,
    toUid,
    createdAt: serverTimestamp(),
  });

  // Check if mutual like exists
  const q = query(
    collection(db, 'likes'),
    where('fromUid', '==', toUid),
    where('toUid', '==', fromUid)
  );
  const snap = await getDocs(q);
  return !snap.empty; // returns true if it's a match
}

export async function ignoreUser(fromUid: string, toUid: string) {
  await addDoc(collection(db, 'ignored'), {
    fromUid,
    toUid,
    createdAt: serverTimestamp(),
  });
}

// ─── Matches ──────────────────────────────────────────────────────────────────

export async function createMatch(
  user1: UserProfile,
  user2: UserProfile
): Promise<string> {
  const commonMovies = getCommonMovies(user1, user2);
  const commonMovieTitles = commonMovies.map(
    id => user1.selectedMovieTitles?.[id] || user2.selectedMovieTitles?.[id] || id
  );

  const matchRef = await addDoc(collection(db, 'matches'), {
    users: [user1.uid, user2.uid],
    userNames: {
      [user1.uid]: user1.name,
      [user2.uid]: user2.name,
    },
    commonMovies,
    commonMovieTitles,
    city: user1.city,
    createdAt: serverTimestamp(),
    isActive: true,
    lastMessage: '',
    lastMessageAt: null,
  });

  return matchRef.id;
}

export async function getUserMatches(uid: string): Promise<Match[]> {
  const q = query(
    collection(db, 'matches'),
    where('users', 'array-contains', uid),
    where('isActive', '==', true),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Match));
}

// ─── Messages ─────────────────────────────────────────────────────────────────

export async function sendMessage(matchId: string, senderUid: string, text: string) {
  await addDoc(collection(db, 'messages'), {
    matchId,
    senderUid,
    text,
    createdAt: serverTimestamp(),
    read: false,
  });

  // Update last message on match
  const matchRef = doc(db, 'matches', matchId);
  await updateDoc(matchRef, {
    lastMessage: text,
    lastMessageAt: serverTimestamp(),
  });
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export async function getAllUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs.map(d => d.data() as UserProfile);
}

export async function getAllMatches(): Promise<Match[]> {
  const snap = await getDocs(
    query(collection(db, 'matches'), orderBy('createdAt', 'desc'))
  );
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Match));
}

export async function blockUser(uid: string) {
  await updateDoc(doc(db, 'users', uid), { isBlocked: true, isActive: false });
}

export async function unblockUser(uid: string) {
  await updateDoc(doc(db, 'users', uid), { isBlocked: false, isActive: true });
}
