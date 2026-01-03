import React, { useState, useEffect, createContext, useContext, PropsWithChildren } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { User } from './types';
import { db } from './services/db';
import { auth, supabase } from './services/supabaseConfig';
import Login from './pages/Login';
import UserDashboard from './pages/UserDashboard';
import ApplyPass from './pages/ApplyPass';
import AdminDashboard from './pages/AdminDashboard';
import PastPasses from './pages/PastPasses';
import ConductorScanner from './pages/ConductorScanner';
import PaymentPage from './pages/PaymentPage';
import Profile from './pages/Profile';
import { Layout } from './components/Layout';

// Auth Context
interface AuthContextType {
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>(null!);

export const useAuth = () => useContext(AuthContext);

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check initial session
    const checkUser = async () => {
      try {
        // Use getSession instead of getUser - it's better for initial check
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        // "Auth session missing" is normal when no user is logged in - not an error
        if (sessionError) {
          // Only log if it's a connection error, not a "no session" error
          if (sessionError.message?.includes('Failed to fetch') || 
              sessionError.message?.includes('ERR_NAME_NOT_RESOLVED') ||
              sessionError.message?.includes('NetworkError')) {
            console.error(`
              ⚠️ Cannot connect to Supabase!
              
              Possible causes:
              1. Project is paused - Go to supabase.com/dashboard and restore your project
              2. Incorrect URL in .env file - Check VITE_SUPABASE_URL
              3. Network issue - Check your internet connection
              
              See FIX_ERR_NAME_NOT_RESOLVED.md for quick fix.
            `);
          }
          // For "Auth session missing" - this is normal, just continue
          setUser(null);
          setLoading(false);
          return;
        }
        
        if (session?.user) {
          try {
            const profile = await db.getUserProfile(session.user.id);
            setUser(profile);
          } catch (profileError: any) {
            // If we can't get profile, check if it's a connection error
            if (profileError?.message?.includes('Failed to fetch') || 
                profileError?.message?.includes('ERR_NAME_NOT_RESOLVED')) {
              console.error(`
                ⚠️ Cannot connect to Supabase!
                
                Your Supabase project might be paused or the URL is incorrect.
                Check FIX_ERR_NAME_NOT_RESOLVED.md for solutions.
              `);
            }
            setUser(null);
          }
        } else {
          setUser(null);
        }
      } catch (error: any) {
        // Handle network errors
        if (error?.message?.includes('Failed to fetch') || 
            error?.message?.includes('ERR_NAME_NOT_RESOLVED') ||
            error?.message?.includes('NetworkError')) {
          console.error(`
            ⚠️ Cannot connect to Supabase!
            
            Your Supabase project might be paused or the URL is incorrect.
            Check FIX_ERR_NAME_NOT_RESOLVED.md for solutions.
          `);
        } else {
          // Other errors - log but don't spam console
          console.debug("Session check:", error);
        }
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkUser();

    // Listen for auth state changes
    const { data: { subscription } } = auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        try {
          const profile = await db.getUserProfile(session.user.id);
          setUser(profile);
        } catch (error) {
          console.error("Error fetching user profile:", error);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    await db.logout();
    setUser(null);
  };

  const updateUserProfile = async (data: Partial<User>) => {
    if (!user) return;
    const updatedUser = { ...user, ...data };
    await db.updateUser(updatedUser);
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, loading, logout, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

// Protected Route Wrapper
const ProtectedRoute = ({ children, allowedRoles }: PropsWithChildren<{ allowedRoles: string[] }>) => {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/" />;
  if (!allowedRoles.includes(user.role)) return <Navigate to="/" />;
  
  return <>{children}</>;
};

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) return <div className="h-screen flex items-center justify-center">Initializing App...</div>;

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={`/${user.role === 'admin' ? 'admin' : user.role === 'conductor' ? 'conductor' : 'user'}`} /> : <Login />} />
      
      {/* User Routes */}
      <Route path="/user" element={
        <ProtectedRoute allowedRoles={['user']}>
          <Layout title="My Dashboard">
            <UserDashboard />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/apply" element={
        <ProtectedRoute allowedRoles={['user']}>
          <Layout title="Apply for Pass">
            <ApplyPass />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/payment/:appId" element={
        <ProtectedRoute allowedRoles={['user']}>
          <Layout title="Complete Payment">
            <PaymentPage />
          </Layout>
        </ProtectedRoute>
      } />

      {/* Admin Routes */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <Layout title="Admin Portal">
            <AdminDashboard />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/admin/history" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <Layout title="Pass History">
            <PastPasses />
          </Layout>
        </ProtectedRoute>
      } />

      {/* Conductor Routes */}
      <Route path="/conductor" element={
        <ProtectedRoute allowedRoles={['conductor']}>
          <Layout title="Pass Scanner">
            <ConductorScanner />
          </Layout>
        </ProtectedRoute>
      } />

      {/* Shared Route */}
      <Route path="/profile" element={
        <ProtectedRoute allowedRoles={['user', 'admin', 'conductor']}>
          <Layout title="My Profile">
            <Profile />
          </Layout>
        </ProtectedRoute>
      } />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <AppContent />
      </HashRouter>
    </AuthProvider>
  );
}