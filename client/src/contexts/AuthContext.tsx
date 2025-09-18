import { createContext, useContext, useEffect, useState } from 'react';
import { 
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { User as AppUser, Team } from '@shared/schema';

interface AuthContextType {
  currentUser: User | null;
  userProfile: AppUser | null;
  userTeam: Team | null;
  loading: boolean;
  signup: (email: string, password: string, displayName: string) => Promise<User>;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  createTeam: (teamData: Partial<Team>) => Promise<string>;
  joinTeam: (teamId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<AppUser | null>(null);
  const [userTeam, setUserTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);

  const signup = async (email: string, password: string, displayName: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Create user profile in Firestore
    const userProfile: AppUser = {
      uid: user.uid,
      email: email,
      displayName: displayName,
      role: 'member',
      lastLoginAt: new Date(),
      createdAt: new Date()
    };
    
    await setDoc(doc(db, 'users', user.uid), userProfile);
    
    return user;
  };

  const login = async (email: string, password: string) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    
    // Update last login
    await setDoc(doc(db, 'users', userCredential.user.uid), {
      lastLoginAt: new Date()
    }, { merge: true });
    
    return userCredential.user;
  };

  const logout = async () => {
    await signOut(auth);
  };

  const createTeam = async (teamData: Partial<Team>): Promise<string> => {
    if (!currentUser || !userProfile) throw new Error('User not authenticated');
    
    const teamId = `team_${Date.now()}`;
    const team: Team = {
      id: teamId,
      name: teamData.name || '',
      leaderId: currentUser.uid,
      members: teamData.members || [{
        name: userProfile.displayName,
        email: userProfile.email,
        role: 'leader'
      }],
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true
    };
    
    await setDoc(doc(db, 'teams', teamId), team);
    
    // Update user profile with team ID
    await setDoc(doc(db, 'users', currentUser.uid), {
      teamId: teamId
    }, { merge: true });
    
    setUserTeam(team);
    return teamId;
  };

  const joinTeam = async (teamId: string) => {
    if (!currentUser) throw new Error('User not authenticated');
    
    await setDoc(doc(db, 'users', currentUser.uid), {
      teamId: teamId
    }, { merge: true });
  };

  const loadUserProfile = async (user: User) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const profile = userDoc.data() as AppUser;
        setUserProfile(profile);
        
        // Load team if user has one
        if (profile.teamId) {
          const teamDoc = await getDoc(doc(db, 'teams', profile.teamId));
          if (teamDoc.exists()) {
            setUserTeam(teamDoc.data() as Team);
          }
        }
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        await loadUserProfile(user);
      } else {
        setCurrentUser(null);
        setUserProfile(null);
        setUserTeam(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value: AuthContextType = {
    currentUser,
    userProfile,
    userTeam,
    loading,
    signup,
    login,
    logout,
    createTeam,
    joinTeam
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
