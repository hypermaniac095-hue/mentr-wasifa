import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyC5B6ocVq4jP0WeQxzsZNtw6pCRrLxtcgU",
  authDomain: "mentr-wasifa.firebaseapp.com",
  projectId: "mentr-wasifa",
  storageBucket: "mentr-wasifa.firebasestorage.app",
  messagingSenderId: "1031004075160",
  appId: "1:1031004075160:web:3552bda2fe8c9320a08ced",
  measurementId: "G-8ZHCZ7Q41J"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
