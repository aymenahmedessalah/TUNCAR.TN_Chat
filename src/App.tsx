import TuncarPlatform from './platform/TuncarPlatform';
import SiteAnalyticsTracker from './platform/SiteAnalyticsTracker';
import AdminMeetings from './platform/AdminMeetings';
import TuncarOperationsHub from './platform/TuncarOperationsHub';
import { SupabaseAuthProvider } from './context/SupabaseAuthContext';
import './platform/tuncar-platform.css';
import './platform/admin-meetings.css';

export default function App() {
  return <SupabaseAuthProvider><SiteAnalyticsTracker/><TuncarPlatform/><AdminMeetings/><TuncarOperationsHub/></SupabaseAuthProvider>;
}
