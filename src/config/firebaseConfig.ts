// src/config/firebaseConfig.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCUlLB8LE7LQRrr0sVhUqXomUHGHZzDndI",
  authDomain: "rn-call-chat.firebaseapp.com",
  projectId: "rn-call-chat",
  storageBucket: "rn-call-chat.firebasestorage.app",
  messagingSenderId: "456856776165",
  appId: "1:456856776165:web:8d5ac4babb4fe4ac97930c"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services for use
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
