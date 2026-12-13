import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

const Login: React.FC = () => {
  const { login, loginWithGoogle, ready } = useAuth();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const beginLogin = async (google = false) => {
    setLoading(true);
    setError(null);
    try {
      const redirectUri = `${window.location.origin}${(location.state as any)?.from || '/app'}`;
      if (google) await loginWithGoogle();
      else await login({ redirectUri });
    } catch (e: any) {
      setError(e?.message || 'Unable to start sign in.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen auth-dark flex items-center justify-center p-6 bg-slate-950" style={{ backgroundColor: '#0f172a', color: '#f1f5f9' }}>
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-white">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-400">Sign in securely to TradedByDesign.</p>
        </div>
        <p className="text-sm leading-6 text-slate-400 mb-6">
          Sign-in, registration and password management are handled by our secure identity provider.
        </p>
        <button onClick={() => beginLogin(false)} disabled={!ready || loading} className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50">
          {loading ? 'Redirecting...' : 'Continue to sign in'}
        </button>
        <button onClick={() => beginLogin(true)} disabled={!ready || loading} className="w-full mt-3 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50">
          Continue with Google
        </button>
        {error && <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>}
        <p className="mt-6 text-center text-sm text-slate-400">New to TradedByDesign? <Link to="/signup" className="text-blue-500 hover:text-blue-400">Create an account</Link></p>
        <p className="mt-3 text-center text-sm text-slate-400"><Link to="/forgot-password" className="text-blue-500 hover:text-blue-400">Forgot password?</Link></p>
      </div>
    </div>
  );
};

export default Login;
