import { createContext, useContext, useState, useEffect } from 'react';
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const AuthContext = createContext();

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  async function signup(email, password, displayName) {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    await updateProfile(user, { displayName });

    await setDoc(doc(db, 'users', user.uid), {
      email: email,
      displayName: displayName,
      points: 0,
      weeklyPoints: 0,
      streak: 0,
      lastLoginDate: new Date(),
      createdAt: new Date(),
      completedQuizzes: 0,
      attendedSessions: 0,
      sessionsHosted: 0,
      resourcesUploaded: 0,
      weekStartDate: new Date()
    });

    return user;
  }

  async function login(email, password) {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    
    const userRef = doc(db, 'users', userCredential.user.uid);
    await updateDoc(userRef, {
      lastLoginDate: new Date()
    });

    return userCredential.user;
  }

  function logout() {
    return signOut(auth);
  }

  async function addPoints(amount) {
    if (!currentUser) return;
    
    const userRef = doc(db, 'users', currentUser.uid);
    await updateDoc(userRef, {
      points: increment(amount),
      weeklyPoints: increment(amount)
    });

    setUserProfile(prev => ({
      ...prev,
      points: prev.points + amount,
      weeklyPoints: (prev.weeklyPoints || 0) + amount
    }));
  }

  async function incrementQuizzes() {
    if (!currentUser) return;
    
    const userRef = doc(db, 'users', currentUser.uid);
    await updateDoc(userRef, {
      completedQuizzes: increment(1)
    });

    setUserProfile(prev => ({
      ...prev,
      completedQuizzes: prev.completedQuizzes + 1
    }));
  }

  async function incrementSessions() {
    if (!currentUser) return;
    
    const userRef = doc(db, 'users', currentUser.uid);
    await updateDoc(userRef, {
      attendedSessions: increment(1)
    });

    setUserProfile(prev => ({
      ...prev,
      attendedSessions: prev.attendedSessions + 1
    }));
  }

  async function incrementSessionsHosted() {
    if (!currentUser) return;
    
    const userRef = doc(db, 'users', currentUser.uid);
    await updateDoc(userRef, {
      sessionsHosted: increment(1)
    });

    setUserProfile(prev => ({
      ...prev,
      sessionsHosted: (prev.sessionsHosted || 0) + 1
    }));
  }

  async function incrementResourcesUploaded() {
    if (!currentUser) return;
    
    const userRef = doc(db, 'users', currentUser.uid);
    await updateDoc(userRef, {
      resourcesUploaded: increment(1)
    });

    setUserProfile(prev => ({
      ...prev,
      resourcesUploaded: (prev.resourcesUploaded || 0) + 1
    }));
  }

  async function fetchUserProfile(uid) {
    const docRef = doc(db, 'users', uid);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      setUserProfile(docSnap.data());
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        await fetchUserProfile(user.uid);
      } else {
        setUserProfile(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userProfile,
    signup,
    login,
    logout,
    addPoints,
    incrementQuizzes,
    incrementSessions,
    incrementSessionsHosted,
    incrementResourcesUploaded
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}