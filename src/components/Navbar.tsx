import { useState, FormEvent } from 'react';
import { User } from '../types';
import { LogIn, LogOut, UserPlus, BookOpen, PenTool, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NavbarProps {
  user: User | null;
  onLogout: () => void;
  onLoginSuccess: (user: User, token: string) => void;
  onCreatePostClick: () => void;
  onHomeClick: () => void;
}

export default function Navbar({
  user,
  onLogout,
  onLoginSuccess,
  onCreatePostClick,
  onHomeClick
}: NavbarProps) {
  const [authModal, setAuthModal] = useState<'login' | 'register' | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    setAuthModal(null);
    setEmail('');
    setPassword('');
    setDisplayName('');
    setError('');
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = authModal === 'login' ? '/api/auth/login' : '/api/auth/register';
    const payload = authModal === 'login' 
      ? { email, password } 
      : { email, password, displayName };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      onLoginSuccess(data.user, data.token);
      handleClose();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <nav className="border-b border-zinc-200 bg-white sticky top-0 z-40 backdrop-blur-md bg-opacity-95">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div 
              onClick={onHomeClick} 
              className="flex items-center space-x-2 cursor-pointer group"
              id="nav-logo"
            >
              <BookOpen className="h-6 w-6 text-zinc-900 group-hover:text-zinc-600 transition-colors" />
              <span className="font-sans font-semibold text-lg tracking-tight text-zinc-900">
                The Blog
              </span>
            </div>

            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-3 sm:space-x-4">
                  <button
                    onClick={onCreatePostClick}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-zinc-900 bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors cursor-pointer"
                    id="btn-create-post"
                  >
                    <PenTool className="h-4 w-4" />
                    <span className="hidden sm:inline">Write Post</span>
                  </button>
                  <div className="flex flex-col text-right hidden sm:flex">
                    <span className="text-sm font-medium text-zinc-800">{user.displayName}</span>
                    <span className="text-xs text-zinc-400">{user.email}</span>
                  </div>
                  <button
                    onClick={onLogout}
                    className="p-2 text-zinc-500 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 transition-colors cursor-pointer"
                    title="Logout"
                    id="btn-logout"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setAuthModal('login')}
                    className="flex items-center space-x-1 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-900 transition-colors cursor-pointer"
                    id="btn-login-modal"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Login</span>
                  </button>
                  <button
                    onClick={() => setAuthModal('register')}
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-sm font-medium text-zinc-950 transition-colors cursor-pointer"
                    id="btn-register-modal"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Join</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Auth Modals */}
      <AnimatePresence>
        {authModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border border-zinc-100 overflow-hidden z-10"
              id="auth-modal"
            >
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold tracking-tight text-zinc-900">
                    {authModal === 'login' ? 'Welcome Back' : 'Create an Account'}
                  </h3>
                  <button
                    onClick={handleClose}
                    className="p-1 rounded-md text-zinc-400 hover:text-zinc-600 hover:bg-zinc-50 transition-all cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">
                    {error}
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  {authModal === 'register' && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full px-3.5 py-2 border border-zinc-200 rounded-lg text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-950 transition-colors"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2 border border-zinc-200 rounded-lg text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-950 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2 border border-zinc-200 rounded-lg text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-950 transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-zinc-950 hover:bg-zinc-900 disabled:bg-zinc-400 text-white rounded-lg text-sm font-medium transition-colors cursor-pointer flex justify-center items-center"
                  >
                    {loading ? (
                      <span className="inline-block h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : authModal === 'login' ? (
                      'Sign In'
                    ) : (
                      'Get Started'
                    )}
                  </button>
                </form>

                <div className="mt-6 pt-4 border-t border-zinc-100 text-center">
                  <p className="text-xs text-zinc-500">
                    {authModal === 'login' ? (
                      <>
                        Don't have an account?{' '}
                        <button
                          onClick={() => {
                            setError('');
                            setAuthModal('register');
                          }}
                          className="font-medium text-zinc-950 hover:underline cursor-pointer"
                        >
                          Sign Up
                        </button>
                      </>
                    ) : (
                      <>
                        Already have an account?{' '}
                        <button
                          onClick={() => {
                            setError('');
                            setAuthModal('login');
                          }}
                          className="font-medium text-zinc-950 hover:underline cursor-pointer"
                        >
                          Sign In
                        </button>
                      </>
                    )}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
