/* Policultiva — configuração pública do Supabase.
   Cole aqui a Project URL e a publishable/anon key do seu projeto Supabase.
   Nunca coloque service_role key ou senha administrativa neste arquivo. */
(function () {
  const SUPABASE_URL = 'COLE_AQUI_SUA_SUPABASE_PROJECT_URL';
  const SUPABASE_ANON_KEY = 'COLE_AQUI_SUA_SUPABASE_PUBLISHABLE_OU_ANON_KEY';
  if (!window.supabase || SUPABASE_URL.startsWith('COLE_AQUI') || SUPABASE_ANON_KEY.startsWith('COLE_AQUI')) {
    console.warn('Policultiva: configure config.js com os dados públicos do Supabase.');
    return;
  }
  window.POLICULTIVA_SUPABASE = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
})();
