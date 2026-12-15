POLICULTIVA — GitHub Pages + Supabase

1) Envie os arquivos desta pasta para a raiz do repositório equipe-robocast/policultiva.
2) No Supabase > SQL Editor, execute supabase-setup.sql.
3) No Supabase > Authentication > URL Configuration, defina Site URL como https://equipe-robocast.github.io/policultiva/ e adicione esse endereço em Redirect URLs.
4) No GitHub > Settings > Pages, publique a branch/pasta que contém index.html.
5) Abra https://equipe-robocast.github.io/policultiva/ e teste cadastro, login e catálogo.

NOTAS IMPORTANTES
- config.js já contém a Project URL e a publishable key fornecidas. Nunca coloque service_role ou secret key no frontend.
- O cadastro pode exigir confirmação de e-mail. Nesse caso, abra o link enviado ao e-mail antes de entrar.
- Cadastro/login e catálogo de produtos usam Supabase nesta versão. As telas e dados internos da fazenda que ainda usam armazenamento local no script.js não foram migrados para sincronização na nuvem.
- GitHub Pages é hospedagem estática e não executa server.js; esse arquivo não faz parte do pacote de publicação.
