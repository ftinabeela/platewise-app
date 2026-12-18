// Firebase JS SDK (not React Native Firebase). Web config keys are public by design;
// the Firestore rules are what protect the data.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, type Auth } from 'firebase/auth';
// @ts-expect-error: exists in Firebase's React Native build, but its default type definitions leave it out.
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: 'AIzaSyAwsgJkDcJEBtvhD0W1B2MAMWTr2GuaDhg',
  authDomain: 'platewise-e930a.firebaseapp.com',
  projectId: 'platewise-e930a',
  storageBucket: 'platewise-e930a.firebasestorage.app',
  messagingSenderId: '602386601325',
  appId: '1:602386601325:web:81d5b5b37f3a2b4dd9b664',
};

// Fast Refresh re-runs this file, so reuse the app if it already exists.
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createAuth(): Auth {
  // On web, Firebase keeps the login in the browser by itself, and
  // getReactNativePersistence does not exist in the web build.
  if (Platform.OS === 'web') return getAuth(app);

  try {
    // On phones, AsyncStorage keeps the user logged in between app restarts.
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    // Already initialised (Fast Refresh).
    return getAuth(app);
  }
}

export const auth = createAuth();
export const db = getFirestore(app);
export const storage = getStorage(app);
