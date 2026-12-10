import { createClient } from '@supabase/supabase-js';

const json = (body: unknown, statusCode = 200) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const handler = async (event: { httpMethod?: string; headers?: Record<string, string | undefined>; path?: string }) => {
  if (event.httpMethod !== 'DELETE') return json({ error: 'Método no permitido' }, 405);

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

  const userId = event.path?.split('/').pop();
  if (!userId || userId === callerData.user.id) return json({ error: 'No puedes eliminar tu propio usuario' }, 400);

  const { error } = await adminClient.auth.admin.deleteUser(userId);
  if (error) return json({ error: error.message }, 400);

  return json({ success: true });
};
