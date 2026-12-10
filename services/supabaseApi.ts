import { supabase, isSupabaseConfigured } from './supabaseClient';

type ApiInit = RequestInit & { body?: BodyInit | null };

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

const clock = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const aggregate = (rows: any[], units: string[], services: string[], granularity: string) => {
  const buckets = new Map<string, any>();
  rows.forEach(row => {
    const date = new Date(row.captured_at);
    const minute = date.getHours() * 60 + date.getMinutes();
    const bucket = granularity === 'hour'
      ? Math.floor(minute / 60) * 60
      : granularity === '30min' ? Math.floor(minute / 30) * 30 : minute;
    const hour = Math.floor(bucket / 60);
    const mins = bucket % 60;
    const key = `${String(hour).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    const current = buckets.get(key) || { Hora_Minuto: key, Atendidos: 0, Abandonos: 0, TurnosConEspera: 0, Total_Turnos: 0, waitWeighted: 0, serviceWeighted: 0 };
    const total = Number(row.total_turns || 0);
    const served = Number(row.served || 0);
    current.Atendidos += served;
    current.Abandonos += Number(row.abandoned || 0);
    current.TurnosConEspera += total;
    current.Total_Turnos += total;
    current.waitWeighted += Number(row.wait_seconds || 0) * total;
    current.serviceWeighted += Number(row.service_seconds || 0) * served;
    buckets.set(key, current);
  });
  return [...buckets.values()].sort((a, b) => a.Hora_Minuto.localeCompare(b.Hora_Minuto)).map(row => ({
    Hora_Minuto: row.Hora_Minuto,
    Atendidos: row.Atendidos,
    Abandonos: row.Abandonos,
    TurnosConEspera: row.TurnosConEspera,
    Segundos_Espera: Math.round(row.waitWeighted / Math.max(row.TurnosConEspera, 1)),
    Segundos_Servicio: Math.round(row.serviceWeighted / Math.max(row.Atendidos, 1)),
    Total_Turnos: row.Total_Turnos,
  }));
};

const buildGlobals = (rows: any[], unitNames: string[], serviceNames: string[]) => {
  const total = rows.reduce((sum, row) => sum + Number(row.total_turns || 0), 0);
  const served = rows.reduce((sum, row) => sum + Number(row.served || 0), 0);
  const abandoned = rows.reduce((sum, row) => sum + Number(row.abandoned || 0), 0);
  const waitTotal = rows.reduce((sum, row) => sum + Number(row.total_turns || 0), 0);
  const avgWait = rows.reduce((sum, row) => sum + Number(row.wait_seconds || 0) * Number(row.total_turns || 0), 0) / Math.max(waitTotal, 1);
  const avgService = rows.reduce((sum, row) => sum + Number(row.service_seconds || 0) * Number(row.served || 0), 0) / Math.max(served, 1);
  const unitRows = unitNames.map(name => {
    const items = rows.filter(row => row.units?.name === name);
    const volume = items.reduce((sum, row) => sum + Number(row.total_turns || 0), 0);
    const unitServed = items.reduce((sum, row) => sum + Number(row.served || 0), 0);
    const unitAbandoned = items.reduce((sum, row) => sum + Number(row.abandoned || 0), 0);
    const wait = items.reduce((sum, row) => sum + Number(row.wait_seconds || 0) * Number(row.total_turns || 0), 0) / Math.max(volume, 1);
    const service = items.reduce((sum, row) => sum + Number(row.service_seconds || 0) * Number(row.served || 0), 0) / Math.max(unitServed, 1);
    return { Oficina: name, AvgEspera: Math.round(wait), AvgServicio: Math.round(service), TotalVolumen: volume, TotalAbandonos: unitAbandoned, PorcentajeEnObjetivo: Math.max(0, Math.round((unitServed / Math.max(volume, 1)) * 100)), WaitingTimeStandard: 420, WaitingTimeWarning: 480, WaitingTimeCritical: 720, ServiceTimeWarning: 480, ServiceTimeCritical: 720 };
  });
  const serviceRows = serviceNames.map(name => {
    const items = rows.filter(row => row.service === name);
    const volume = items.reduce((sum, row) => sum + Number(row.total_turns || 0), 0);
    const service = items.reduce((sum, row) => sum + Number(row.service_seconds || 0) * Number(row.served || 0), 0) / Math.max(items.reduce((sum, row) => sum + Number(row.served || 0), 0), 1);
    const wait = items.reduce((sum, row) => sum + Number(row.wait_seconds || 0) * Number(row.total_turns || 0), 0) / Math.max(volume, 1);
    return { Servicio: name, AvgEspera: Math.round(wait), AvgServicio: Math.round(service), TotalVolumen: volume, TotalAbandonos: items.reduce((sum, row) => sum + Number(row.abandoned || 0), 0), PorcentajeEnObjetivo: Math.max(0, Math.round((items.reduce((sum, row) => sum + Number(row.served || 0), 0) / Math.max(volume, 1)) * 100)), WaitingTimeStandard: 420, WaitingTimeWarning: 480, WaitingTimeCritical: 720, ServiceTimeWarning: 480, ServiceTimeCritical: 720 };
  });
  const sort = (key: string) => (a: any, b: any) => Number(b[key] || 0) - Number(a[key] || 0);
  const rankings = {
    Top_Unidades_Espera: [...unitRows].sort(sort('AvgEspera')),
    Top_Unidades_Servicio: [...unitRows].sort(sort('AvgServicio')),
    Top_Unidades_Volumen: [...unitRows].sort(sort('TotalVolumen')),
    Top_Unidades_Abandonos: [...unitRows].sort(sort('TotalAbandonos')),
    Top_Servicios_Espera: [...serviceRows].sort(sort('AvgEspera')),
    Top_Servicios_Servicio: [...serviceRows].sort(sort('AvgServicio')),
    Top_Servicios_Volumen: [...serviceRows].sort(sort('TotalVolumen')),
    Top_Servicios_Abandonos: [...serviceRows].sort(sort('TotalAbandonos')),
  };
  const waitingByUnit = unitRows.map(row => ({ UnitName: row.Oficina, CurrentlyWaiting: Math.max(0, row.TotalVolumen - row.TotalAbandonos - Math.round(row.TotalVolumen * row.PorcentajeEnObjetivo / 100)), MaxWaitingTime: clock(row.AvgEspera), MaxServiceTime: clock(row.AvgServicio), AgentsSignedIn: 0, AgentsInService: 0, AgentsIdle: 0, AgentsInBackOffice: 0, AgentsInReception: 0 }));
  return {
    Global_TotalTurnos: total, Global_Atendidos: served, Global_Abandonados: abandoned,
    Global_AvgEsperaSeg: Math.round(avgWait), Global_AvgAtencionSeg: Math.round(avgService),
    Global_AvgWaitingTimeWarning: 480, Global_AvgWaitingTimeCritical: 720, Global_AvgServiceTimeWarning: 480, Global_AvgServiceTimeCritical: 720,
    Global_PorcentajeEsperaEnObjetivo: total ? (served / total) * 100 : 0,
    CurrentlyWaiting: waitingByUnit.reduce((sum, row) => sum + row.CurrentlyWaiting, 0), CurrentlyInService: 0,
    MaxWaitingTime: clock(Math.max(...unitRows.map(row => row.AvgEspera), 0)), MaxServiceTime: clock(Math.max(...unitRows.map(row => row.AvgServicio), 0)),
    AgentsSignedIn: 0, AgentsIdle: 0, AgentsInBackOffice: 0, AgentsInService: 0, AgentsInReception: 0,
    WaitingByUnit: waitingByUnit,
    ...rankings,
  };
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
    return json({ data: aggregate(rows || [], unitNames, serviceNames, granularity), globals: buildGlobals(rows || [], unitNames, serviceNames) });
  }
  if (url.pathname === '/api/admin/users' && method === 'GET') {
    const profile = await getProfile(session.session.user.id);
    if (profile?.role !== 'admin') return json({ error: 'No autorizado' }, 403);
    const { data, error } = await supabase!.from('profiles').select('*').order('created_at');
    if (error) return json({ error: error.message }, 500);
    return json((data || []).map(row => ({ id: row.id, userId: row.id, username: row.username, rol: row.role, nombre: row.full_name, activo: row.active, created_at: row.created_at, is_online: false })));
  }
  if (url.pathname === '/api/admin/users' && method === 'POST') return json({ error: 'Los usuarios se crean desde Authentication en Supabase; luego se asigna el perfil desde este panel.' }, 501);
  if (url.pathname.startsWith('/api/admin/users/') && method === 'PUT') {
    const profile = await getProfile(session.session.user.id);
    if (profile?.role !== 'admin') return json({ error: 'No autorizado' }, 403);
    const id = url.pathname.split('/').pop();
    const { error } = await supabase!.from('profiles').update({ full_name: body.nombre, role: body.rol, active: body.activo }).eq('id', id);
    return error ? json({ error: error.message }, 500) : json({ success: true });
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
