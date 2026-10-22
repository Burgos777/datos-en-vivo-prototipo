# Datos en Vivo

Prototipo de dashboard para consultar métricas operativas de sedes, servicios,
agentes, tiempos de espera y atención.

## Ejecutar localmente

Requisitos: Node.js y pnpm.

```bash
pnpm install
pnpm dev
```

El prototipo funciona en modo demostración. Credenciales de demostración:
`admin` / `admin123`.

## Generar la versión de producción

```bash
pnpm build
```

La carpeta de salida es `dist/`.
## Organización orientada a objetos

La lógica de agregación y cálculo del dashboard está encapsulada en clases TypeScript para cumplir el paradigma de programación orientada a objetos sin modificar la interfaz visual:

- `TimeFormatter`: convierte segundos a formato de reloj.
- `LiveDataAggregator`: agrupa los datos de Supabase por minuto, media hora u hora.
- `DashboardMetricsService`: calcula indicadores, promedios, rankings y datos de espera por unidad.

Estas clases se utilizan desde `services/supabaseApi.ts`, que conserva la conexión con Supabase y el despliegue en Netlify.

