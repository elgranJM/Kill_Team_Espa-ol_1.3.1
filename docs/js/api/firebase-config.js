import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAEj9rFmsZSrS3j9frl2LKOeKy_IjwLQeU",
  authDomain: "kill-team-battlekit-esp-01.firebaseapp.com",
  projectId: "kill-team-battlekit-esp-01",
  storageBucket: "kill-team-battlekit-esp-01.firebasestorage.app",
  messagingSenderId: "479529013907",
  appId: "1:479529013907:web:c364088819bbe0ebcf3366",
  measurementId: "G-N9S79PK00Q"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);