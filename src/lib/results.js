import { supabase } from './supabase';

export const QUALIFYING_SCORE = 50;

export async function hasPlayed({ name, class: grade, school }) {
  const { data, error } = await supabase.rpc('has_played', { p_name: name, p_class: grade, p_school: school });
  if (error) throw error;
  return data;
}

export async function saveResult({ user, score, totalMs }) {
  const { error } = await supabase.from('quiz_results').insert([
    { name: user.name, class: user.class, school: user.school, score, total_time_ms: totalMs },
  ]);
  if (error) throw error;
}

/** Everyone who qualified, best score first and fastest first on a tie, plus the number of players. */
export async function loadLeaderboard() {
  const [qualifiers, everyone] = await Promise.all([
    supabase.from('quiz_results').select('*').gte('score', QUALIFYING_SCORE)
      .order('score', { ascending: false }).order('total_time_ms', { ascending: true }),
    supabase.from('quiz_results').select('*', { count: 'exact', head: true }),
  ]);
  if (qualifiers.error || everyone.error) throw qualifiers.error ?? everyone.error;
  return { qualifiers: qualifiers.data, participants: everyone.count ?? 0 };
}

export async function deleteAllResults() {
  const { error } = await supabase.from('quiz_results').delete().not('id', 'eq', 0);
  if (error) throw error;
}
