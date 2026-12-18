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
  apiKey: 'AIzaSyCAC1evoOawKQz1Ri0TQNUKHLfOEmcXJG8',
  authDomain: 'platewise-b7c9f.firebaseapp.com',
  projectId: 'platewise-b7c9f',
  storageBucket: 'platewise-b7c9f.firebasestorage.app',
  messagingSenderId: '272316033595',
  appId: '1:272316033595:web:e630d54903a68d38c08a1e',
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
