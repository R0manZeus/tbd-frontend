import React from 'react';
import { Link } from 'react-router-dom';

const EmailConfirmed: React.FC = () => (
  <div className="min-h-screen auth-dark flex items-center justify-center p-6 bg-slate-950" style={{ backgroundColor: '#0f172a', color: '#f1f5f9' }}>
    <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 text-center">
      <h1 className="text-2xl font-bold text-white">Email verification</h1>
      <p className="mt-3 text-sm text-slate-400">Email verification is completed through Keycloak. If verification is complete, sign in to continue.</p>
      <Link to="/login" className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500">Go to Sign In</Link>
    </div>
  </div>
);

export default EmailConfirmed;
