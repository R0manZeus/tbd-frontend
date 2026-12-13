import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

const Signup: React.FC = () => {
  const { register, loginWithGoogle, ready } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const begin = async (google = false) => {
    setLoading(true);
    setError(null);
    try {
      if (google) await loginWithGoogle();
      else await register();
    } catch (e: any) {
      setError(e?.message || 'Unable to start registration.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-white">Create your account</h1>
          <p className="mt-2 text-sm text-slate-400">Get started with TradedByDesign.</p>
        </div>
        <p className="text-sm leading-6 text-slate-400 mb-6">Your account credentials and email verification are securely managed by our identity provider.</p>
        <button onClick={() => begin(false)} disabled={!ready || loading} className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50">
          {loading ? 'Redirecting...' : 'Continue to create account'}
        </button>
        <button onClick={() => begin(true)} disabled={!ready || loading} className="w-full mt-3 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50">Continue with Google</button>
        {error && <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>}
        <p className="mt-6 text-center text-sm text-slate-400">Already have an account? <Link to="/login" className="text-blue-500 hover:text-blue-400">Sign in</Link></p>
        <p className="mt-6 text-center text-xs leading-relaxed text-slate-500">By creating an account, you acknowledge that you have read our <Link to="/privacy" className="text-blue-500 hover:text-blue-400">Privacy Notice</Link>.</p>
      </div>
    </div>
  );
};

export default Signup;
