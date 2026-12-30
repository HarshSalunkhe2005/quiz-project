import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import TrackPage from '../components/TrackPage';
import Dashboard from './Dashboard';
import Login from './Login';
import '../styles/admin.css';

/** Signs in through Supabase. The database decides who is an admin, see supabase/security.sql. */
const AdminApp = () => {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.assign('/');
  };

  if (session === undefined) return null;
  return session ? <Dashboard onExit={signOut} /> : <TrackPage><Login /></TrackPage>;
};

export default AdminApp;
