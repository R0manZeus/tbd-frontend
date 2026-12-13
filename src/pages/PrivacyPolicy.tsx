import React from 'react';
import { Link } from 'react-router-dom';

const PrivacyPolicy: React.FC = () => {
  return (
    <div className="min-h-screen text-white px-6 py-16" style={{ backgroundColor: '#0A0A0F' }}>
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="text-sm text-blue-500 hover:text-blue-400">← Back to home</Link>
        <h1 className="text-3xl font-bold mt-6 mb-2">Privacy Notice</h1>
        <p className="text-sm text-slate-500 mb-10">Last updated: August 2026</p>

        <div className="space-y-8 text-sm leading-relaxed text-slate-300">
          <section>
            <h2 className="text-lg font-semibold text-white mb-2">1. Information we collect</h2>
            <p>When you create an account, we collect your email address and, if you sign in with Google, basic profile information provided by Google (name, email, profile image). We also collect usage data related to how you interact with the platform.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">2. How we use your information</h2>
            <p>We use your information to provide and maintain your account, deliver the fundamental analysis data and features you access, and communicate essential service information (account, billing, and security notices).</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">3. Marketing communications</h2>
            <p>We do not send marketing emails unless you separately opt in. Essential account and service emails (confirmation, password reset, billing) are sent regardless, as these are necessary to operate your account.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">4. Third-party services</h2>
            <p>We use Supabase for authentication and data storage, and Google for optional social sign-in. If you sign in with Google, Google's own privacy policy also governs the information they share with us.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">5. Data retention</h2>
            <p>We retain your account information for as long as your account remains active. You may request deletion of your account and associated data at any time by contacting us.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">6. Your rights</h2>
            <p>You may access, correct, or delete your personal information at any time. Contact us using the details below to exercise these rights.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mb-2">7. Contact</h2>
            <p>For any privacy-related questions, contact us at privacy@tradedbydesign.com.</p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;