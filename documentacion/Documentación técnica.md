# Documentación técnica

## 1. Arquitectura general

Datos en Vivo está construido con React y TypeScript. La interfaz presenta el dashboard y los paneles administrativos; los servicios gestionan la autenticación, las consultas y la transformación de datos.

El flujo principal es:

1. El usuario inicia sesión.
2. El frontend consulta los servicios de integración.
3. Supabase entrega perfiles, unidades y registros operativos.
4. Las clases del dominio calculan indicadores, promedios y rankings.
5. React presenta tarjetas, gráficos y tablas.

## 2. Programación orientada a objetos

Las clases principales están en `services/dashboardDomain.ts`:

- `TimeFormatter`: convierte segundos a formato de tiempo.
- `LiveDataAggregator`: agrupa registros y calcula promedios ponderados.
- `DashboardMetricsService`: construye indicadores globales y rankings.

La composición y el encapsulamiento permiten reutilizar responsabilidades sin duplicar la lógica del dashboard.

## 3. Estructura principal

- `components/`: componentes visuales de React.
- `services/`: integración con Supabase y lógica de dominio.
- `netlify/functions/`: operaciones administrativas protegidas.
- `supabase/schema.sql`: tablas, políticas y disparadores de la base de datos.
- `tests/`: pruebas unitarias de las clases del dominio.
- `public/`: recursos públicos del frontend.

## 4. Integraciones

El frontend utiliza la clave pública y la URL configuradas mediante variables de entorno. Las operaciones administrativas se ejecutan mediante funciones de Netlify y validan la sesión y el rol antes de modificar usuarios.

## 5. Seguridad

No se deben subir contraseñas, tokens ni claves privadas al repositorio. Las variables sensibles deben configurarse en el entorno de despliegue y no en el código del navegador.
