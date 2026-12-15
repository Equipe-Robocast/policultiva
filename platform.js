/* Policultiva — plataforma: boas-vindas, conta (login/cadastro/sair) e catálogo. Fala com server.js via /api. */
(function () {
  const h = React.createElement;
  const CATS = ['Hortaliças', 'Frutas', 'Grãos e cereais', 'Raízes e tubérculos', 'Laticínios e ovos', 'Mel e derivados', 'Beneficiados', 'Mudas e sementes', 'Outros'];
  const UNITS = ['kg', 'unidade', 'litro', 'caixa', 'saco', 'dúzia', 'maço'];
  const opts = (a) => a.map((x) => ({ value: x, label: x }));
  async function api(path, method, body) {
    const sb = window.POLICULTIVA_SUPABASE;
    if (!sb) throw new Error('Supabase não foi configurado. Confira config.js e a conexão com a internet.');
    method = (method || 'GET').toUpperCase();
    const [resource, queryString = ''] = String(path).split('?');
    const parts = resource.split('/');
    const route = parts[0];
    const id = parts[1];
    const fail = (error) => { if (error) throw new Error(error.message || 'Erro ao acessar o Supabase.'); };

    if (route === 'register' && method === 'POST') {
      const { data, error } = await sb.auth.signUp({
        email: String(body.email || '').trim().toLowerCase(),
        password: String(body.password || ''),
        options: { data: { name: body.name || '', farm: body.farm || '', phone: body.phone || '', location: body.location || '' } }
      });
      fail(error);
      if (!data.session) return { ok: true, confirmationRequired: true };
      return { ok: true };
    }
    if (route === 'login' && method === 'POST') {
      const { error } = await sb.auth.signInWithPassword({ email: String(body.email || '').trim().toLowerCase(), password: String(body.password || '') });
      fail(error); return { ok: true };
    }
    if (route === 'logout' && method === 'POST') {
      const { error } = await sb.auth.signOut(); fail(error); return { ok: true };
    }
    if (route === 'me') {
      const { data, error } = await sb.auth.getUser(); fail(error);
      const u = data.user;
      return { user: u ? { id: u.id, email: u.email, name: u.user_metadata?.name || '', farm: u.user_metadata?.farm || '', phone: u.user_metadata?.phone || '', location: u.user_metadata?.location || '' } : null };
    }
    if (route === 'products' && method === 'GET' && !id) {
      const params = new URLSearchParams(queryString);
      const q = params.get('q') || '';
      const category = params.get('category') || '';
      const mine = params.get('mine') === '1';
      let query = sb.from('products').select('*').order('created_at', { ascending: false });
      if (category) query = query.eq('category', category);
      if (q) query = query.or(`name.ilike.%${q.replace(/[(),]/g, ' ')}%,description.ilike.%${q.replace(/[(),]/g, ' ')}%,location.ilike.%${q.replace(/[(),]/g, ' ')}%,farmer.ilike.%${q.replace(/[(),]/g, ' ')}%`);
      if (mine) {
        const { data: authData, error: authError } = await sb.auth.getUser(); fail(authError);
        if (!authData.user) throw new Error('Entre na sua conta.');
        query = query.eq('owner_id', authData.user.id);
      }
      const { data, error } = await query; fail(error);
      return { products: (data || []).map(p => ({ ...p, user_id: p.owner_id, mine: mine })) };
    }
    if (route === 'products') {
      const { data: authData, error: authError } = await sb.auth.getUser(); fail(authError);
      const user = authData.user;
      if (!user) throw new Error('Entre na sua conta.');
      if (method === 'POST' && !id) {
        const meta = user.user_metadata || {};
        const row = { owner_id: user.id, farmer: meta.name || '', farm: meta.farm || '', name: body.name || '', category: body.category || '', description: body.description || '', quantity: Number(body.quantity || 0), unit: body.unit || 'kg', price: Number(body.price || 0), photo: body.photo || '', location: body.location || '', contact: body.contact || '' };
        const { error } = await sb.from('products').insert(row); fail(error); return { ok: true };
      }
      if (id && method === 'PUT') {
        const row = { name: body.name || '', category: body.category || '', description: body.description || '', quantity: Number(body.quantity || 0), unit: body.unit || 'kg', price: Number(body.price || 0), photo: body.photo || '', location: body.location || '', contact: body.contact || '' };
        const { error } = await sb.from('products').update(row).eq('id', id).eq('owner_id', user.id); fail(error); return { ok: true };
      }
      if (id && method === 'DELETE') {
        const { error } = await sb.from('products').delete().eq('id', id).eq('owner_id', user.id); fail(error); return { ok: true };
      }
    }
    throw new Error('Operação não reconhecida: ' + resource);
  }
  const nav = (r) => { window.location.hash = r; window.scrollTo(0, 0); };
  const useHash = () => { const [v, s] = useState(location.hash.slice(1)); useEffect(() => { const f = () => s(location.hash.slice(1)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); return v; };
  const Logo = ({ size = 40 }) => h('img', { src: 'logo.svg', alt: 'Logo Policultiva', width: size, height: size, className: 'rounded-xl shrink-0' });
  const Field = ({ label, children, className }) => h('div', { className }, h(Label, null, label), children);
  const Err = ({ msg }) => msg ? h('p', { role: 'alert', className: 'text-sm text-destructive font-medium' }, msg) : null;

  function NavBar({ user, route, onLogout }) {
    const items = [['/', 'Início'], ['/catalogo', 'Catálogo']].concat(user ? [['', 'Minha fazenda'], ['/meus-produtos', 'Meus produtos']] : [['/entrar', 'Entrar'], ['/cadastrar', 'Cadastrar']]);
    const cur = route.startsWith('/') ? route : '';
    return h('div', { className: 'bg-card border-b', style: { paddingTop: 'env(safe-area-inset-top, 0px)' } },
      h('div', { className: 'max-w-6xl mx-auto gutter py-2 flex items-center gap-3' },
        h('a', { href: '#/', className: 'flex items-center gap-2 shrink-0', 'aria-label': 'Página inicial' }, h(Logo, { size: 32 }), h('span', { className: 'font-heading font-extrabold tracking-wide hidden sm:inline' }, 'POLICULTIVA')),
        h('nav', { className: 'scroll-x flex gap-1 flex-1', 'aria-label': 'Principal' }, items.map(([r, l]) => h('button', { key: l, onClick: () => nav(r), 'aria-current': cur === r ? 'page' : undefined, className: 'px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap ' + (cur === r ? 'bg-primary/10 text-primary' : 'hover:bg-accent') }, l))),
        user && h(Button, { variant: 'outline', size: 'sm', onClick: onLogout }, 'Sair da conta')));
  }

  function Welcome({ user }) {
    return h('main', { className: 'min-h-[80vh] flex items-center justify-center gutter py-10 bg-gradient-to-b from-emerald-50 to-background dark:from-emerald-950/40' },
      h('div', { className: 'text-center max-w-2xl' },
        h('img', { src: 'logo.svg', alt: 'Logo Policultiva', className: 'w-28 h-28 mx-auto rounded-3xl shadow-soft' }),
        h('h1', { className: 'font-heading font-extrabold text-5xl sm:text-7xl tracking-tight mt-6 text-emerald-700 dark:text-emerald-400' }, 'POLICULTIVA'),
        h('p', { className: 'mt-4 text-lg text-muted-foreground' }, 'Gerencie sua propriedade e venda sua produção direto ao comprador. Agricultura familiar, diversificada e sustentável.'),
        h('div', { className: 'mt-8 flex flex-col sm:flex-row gap-3 justify-center' },
          user ? h(Button, { size: 'lg', onClick: () => nav('') }, 'Ir para minha fazenda') : [h(Button, { key: 1, size: 'lg', onClick: () => nav('/entrar') }, 'ENTRAR'), h(Button, { key: 2, size: 'lg', variant: 'outline', onClick: () => nav('/cadastrar') }, 'CADASTRAR')],
          h(Button, { size: 'lg', variant: 'ghost', onClick: () => nav('/catalogo') }, 'Ver catálogo'))));
  }

  function AuthPage({ mode, onDone }) {
    const reg = mode === 'register';
    const [f, setF] = useState({ name: '', email: '', password: '', farm: '', phone: '', location: '' });
    const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    const submit = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { const result = await api(reg ? 'register' : 'login', 'POST', f); if (result.confirmationRequired) { setErr('Conta criada! Confirme seu e-mail pelo link enviado antes de entrar.'); return; } await onDone(); } catch (x) { setErr(x.message); } setBusy(false); };
    return h('main', { className: 'max-w-md mx-auto gutter py-10' }, h(Card, null, h(CardContent, null,
      h('div', { className: 'flex items-center gap-3 mb-4' }, h(Logo), h('h1', { className: 'font-heading text-2xl font-extrabold' }, reg ? 'Criar conta' : 'Entrar')),
      h('form', { onSubmit: submit, className: 'space-y-3' },
        reg && h(Field, { label: 'Seu nome' }, h(Input, { value: f.name, onChange: set('name'), required: true, autoComplete: 'name' })),
        h(Field, { label: 'E-mail' }, h(Input, { type: 'email', value: f.email, onChange: set('email'), required: true, autoComplete: 'email' })),
        h(Field, { label: reg ? 'Senha (mínimo 8 caracteres)' : 'Senha' }, h(Input, { type: 'password', value: f.password, onChange: set('password'), required: true, minLength: reg ? 8 : undefined, autoComplete: reg ? 'new-password' : 'current-password' })),
        reg && h(Field, { label: 'Nome da propriedade' }, h(Input, { value: f.farm, onChange: set('farm') })),
        reg && h(Field, { label: 'Região / localização' }, h(Input, { value: f.location, onChange: set('location'), placeholder: 'Ex.: Guaramiranga - CE' })),
        reg && h(Field, { label: 'Telefone / WhatsApp' }, h(Input, { value: f.phone, onChange: set('phone'), inputMode: 'tel' })),
        h(Err, { msg: err }),
        h(Button, { type: 'submit', className: 'w-full', disabled: busy }, busy ? 'Aguarde…' : reg ? 'Cadastrar' : 'Entrar')),
      h('p', { className: 'text-sm text-muted-foreground mt-4 text-center' }, reg ? 'Já tem conta? ' : 'Ainda não tem conta? ', h('a', { className: 'text-primary font-semibold', href: reg ? '#/entrar' : '#/cadastrar' }, reg ? 'Entrar' : 'Cadastrar')))));
  }

  const wa = (c) => { const d = String(c || '').replace(/\D/g, ''); return d.length >= 10 ? 'https://wa.me/' + (d.length <= 11 ? '55' + d : d) : null; };
  function Card1({ p, onOpen, actions }) {
    return h(Card, { className: 'overflow-hidden flex flex-col' },
      p.photo ? h('img', { src: p.photo, alt: p.name, loading: 'lazy', className: 'w-full h-40 object-cover' }) : h('div', { className: 'h-40 bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center' }, h(Leaf, { className: 'w-10 h-10 text-emerald-600' })),
      h('div', { className: 'p-4 flex-1 flex flex-col gap-1' },
        h('div', { className: 'flex items-start justify-between gap-2' }, h('h3', { className: 'font-heading font-bold text-lg leading-tight' }, p.name), p.category && h(Badge, { className: 'bg-secondary' }, p.category)),
        h('p', { className: 'text-sm text-muted-foreground' }, p.farm || p.farmer),
        h('p', { className: 'text-xl font-extrabold text-primary mt-1' }, brl(p.price), h('span', { className: 'text-sm font-medium text-muted-foreground' }, ' / ' + (p.unit || 'un'))),
        h('p', { className: 'text-sm ' + (p.quantity > 0 ? '' : 'text-destructive font-semibold') }, p.quantity > 0 ? p.quantity + ' ' + (p.unit || '') + ' disponíveis' : 'Esgotado'),
        h('div', { className: 'mt-auto pt-3 flex gap-2' }, actions || h(Button, { size: 'sm', className: 'w-full', onClick: () => onOpen(p) }, 'Ver mais / contato'))));
  }
  function Detail({ p, onClose }) {
    if (!p) return null; const link = wa(p.contact);
    return h(Dialog, { open: true, onClose, title: p.name, description: (p.farm || p.farmer) + (p.location ? ' · ' + p.location : ''), wide: true },
      p.photo && h('img', { src: p.photo, alt: p.name, className: 'w-full max-h-64 object-cover rounded-lg mb-3' }),
      h('p', { className: 'text-sm whitespace-pre-wrap' }, p.description || 'Sem descrição.'),
      h('p', { className: 'mt-3 font-bold text-primary' }, brl(p.price) + ' / ' + p.unit + ' · ' + p.quantity + ' ' + p.unit + ' disponíveis'),
      h('p', { className: 'mt-2 text-sm' }, h('b', null, 'Produtor: '), p.farmer), h('p', { className: 'text-sm' }, h('b', null, 'Contato: '), p.contact || 'não informado'),
      link && h('a', { href: link, target: '_blank', rel: 'noopener', className: 'mt-4 inline-flex h-10 px-4 items-center rounded-lg bg-primary text-primary-foreground text-sm font-semibold' }, 'Chamar no WhatsApp'));
  }
  function useProducts(mine, q, cat) {
    const [list, setList] = useState(null), [err, setErr] = useState('');
    const load = useCallback(() => api('products?q=' + encodeURIComponent(q) + '&category=' + encodeURIComponent(cat) + (mine ? '&mine=1' : '')).then((r) => { setList(r.products); setErr(''); }).catch((e) => setErr(e.message)), [mine, q, cat]);
    useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);
    return [list, err, load];
  }
  function Filters({ q, setQ, cat, setCat }) {
    return h('div', { className: 'flex flex-col sm:flex-row gap-2 mb-4' }, h(Input, { type: 'search', value: q, onChange: (e) => setQ(e.target.value), placeholder: 'Buscar produto, produtor ou região…', 'aria-label': 'Buscar' }), h('div', { className: 'sm:w-64' }, h(Select, { value: cat, onValueChange: setCat, options: opts(CATS), placeholder: 'Todas as categorias' })));
  }
  function Grid({ list, err, render }) {
    if (err) return h(Err, { msg: err });
    if (!list) return h('p', { className: 'text-muted-foreground' }, 'Carregando…');
    if (!list.length) return h('p', { className: 'text-muted-foreground py-10 text-center' }, 'Nenhum produto encontrado.');
    return h('div', { className: 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' }, list.map((p) => h('div', { key: p.id }, render(p))));
  }
  function Catalog() {
    const [q, setQ] = useState(''), [cat, setCat] = useState(''), [sel, setSel] = useState(null);
    const [list, err] = useProducts(false, q, cat);
    return h('main', { className: 'max-w-6xl mx-auto gutter py-6' }, h('h1', { className: 'font-heading text-3xl font-extrabold mb-1' }, 'Catálogo de Produtos'), h('p', { className: 'text-muted-foreground mb-4' }, 'Direto de quem produz.'),
      h(Filters, { q, setQ, cat, setCat }), h(Grid, { list, err, render: (p) => h(Card1, { p, onOpen: setSel }) }), h(Detail, { p: sel, onClose: () => setSel(null) }));
  }

  function shrink(file) {
    return new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(file); im.onload = () => { const k = Math.min(1, 800 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.8)); }; im.onerror = () => no(new Error('Imagem inválida.')); im.src = u; });
  }
  function ProductForm({ user, p, onClose, onSaved }) {
    const [f, setF] = useState(p || { name: '', category: '', description: '', quantity: '', unit: 'kg', price: '', photo: '', location: user.location || '', contact: user.phone || '' });
    const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    const pick = async (e) => { try { if (e.target.files[0]) setF({ ...f, photo: await shrink(e.target.files[0]) }); } catch (x) { setErr(x.message); } };
    const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { await api(p ? 'products/' + p.id : 'products', p ? 'PUT' : 'POST', f); onSaved(); onClose(); } catch (x) { setErr(x.message); } setBusy(false); };
    return h(Dialog, { open: true, onClose, title: p ? 'Editar produto' : 'Novo produto', wide: true }, h('form', { onSubmit: submit, className: 'space-y-3' },
      h(Field, { label: 'Nome do produto' }, h(Input, { value: f.name, onChange: set('name'), required: true })),
      h(Field, { label: 'Categoria' }, h(Select, { value: f.category, onValueChange: (v) => setF({ ...f, category: v }), options: opts(CATS), placeholder: 'Escolha…' })),
      h(Field, { label: 'Descrição' }, h('textarea', { value: f.description, onChange: set('description'), rows: 3, className: 'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm' })),
      h('div', { className: 'grid grid-cols-3 gap-2' },
        h(Field, { label: 'Quantidade' }, h(Input, { type: 'number', min: 0, step: 'any', value: f.quantity, onChange: set('quantity'), required: true })),
        h(Field, { label: 'Unidade' }, h(Select, { value: f.unit, onValueChange: (v) => setF({ ...f, unit: v }), options: opts(UNITS) })),
        h(Field, { label: 'Preço (R$)' }, h(Input, { type: 'number', min: 0, step: '0.01', value: f.price, onChange: set('price'), required: true }))),
      h(Field, { label: 'Foto' }, h('input', { type: 'file', accept: 'image/*', onChange: pick, className: 'text-sm' }), f.photo && h('img', { src: f.photo, alt: 'Prévia', className: 'mt-2 h-24 rounded-lg object-cover' })),
      h(Field, { label: 'Localização / região de produção' }, h(Input, { value: f.location, onChange: set('location') })),
      h(Field, { label: 'Contato (telefone/WhatsApp ou e-mail)' }, h(Input, { value: f.contact, onChange: set('contact') })),
      h(Err, { msg: err }), h(Button, { type: 'submit', className: 'w-full', disabled: busy }, busy ? 'Salvando…' : 'Salvar')));
  }
  function MyProducts({ user }) {
    const [q, setQ] = useState(''), [cat, setCat] = useState(''), [edit, setEdit] = useState(null), [msg, setMsg] = useState('');
    const [list, err, load] = useProducts(true, q, cat);
    const act = async (fn) => { try { await fn(); setMsg(''); load(); } catch (e) { setMsg(e.message); } };
    const qty = (p) => { const v = prompt('Nova quantidade disponível (' + p.unit + '):', p.quantity); if (v !== null && v.trim() !== '') act(() => api('products/' + p.id, 'PUT', { ...p, quantity: Number(String(v).replace(',', '.')) })); };
    const del = (p) => { if (confirm('Excluir "' + p.name + '"? Esta ação não pode ser desfeita.')) act(() => api('products/' + p.id, 'DELETE')); };
    return h('main', { className: 'max-w-6xl mx-auto gutter py-6' },
      h('div', { className: 'flex items-center justify-between gap-3 mb-1' }, h('h1', { className: 'font-heading text-3xl font-extrabold' }, 'Meus produtos'), h(Button, { onClick: () => setEdit({}) }, '+ Novo produto')),
      h('p', { className: 'text-muted-foreground mb-4' }, 'Olá, ' + user.name + '. Aqui você gerencia o que aparece no catálogo.'),
      h(Filters, { q, setQ, cat, setCat }), h(Err, { msg }),
      h(Grid, { list, err, render: (p) => h(Card1, { p, actions: [h(Button, { key: 'q', size: 'sm', variant: 'outline', onClick: () => qty(p) }, 'Quantidade'), h(Button, { key: 'e', size: 'sm', variant: 'outline', onClick: () => setEdit(p) }, 'Editar'), h(Button, { key: 'd', size: 'sm', variant: 'destructive', onClick: () => del(p), 'aria-label': 'Excluir ' + p.name }, 'Excluir')] }) }),
      edit && h(ProductForm, { user, p: edit.id ? edit : null, onClose: () => setEdit(null), onSaved: load }));
  }

  function Root() {
    const [user, setUser] = useState(undefined), route = useHash();
    const refresh = useCallback(() => api('me').then((r) => { window.POLI_USER = r.user ? r.user.id : ''; setUser(r.user); return r.user; }).catch(() => setUser(null)), []);
    useEffect(() => { refresh(); }, [refresh]);
    const logout = async () => { try { await api('logout', 'POST'); } catch (e) {} window.POLI_USER = ''; setUser(null); nav('/'); }; // só encerra a sessão
    if (user === undefined) return h('p', { className: 'p-8 text-center text-muted-foreground' }, 'Carregando…');
    let view;
    if (route === '/catalogo') view = h(Catalog);
    else if (route === '/entrar' || route === '/cadastrar') view = user ? (nav(''), null) : h(AuthPage, { key: route, mode: route === '/cadastrar' ? 'register' : 'login', onDone: async () => { await refresh(); nav(''); } });
    else if (route === '/meus-produtos') view = user ? h(MyProducts, { user }) : (nav('/entrar'), null);
    else if (!route.startsWith('/') && user) view = h(window.FarmApp, { key: user.id });
    else view = h(Welcome, { user });
    return h('div', null, h(NavBar, { user, route, onLogout: logout }), view);
  }
  ReactDOM.createRoot(document.getElementById('root')).render(h(Root));
})();
