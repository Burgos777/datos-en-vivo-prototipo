# Documentación de la base de datos

## 1. Tecnología

La base de datos utiliza Supabase sobre PostgreSQL. El esquema se encuentra en `supabase/schema.sql`.

## 2. Tablas principales

### `profiles`

Almacena el perfil de cada usuario, su nombre, rol, estado y fecha de creación. Los roles principales son `admin` y `viewer`.

### `units`

Contiene el catálogo de unidades operativas disponibles para los filtros del dashboard.

### `live_data`

Almacena los registros operativos por unidad y servicio, incluyendo espera, atención, atendidos, abandonos y turnos.

## 3. Seguridad y permisos

Las tablas utilizan Row Level Security. Los usuarios autenticados pueden consultar la información permitida y las operaciones administrativas requieren validación del rol de administrador.

## 4. Integración

El frontend consulta los datos mediante `services/supabaseApi.ts`. Las funciones de Netlify gestionan las operaciones administrativas que requieren permisos elevados.

No se publican claves, contraseñas ni tokens en este documento.
