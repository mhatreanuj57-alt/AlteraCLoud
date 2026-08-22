import React, { useState } from 'react';
import { authStore } from '../../store/authStore';
import { ShieldAlert, LogIn, Mail } from 'lucide-react';

export const LoginCard: React.FC = () => {
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isEmailMode, setIsEmailMode] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    try {
      setError('');
      setNotice('');
      setLoading(true);
      await authStore.login();
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    
    try {
      setError('');
      setLoading(true);
      if (isSignUp) {
        const result = await authStore.signUpWithEmail(email, password, displayName);
        if (!result.session) {
          setNotice('Account created. Check your email to confirm your account, then sign in.');
          setLoading(false);
        }
      } else {
        await authStore.loginWithEmail(email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-4 selection:bg-[#FF3B30] selection:text-white">
      <div className="w-full max-w-xl text-center z-10">
        
        {/* Brand header */}
        <div className="space-y-6 select-none border-4 border-black p-8 sm:p-12 bg-white shadow-[8px_8px_0px_0px_#000000]">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border-2 border-black text-2xs font-mono tracking-[0.2em] text-black font-bold">
            <span className="relative flex h-1.5 w-1.5">
              <span className="relative inline-flex h-1.5 w-1.5 bg-[#FF3B30]"></span>
            </span>
            <span>SECURE VAULT GATES ACTIVE</span>
          </div>

          <div className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-display font-black tracking-[0.08em] text-black leading-none">
            A<span className="text-[#FF3B30]">L</span>TERA
            <span className="font-light text-neutral-500 font-sans tracking-[0.15em] ml-3 text-2xl sm:text-3xl md:text-4xl lg:text-5xl leading-none">CS</span>
          </div>

          <div className="space-y-2 mb-6">
            <p className="text-neutral-700 text-xs tracking-[0.2em] uppercase font-mono max-w-md mx-auto leading-relaxed font-bold">
              CHANNABASWESHWAR SYSTEM MANAGEMENT UNIVERSITY
            </p>
          </div>

          {/* Divider */}
          <div className="w-16 h-1 bg-black mx-auto mb-6" />

          {/* Action */}
          <div className="flex flex-col items-center gap-5 w-full max-w-sm mx-auto">
            
            {isEmailMode ? (
              <form onSubmit={handleEmailAuth} className="w-full flex flex-col gap-3">
                {isSignUp && (
                  <input
                    type="text"
                    placeholder="FULL NAME"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="px-4 py-3 border-2 border-black font-mono text-xs font-bold uppercase tracking-wider focus:outline-none focus:border-blue-600 transition-colors"
                  />
                )}
                <input
                  type="email"
                  placeholder="EMAIL ADDRESS"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-4 py-3 border-2 border-black font-mono text-xs font-bold uppercase tracking-wider focus:outline-none focus:border-blue-600 transition-colors"
                />
                <input
                  type="password"
                  placeholder="PASSWORD"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="px-4 py-3 border-2 border-black font-mono text-xs font-bold uppercase tracking-wider focus:outline-none focus:border-blue-600 transition-colors"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-10 py-3.5 bg-blue-600 text-white text-xs md:text-sm font-bold tracking-[0.15em] uppercase border-4 border-blue-600 hover:bg-black hover:border-black active:translate-y-0.5 transition-all duration-150 cursor-pointer w-full mt-2 disabled:opacity-50"
                >
                  <span className="flex items-center justify-center gap-2">
                    {loading ? 'PROCESSING...' : (isSignUp ? 'REGISTER ACCOUNT' : 'SECURE LOGIN')}
                  </span>
                </button>
                
                <button
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-2xs font-mono text-neutral-600 hover:text-black uppercase tracking-widest font-bold mt-2 underline"
                >
                  {isSignUp ? 'ALREADY HAVE AN ACCOUNT? SIGN IN' : 'NEED AN ACCOUNT? SIGN UP'}
                </button>
              </form>
            ) : (
              <button
                onClick={() => setIsEmailMode(true)}
                className="px-10 py-3.5 bg-blue-600 text-white text-xs md:text-sm font-bold tracking-[0.15em] uppercase border-4 border-blue-600 hover:bg-black hover:border-black active:translate-y-0.5 transition-all duration-150 cursor-pointer w-full"
              >
                <span className="flex items-center justify-center gap-2">
                  <Mail className="w-4 h-4" /> SIGN IN WITH EMAIL
                </span>
              </button>
            )}

            <div className="w-full flex items-center gap-3">
              <div className="flex-1 h-0 border-t-2 border-black" />
              <span className="text-2xs font-mono text-neutral-600 uppercase tracking-[0.2em] font-bold shrink-0">or</span>
              <div className="flex-1 h-0 border-t-2 border-black" />
            </div>

            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="text-xs text-neutral-700 hover:text-blue-600 uppercase tracking-widest font-mono flex items-center gap-1.5 transition-all duration-150 cursor-pointer font-bold disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>SIGN IN WITH GOOGLE AUTH</span>
            </button>
            
            {isEmailMode && (
              <button
                onClick={() => setIsEmailMode(false)}
                className="text-2xs text-neutral-500 hover:text-black uppercase tracking-widest font-mono flex items-center gap-1.5 mt-2 transition-all duration-150 cursor-pointer"
              >
                BACK TO DEFAULT
              </button>
            )}
          </div>

          {/* Feature badges */}
          <div className="flex justify-center items-center gap-6 text-2xs font-mono uppercase tracking-[0.2em] text-neutral-600 select-none pt-8 mt-8 border-t-2 border-black">
            <div className="text-center font-bold px-4">
              <span className="block text-black mb-0.5 font-sans font-semibold text-xs">50MB</span>
              <span>LIMIT</span>
            </div>
            <div className="w-px h-6 bg-black" />
            
            <div className="text-center font-bold px-4">
              <span className="block text-black mb-0.5 font-sans font-semibold text-xs">SECURE</span>
              <span>STORAGE</span>
            </div>
            <div className="w-px h-6 bg-black" />
            
            <div className="text-center font-bold px-4">
              <span className="block text-black mb-0.5 font-sans font-semibold text-xs">LIVE</span>
              <span>SYNC</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="text-[#FF3B30] text-xs font-mono flex items-center justify-center gap-1.5 mt-4 font-bold border-2 border-[#FF3B30] p-3 bg-white">
            <ShieldAlert className="w-3.5 h-3.5" />
            {error}
          </div>
        )}

        {notice && (
          <div className="text-green-700 text-xs font-mono flex items-center justify-center gap-1.5 mt-4 font-bold border-2 border-green-700 p-3 bg-white">
            {notice}
          </div>
        )}

        <div className="text-2xs font-mono text-neutral-600 tracking-widest uppercase pt-6 font-bold select-none">
          <span className="tracking-[0.3em]">✦</span> STUDENT RESOURCES DEPOSITORY • CSMU ACADEMIC PORTAL <span className="tracking-[0.3em]">✦</span>
        </div>
      </div>
    </div>
  );
};

