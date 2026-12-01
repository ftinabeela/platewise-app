import { onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import React, { createContext, useContext, useEffect, useState } from 'react';

import { auth, db } from '@/firebaseConfig';

/** The `users/{uid}` document (API contract v0.2, section 7). Written by Profile Setup. */
export type UserProfile = {
  username: string;
  email: string;
  gender?: string;
  age?: number;
  height: number;
  currentWeight: number;
  targetWeight: number;
  targetCalories?: number;
};

type AuthContextType = {
  user: User | null;
  profile: UserProfile | null;
  /** true until Firebase has told us whether someone is already logged in */
  loading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  signOut: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const docSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        setProfile(docSnap.exists() ? (docSnap.data() as UserProfile) : null);
      } catch (error) {
        // Offline or rules not published yet: still let the user into the app.
        console.warn('Could not load the user profile:', error);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const signOut = () => firebaseSignOut(auth);

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
