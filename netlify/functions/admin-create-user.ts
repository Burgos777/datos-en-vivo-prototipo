import { createClient } from '@supabase/supabase-js';

type RequestBody = {
  username?: string;
  password?: string;
  nombre?: string;
  rol?: 'admin' | 'viewer';
};

const json = (body: unknown, statusCode = 200) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const handler = async (event: { httpMethod?: string; headers?: Record<string, string | undefined>; body?: string | null }) => {
  if (event.httpMethod !== 'POST') return json({ error: 'Método no permitido' }, 405);

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  if (!serviceRoleKey || !supabaseUrl) return json({ error: 'Falta configurar la función de Supabase en Netlify' }, 500);

  const authorization = event.headers?.authorization || event.headers?.Authorization || '';
  const token = authorization.replace(/^Bearer\s+/i, '').trim();
  if (!token) return json({ error: 'Sesión no válida' }, 401);

  const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: callerData, error: callerError } = await adminClient.auth.getUser(token);
  if (callerError || !callerData.user) return json({ error: 'Sesión no válida' }, 401);

  const { data: callerProfile } = await adminClient
    .from('profiles')
    .select('role, active')
    .eq('id', callerData.user.id)
    .maybeSingle();
  if (callerProfile?.role !== 'admin' || callerProfile.active !== true) return json({ error: 'No autorizado' }, 403);

  let body: RequestBody;
  try {
    body = JSON.parse(event.body || '{}') as RequestBody;
  } catch {
    return json({ error: 'Datos inválidos' }, 400);
  }

  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const nombre = String(body.nombre || '').trim();
  const rol = body.rol === 'admin' ? 'admin' : 'viewer';
  if (!username || !password || !nombre) return json({ error: 'Nombre, usuario y contraseña son requeridos' }, 400);
  if (password.length < 6) return json({ error: 'La contraseña debe tener al menos 6 caracteres' }, 400);

  const email = username.includes('@') ? username : `${username}@datosenvivo.local`;
  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username, full_name: nombre, role: rol },
  });
  if (error || !data.user) return json({ error: error?.message || 'No fue posible crear el usuario' }, 400);

  return json({
    id: data.user.id,
    username,
    nombre,
    rol,
    activo: true,
  }, 201);
};
