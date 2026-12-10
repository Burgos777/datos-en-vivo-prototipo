import { supabase, isSupabaseConfigured } from './supabaseClient';
import { DashboardMetricsService } from './dashboardDomain';

type ApiInit = RequestInit & { body?: BodyInit | null };

const dashboardMetrics = new DashboardMetricsService();

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

const authUser = (profile: any, id: string) => ({
  userId: id,
  username: profile?.username || '',
  rol: profile?.role || 'viewer',
  nombre: profile?.full_name || profile?.username || '',
});

const getProfile = async (id: string) => {
  const { data } = await supabase!.from('profiles').select('*').eq('id', id).maybeSingle();
  return data;
};

const selected = (value: string | null, all: string[]) => {
  if (!value) return all;
  const values = value.split(',').map(item => item.trim()).filter(Boolean);
  return values.length ? all.filter(item => values.includes(item)) : all;
};

const handleRequest = async (input: RequestInfo | URL, init?: ApiInit): Promise<Response> => {
  const requestUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  const url = new URL(requestUrl, window.location.origin);
  const method = (init?.method || 'GET').toUpperCase();
  const body = init?.body ? JSON.parse(String(init.body)) : {};

  if (url.pathname === '/api/auth/login' && method === 'POST') {
    const username = String(body.username || '').trim();
    const email = username.includes('@') ? username : `${username}@datosenvivo.local`;
    const { data, error } = await supabase!.auth.signInWithPassword({ email, password: body.password });
    if (error || !data.user) return json({ error: 'Usuario o contraseña incorrectos' }, 401);
    const profile = await getProfile(data.user.id);
    if (!profile?.active) { await supabase!.auth.signOut(); return json({ error: 'Usuario inactivo' }, 403); }
    return json({ token: data.session?.access_token, user: authUser(profile, data.user.id) });
  }
  if (url.pathname === '/api/auth/verify') {
    const { data } = await supabase!.auth.getSession();
    if (!data.session?.user) return json({ error: 'SESSION_INVALIDATED' }, 401);
    const profile = await getProfile(data.session.user.id);
    if (!profile?.active) return json({ error: 'SESSION_INVALIDATED' }, 401);
    return json({ user: authUser(profile, data.session.user.id) });
  }
  if (url.pathname === '/api/auth/logout') { await supabase!.auth.signOut(); return json({ success: true }); }

  const { data: session } = await supabase!.auth.getSession();
  if (!session.session) return json({ error: 'SESSION_INVALIDATED' }, 401);

  if (url.pathname === '/api/live-data/options') {
    const { data: units } = await supabase!.from('units').select('name').eq('active', true).order('name');
    const { data: services } = await supabase!.from('live_data').select('service').order('service');
    return json({ units: [...new Set((units || []).map(row => row.name))], services: [...new Set((services || []).map(row => row.service))] });
  }
  if (url.pathname === '/api/live-data') {
    const { data: allUnits } = await supabase!.from('units').select('id,name').eq('active', true);
    const unitNames = selected(url.searchParams.get('unit'), (allUnits || []).map(row => row.name));
    const serviceNames = selected(url.searchParams.get('service'), ['Soporte', 'Caja', 'Atencion general', 'Radicacion']);
    const unitIds = (allUnits || []).filter(row => unitNames.includes(row.name)).map(row => row.id);
    let query = supabase!.from('live_data').select('*, units(name)').in('unit_id', unitIds.length ? unitIds : [-1]).in('service', serviceNames);
    const { data: rows, error } = await query;
    if (error) return json({ error: error.message }, 500);
    const granularity = url.searchParams.get('granularity') || 'minute';
    return json({ data: dashboardMetrics.aggregate(rows || [], granularity), globals: dashboardMetrics.buildGlobals(rows || [], unitNames, serviceNames) });
  }
  if (url.pathname === '/api/admin/users' && method === 'GET') {
    const profile = await getProfile(session.session.user.id);
    if (profile?.role !== 'admin') return json({ error: 'No autorizado' }, 403);
    const { data, error } = await supabase!.from('profiles').select('*').order('created_at');
    if (error) return json({ error: error.message }, 500);
    return json((data || []).map(row => ({ id: row.id, userId: row.id, username: row.username, rol: row.role, nombre: row.full_name, activo: row.active, created_at: row.created_at, is_online: false })));
  }
  if (url.pathname === '/api/admin/users' && method === 'POST') {
    const response = await fetch('/.netlify/functions/admin-create-user', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.session.access_token}`,
      },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    return json(result, response.status);
  }
  if (url.pathname.startsWith('/api/admin/users/') && method === 'PUT') {
    const profile = await getProfile(session.session.user.id);
    if (profile?.role !== 'admin') return json({ error: 'No autorizado' }, 403);
    const id = url.pathname.split('/').pop();
    const { error } = await supabase!.from('profiles').update({ full_name: body.nombre, role: body.rol, active: body.activo }).eq('id', id);
    return error ? json({ error: error.message }, 500) : json({ success: true });
  }
  if (url.pathname.startsWith('/api/admin/users/') && method === 'DELETE') {
    const response = await fetch(`/.netlify/functions/admin-delete-user/${url.pathname.split('/').pop()}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${session.session.access_token}`,
      },
    });
    const result = await response.json();
    return json(result, response.status);
  }
  if (url.pathname === '/api/agents-by-unit' || url.pathname === '/api/all-agents' || url.pathname === '/api/waiting-tickets' || url.pathname === '/api/service-tickets') return json([]);
  return json({ error: 'Ruta no disponible' }, 404);
};

export function installSupabaseApi() {
  if (!isSupabaseConfigured || import.meta.env.VITE_DEMO_MODE !== 'false') return;
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const requestUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (new URL(requestUrl, window.location.origin).pathname.startsWith('/api/')) return handleRequest(input, init);
    return originalFetch(input, init);
  };
}
