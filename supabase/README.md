# Configuración de Supabase

1. Crear o abrir el proyecto en Supabase.
2. Ejecutar `schema.sql` desde el SQL Editor.
3. Crear el usuario administrador en Authentication > Users.
4. En el usuario creado, revisar o ajustar su fila en `public.profiles` para dejar `role = 'admin'`.
5. Copiar `.env.example` como `.env.local` y completar `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
6. Mantener `VITE_DEMO_MODE=true` durante la migración inicial. Cuando se conecte el servicio real, cambiarlo a `false`.

No se debe usar la `service_role` key en el frontend ni subir claves al repositorio.
