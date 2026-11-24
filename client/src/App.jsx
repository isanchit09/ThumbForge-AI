import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { GalleryPage } from './pages/GalleryPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { StudioPage } from './pages/StudioPage.jsx';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="studio" element={<StudioPage />} />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          {/* Former dashboard URL kept working for bookmarks and old links. */}
          <Route path="account" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
