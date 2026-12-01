// Who is logged in, and their profile (Firestore users/{uid}, contract section 7).
//
// The profile is also cached on the phone, so the app keeps working when Firestore is
// offline or its rules are not published yet. Writes go to both; Firestore errors are
// logged, not shown, while the backend is still being set up.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { auth, db } from '@/firebaseConfig';
import { calcTargetCalories, DEFAULT_TARGET_CALORIES, type Gender } from '@/src/lib/calories';

/** The `users/{uid}` document. */
export type UserProfile = {
  username: string;
  email: string;
  gender?: Gender | null;
  age?: number | null;
  height?: number | null;
  currentWeight?: number | null;
  targetWeight?: number | null;
  targetCalories: number;
  /** "auto" recalculates from the details above; "manual" keeps the user's number. */
  targetMode: 'auto' | 'manual';
  /** false until Profile Setup was finished or skipped. */
  setupComplete: boolean;
  createdAt: number;
};

type AuthContextType = {
  user: User | null;
  profile: UserProfile | null;
  /** true until Firebase has told us who is logged in and their profile is loaded */
  loading: boolean;
  /** Logged in but Profile Setup not done yet. */
  needsSetup: boolean;
  /** Merges the changes, recalculating targetCalories when targetMode is "auto". */
  saveProfile: (changes: Partial<UserProfile>) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

const cacheKey = (uid: string) => `pw:profile:${uid}`;

/** Sign Up sets this just before creating the account, so the new profile gets the username. */
let pendingUsername: string | null = null;
export const setPendingUsername = (name: string | null) => {
  pendingUsername = name;
};

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);
}

function normalise(raw: Partial<UserProfile>, user: User): UserProfile {
  const hasDetails = raw.currentWeight != null && raw.height != null;
  return {
    username: raw.username || user.displayName || user.email?.split('@')[0] || 'there',
    email: raw.email || user.email || '',
    gender: raw.gender ?? null,
    age: raw.age ?? null,
    height: raw.height ?? null,
    currentWeight: raw.currentWeight ?? null,
    targetWeight: raw.targetWeight ?? null,
    targetCalories: raw.targetCalories ?? DEFAULT_TARGET_CALORIES,
    targetMode: raw.targetMode ?? 'auto',
    // Profiles made before Profile Setup existed count as done if they have body details.
    setupComplete: raw.setupComplete ?? hasDetails,
    createdAt: raw.createdAt ?? Date.now(),
  };
}

async function writeRemote(uid: string, profile: UserProfile) {
  try {
    await withTimeout(setDoc(doc(db, 'users', uid), profile, { merge: true }), 8000);
  } catch (e) {
    console.warn('Profile saved on this phone only (Firestore not reachable):', e);
  }
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const profileRef = useRef<UserProfile | null>(null);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      const uid = firebaseUser.uid;
      let raw: Partial<UserProfile> | null = null;
      try {
        const snap = await withTimeout(getDoc(doc(db, 'users', uid)), 5000);
        if (snap.exists()) raw = snap.data() as Partial<UserProfile>;
      } catch (error) {
        console.warn('Could not load the profile from Firestore, using this phone:', error);
      }
      if (!raw) {
        const cached = await AsyncStorage.getItem(cacheKey(uid));
        if (cached) raw = JSON.parse(cached) as Partial<UserProfile>;
      }

      let next: UserProfile;
      if (raw) {
        next = normalise(raw, firebaseUser);
      } else {
        // Brand-new account: start the profile and send the user to Profile Setup.
        next = normalise(
          { username: pendingUsername ?? undefined, email: firebaseUser.email ?? '', setupComplete: false },
          firebaseUser,
        );
        void writeRemote(uid, next);
      }
      pendingUsername = null;
      await AsyncStorage.setItem(cacheKey(uid), JSON.stringify(next));
      profileRef.current = next;
      setProfile(next);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const saveProfile = useCallback(
    async (changes: Partial<UserProfile>) => {
      const current = auth.currentUser;
      if (!current) return;
      const base = profileRef.current ?? normalise({}, current);
      const merged: UserProfile = { ...base, ...changes };
      if (merged.targetMode === 'auto' && changes.targetCalories === undefined) {
        merged.targetCalories = calcTargetCalories(merged) ?? merged.targetCalories ?? DEFAULT_TARGET_CALORIES;
      }
      profileRef.current = merged;
      setProfile(merged);
      await AsyncStorage.setItem(cacheKey(current.uid), JSON.stringify(merged));
      await writeRemote(current.uid, merged);
    },
    [],
  );

  const signOut = useCallback(() => firebaseSignOut(auth), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        needsSetup: user !== null && profile !== null && !profile.setupComplete,
        saveProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
