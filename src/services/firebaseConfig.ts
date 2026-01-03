import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyCZTe5I2RRgXSVzO0T9MScBwBS692PKD6c",
  authDomain: "bus-reservation-system-b698b.firebaseapp.com",
  projectId: "bus-reservation-system-b698b",
  storageBucket: "bus-reservation-system-b698b.firebasestorage.app",
  messagingSenderId: "69002690302",
  appId: "1:69002690302:web:880eb676e2ec3b510b6faf",
  measurementId: "G-FBKXFFLKT3"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const dbFirestore = getFirestore(app);
export const storage = getStorage(app);