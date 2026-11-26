import { onAuthStateChanged, User } from "firebase/auth";
import React, {createContext, useContext, useEffect, useState} from "react";
import {doc, getDoc} from "firebase/firestore";
import { auth, db } from "../../firebaseConfig";

type UserProfile = {
    username: string;
    email: string;
    currentWeight: number;
    targetWeight: number;
    height: number;
    // age: number;
    // gender: string; 
}

type AuthContectType = {
    user: User | null;
    profile: UserProfile | null;
    loading: boolean;
}

const AuthContext = createContext<AuthContectType>({
    user: null,
    profile: null,
    loading: true,
});

export const AuthProvider = ({ children} : {children: React.ReactNode}) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        setUser(firebaseUser);

        if (firebaseUser) {
          const docRef = doc(db, "users", firebaseUser.uid);
          const docSnap = await getDoc(docRef);

          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            setProfile(null);
          }

          setLoading(false);
        }
      });

      return unsubscribe;
    }, []);

    return (
      <AuthContext.Provider value={{ user, profile, loading }}>
        {children}
      </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);


