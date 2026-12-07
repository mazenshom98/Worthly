// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCGXEQiew6YZ04Oz4gZnoiZ9pvrkDB85jA",
  authDomain: "worthly-e7107.firebaseapp.com",
  projectId: "worthly-e7107",
  storageBucket: "worthly-e7107.firebasestorage.app",
  messagingSenderId: "944290858349",
  appId: "1:944290858349:web:625eee72154f4bd19f0664",
  measurementId: "G-5JF5L4K0WZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
