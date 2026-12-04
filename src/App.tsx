import TuncarPlatform from './platform/TuncarPlatform';
import { SupabaseAuthProvider } from './context/SupabaseAuthContext';
import './platform/tuncar-platform.css';

export default function App() {
  return <SupabaseAuthProvider><TuncarPlatform /></SupabaseAuthProvider>;
}
