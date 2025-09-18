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
    try {
      console.log('Starting signup process for:', email);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log('Firebase auth user created:', user.uid);
      
      // Create user profile in Firestore
      const userProfile: AppUser = {
        uid: user.uid,
        email: email,
        displayName: displayName,
        role: 'member',
        lastLoginAt: new Date(),
        createdAt: new Date()
      };
      
      console.log('Attempting to save user profile to Firestore...');
      await setDoc(doc(db, 'users', user.uid), userProfile);
      console.log('User profile saved successfully');
      
      return user;
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    }
  };

  const login = async (email: string, password: string) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    
    // Update last login
    try {
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        lastLoginAt: new Date()
      }, { merge: true });
    } catch (error) {
      console.warn('Failed to update last login time:', error);
    }
    
    return userCredential.user;
  };

  const logout = async () => {
    await signOut(auth);
  };

  const createTeam = async (teamData: Partial<Team>): Promise<string> => {
    if (!currentUser || !userProfile) throw new Error('User not authenticated');
    
    try {
      console.log('Starting team creation process...');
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
      
      console.log('Attempting to save team to Firestore:', team);
      await setDoc(doc(db, 'teams', teamId), team);
      console.log('Team saved successfully');
      
      // Update user profile with team ID
      console.log('Updating user profile with team ID...');
      await setDoc(doc(db, 'users', currentUser.uid), {
        teamId: teamId
      }, { merge: true });
      console.log('User profile updated successfully');
      
      setUserTeam(team);
      return teamId;
    } catch (error) {
      console.error('Team creation error:', error);
      throw error;
    }
  };

  const joinTeam = async (teamId: string) => {
    if (!currentUser) throw new Error('User not authenticated');
    
    try {
      await setDoc(doc(db, 'users', currentUser.uid), {
        teamId: teamId
      }, { merge: true });
    } catch (error) {
      console.error('Failed to join team:', error);
      throw error;
    }
  };

  const loadUserProfile = async (user: User) => {
    try {
      console.log('Loading user profile for:', user.uid);
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const profile = userDoc.data() as AppUser;
        console.log('User profile loaded:', profile);
        setUserProfile(profile);
        
        // Load team if user has one
        if (profile.teamId) {
          console.log('Loading team data for:', profile.teamId);
          const teamDoc = await getDoc(doc(db, 'teams', profile.teamId));
          if (teamDoc.exists()) {
            const teamData = teamDoc.data() as Team;
            console.log('Team data loaded:', teamData);
            setUserTeam(teamData);
          }
        }
      } else {
        console.log('No user profile found in Firestore for:', user.uid);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          message: error.message,
          stack: error.stack
        });
      }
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
