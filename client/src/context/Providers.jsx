import { Toaster } from 'sonner';
import { AuthProvider } from './AuthContext.jsx';

export function Providers({ children }) {
  return (
    <AuthProvider>
      {children}
      <Toaster
        theme="dark"
        position="top-right"
        richColors
        closeButton
        visibleToasts={3}
        offset={16}
        duration={5000}
      />
    </AuthProvider>
  );
}
