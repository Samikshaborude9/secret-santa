import { lazy, Suspense } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { AppShell } from './components/Layout';
import { Loader } from './components/Svg';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Join from './pages/Join';
import Dashboard from './pages/Dashboard';
import Circles from './pages/Circles';
import CircleNew from './pages/CircleNew';
import Circle from './pages/Circle';
import EventNew from './pages/EventNew';
import EventPage from './pages/EventPage';
import Santa from './pages/Santa';
import Unwrap from './pages/Unwrap';
import Reveal from './pages/Reveal';
import Wishlist from './pages/Wishlist';
import MemoriesHub from './pages/MemoriesHub';
import Memories from './pages/Memories';
import Profile from './pages/Profile';

// Collage studio is canvas-heavy: load it only when opened.
const Collage = lazy(() => import('./pages/Collage'));

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/join/:token" element={<Join />} />
      <Route path="/app" element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="circles" element={<Circles />} />
        <Route path="circles/new" element={<CircleNew />} />
        <Route path="circles/:id" element={<Circle />} />
        <Route path="circles/:id/events/new" element={<EventNew />} />
        <Route path="circles/:id/memories" element={<Memories />} />
        <Route path="circles/:id/collage" element={<Suspense fallback={<Loader label="Opening the collage studio…" />}><Collage /></Suspense>} />
        <Route path="santa" element={<Santa />} />
        <Route path="events/:id" element={<EventPage />} />
        <Route path="events/:id/unwrap" element={<Unwrap />} />
        <Route path="events/:id/reveal" element={<Reveal />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="memories" element={<MemoriesHub />} />
        <Route path="me" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
