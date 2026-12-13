import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';

const ResetPassword: React.FC = () => {
  const { login } = useAuth();
  return (
    <div className="min-h-screen auth-dark flex items-center justify-center p-6 bg-slate-950" style={{ backgroundColor: '#0f172a', color: '#f1f5f9' }}>
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 text-center">
        <h1 className="text-2xl font-bold text-white">Password recovery</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">Password reset links are issued and completed by Keycloak. If your reset link has expired, return to the hosted sign-in page and request another one.</p>
        <button onClick={() => login()} className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-500">Return to secure sign in</button>
        <p className="mt-6 text-sm text-slate-400"><Link to="/login" className="text-blue-500 hover:text-blue-400">Back to TradedByDesign</Link></p>
      </div>
    </div>
  );
};

export default ResetPassword;
