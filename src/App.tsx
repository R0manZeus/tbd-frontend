import React from 'react';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import Layout from './components/layout/Layout';
import LandingPage from './LandingPage';
import Dashboard from './pages/Dashboard';
import Scorecard from './pages/Scorecard';
import PairComparison from './pages/PairComparison';
import COTPositioning from './pages/COTPositioning';
import MacroComparison from './pages/MacroComparison';
import HistoricalLog from './pages/HistoricalLog';
import CatalystCalendar from './pages/CatalystCalendar';
import JournalPage from './journal/JournalPage';
import JournalHistoryPage from './journal/JournalHistoryPage';
import Billing from './pages/Billing';
import Account from './pages/Account';
import AdminPanel from './pages/AdminPanel';
import CurrencyDetail from './pages/CurrencyDetail';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Signup from './pages/Signup';
import Login from './pages/Login';
import AdminRoute from './components/auth/AdminRoute';
import EmailConfirmed from './pages/EmailConfirmed';
import PrivacyPolicy from './pages/PrivacyPolicy';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

function AppLayout() {
  return (
    <ProtectedRoute>
      <Layout>
        <Outlet />
      </Layout>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/auth/confirmed" element={<EmailConfirmed />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/currencies/:currency" element={<CurrencyDetail />} />

        {/* Shared layout — stays mounted across /app/* navigation */}
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="scorecard" element={<Scorecard />} />
          <Route path="pairs" element={<PairComparison />} />
          <Route path="cot" element={<COTPositioning />} />
          <Route path="macro" element={<MacroComparison />} />
          <Route path="history" element={<HistoricalLog />} />
          <Route path="catalysts" element={<CatalystCalendar />} />
          <Route path="journal" element={<JournalPage />} />
          <Route path="journal/history" element={<JournalHistoryPage />} />
          <Route path="billing" element={<Billing />} />
          <Route path="account" element={<Account />} />
        </Route>

        <Route
          path="/app/admin"
          element={
            <AdminRoute>
              <Layout>
                <AdminPanel />
              </Layout>
            </AdminRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;