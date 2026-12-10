# Plan de pruebas

## 1. Objetivo

Verificar que el sistema responda correctamente a las operaciones principales y que las clases de procesamiento calculen los resultados esperados.

## 2. Pruebas unitarias

Las pruebas se encuentran en `tests/dashboardDomain.test.ts` y se ejecutan con:

```bash
pnpm test
```

Se validan:

- Conversión de segundos a formato `HH:MM:SS`.
- Agrupación de registros y promedios ponderados.
- Cálculo de indicadores globales y rankings.

Resultado verificado: **3 pruebas aprobadas**.

## 3. Pruebas funcionales

- Inicio de sesión con credenciales válidas.
- Validación de credenciales incorrectas.
- Consulta de datos desde Supabase.
- Selección múltiple y búsqueda de unidades.
- Actualización de tarjetas, gráficos y tablas.
- Cambio entre vistas de unidades y servicios.
- Consulta del panel de administración.
- Validación de creación y eliminación de usuarios.

## 4. Criterio de aceptación

Una prueba se considera aprobada cuando el resultado observado coincide con el criterio de aceptación documentado y la funcionalidad no presenta errores que impidan continuar el flujo.
