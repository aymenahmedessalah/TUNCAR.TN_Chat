import TuncarPlatform from './platform/TuncarPlatform';
import SiteAnalyticsTracker from './platform/SiteAnalyticsTracker';
import { SupabaseAuthProvider } from './context/SupabaseAuthContext';
import './platform/tuncar-platform.css';

export default function App() {
  return <SupabaseAuthProvider><SiteAnalyticsTracker/><TuncarPlatform /></SupabaseAuthProvider>;
}
