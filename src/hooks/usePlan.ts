import { useAuth } from '../auth/AuthProvider';

export function usePlan() {
  const { plan, ready, entitlements } = useAuth();
  return {
    plan,
    loading: !ready || (plan === null && Boolean(entitlements)),
    isFree: plan === 'free' || plan === null,
    features: entitlements?.features || [],
  };
}
