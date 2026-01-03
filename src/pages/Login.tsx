import React, { useState } from 'react';
import { db } from '../services/db';
import { useNavigate } from 'react-router-dom';
import { Bus, Mail, Lock, User as UserIcon, AlertCircle } from 'lucide-react';
import { UserRole } from '../types';

const Login = () => {
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('user');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isRegistering) {
        await db.signUp(email, password, name, role);
      } else {
        await db.signIn(email, password);
      }
      // Navigation happens automatically via App.tsx AuthContext redirect
    } catch (err: any) {
      console.error(err);
      
      // Provide user-friendly error messages
      let errorMessage = "Authentication failed";
      
      if (err.message?.includes('Failed to fetch') || 
          err.message?.includes('ERR_NAME_NOT_RESOLVED') ||
          err.message?.includes('NetworkError')) {
        errorMessage = "Cannot connect to server. Please check your internet connection or contact support.";
      } else if (err.message?.includes('Invalid login credentials')) {
        errorMessage = "Invalid email or password. Please try again.";
      } else if (err.message?.includes('User already registered')) {
        errorMessage = "This email is already registered. Please sign in instead.";
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      await db.googleSignIn(isRegistering ? role : 'user');
      // Navigation auto
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Google Sign In failed");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-indigo-600 p-8 text-center relative">
          <div className="mx-auto bg-white/20 w-16 h-16 rounded-full flex items-center justify-center mb-4 backdrop-blur-sm">
            <Bus className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">TransitPass Pro</h1>
          <p className="text-indigo-100">Secure. Fast. Digital.</p>
        </div>

        <div className="p-8">
          <div className="flex justify-center mb-6 border-b border-slate-200 pb-1">
             <button onClick={() => setIsRegistering(false)} className={`pb-2 px-4 font-medium text-sm transition-colors ${!isRegistering ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>Sign In</button>
             <button onClick={() => setIsRegistering(true)} className={`pb-2 px-4 font-medium text-sm transition-colors ${isRegistering ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}>Register</button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center">
              <AlertCircle size={16} className="mr-2 flex-shrink-0" />
              {error}
            </div>
          )}
          
          <form onSubmit={handleAuth} className="space-y-4">
            {isRegistering && (
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">Full Name</label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                        type="text" required 
                        className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="John Doe"
                        value={name} onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                    type="email" required 
                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="you@example.com"
                    value={email} onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                    type="password" required 
                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="••••••••"
                    value={password} onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {isRegistering && (
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-2">Select Role</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['user', 'admin', 'conductor'] as const).map((r) => (
                      <button
                        key={r} type="button" onClick={() => setRole(r)}
                        className={`py-2 px-1 text-xs font-bold uppercase rounded-lg border transition-all ${
                          role === r 
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700 ring-1 ring-indigo-500' 
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
            )}

            <button 
                type="submit" disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center mt-4"
            >
                {loading ? 'Processing...' : (isRegistering ? 'Create Account' : 'Sign In')}
            </button>
          </form>

          <div className="my-4 flex items-center">
            <div className="flex-1 border-t border-slate-200"></div>
            <span className="px-3 text-slate-400 text-xs uppercase">Or</span>
            <div className="flex-1 border-t border-slate-200"></div>
          </div>

          <button 
            type="button" onClick={handleGoogleSignIn} disabled={loading}
            className="w-full bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center text-sm"
          >
            <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;