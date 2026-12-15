/* Policultiva — configuração pública do Supabase.
   A publishable key pode ficar no frontend. Nunca use service_role/secret aqui. */
(function () {
  const SUPABASE_URL = 'https://fgizknrimvcyveuhgvwv.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_cG3zCeDUKbMxyQ5qQDWlrg_v7Pq2LLC';

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.error('Policultiva: biblioteca do Supabase não foi carregada.');
    return;
  }

  window.POLICULTIVA_SUPABASE = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );
})();
