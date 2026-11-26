import { initializeApp } from "firebase/app";
// @ts-ignore - getReactNativePersistence exists at runtime but TS types don't expose it correctly

import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyAwsgJkDcJEBtvhD0W1B2MAMWTr2GuaDhg",
  authDomain: "platewise-e930a.firebaseapp.com",
  projectId: "platewise-e930a",
  storageBucket: "platewise-e930a.firebasestorage.app",
  messagingSenderId: "602386601325",
  appId: "1:602386601325:web:81d5b5b37f3a2b4dd9b664",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
