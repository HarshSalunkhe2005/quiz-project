import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import PlayerApp from './player/PlayerApp';
import './styles/base.css';

const AdminApp = lazy(() => import('./admin/AdminApp'));
const isAdmin = window.location.pathname.replace(/\/$/, '') === '/admin';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isAdmin ? <Suspense><AdminApp /></Suspense> : <PlayerApp />}
  </StrictMode>,
);
