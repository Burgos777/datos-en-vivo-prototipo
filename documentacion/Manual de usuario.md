# Manual de usuario

## 1. Descripción del sistema

Datos en Vivo es un dashboard web para consultar información operativa de sedes, servicios, agentes, tiempos de espera, tiempos de atención, volumen y abandonos.

## 2. Acceso al sistema

1. Abrir el enlace público del prototipo: <https://fanciful-jalebi-45448b.netlify.app/>.
2. Ingresar las credenciales entregadas por el administrador del sistema.
3. Presionar **Entrar al dashboard**.

Por seguridad, las contraseñas no se incluyen en este manual ni en el repositorio público.

## 3. Consulta del dashboard

Al ingresar se muestran tarjetas con indicadores generales de volumen, atendidos, abandonos, espera, atención y agentes.

### 3.1 Filtros

- Seleccionar una o varias unidades en el filtro **Unidad**.
- Usar el campo **Buscar sede** para localizar una unidad.
- Seleccionar servicios cuando el filtro esté disponible.
- Limpiar la selección para volver a consultar todos los registros.

### 3.2 Gráfico de evolución temporal

El gráfico permite revisar el comportamiento de los indicadores a lo largo del tiempo. Al ubicar el cursor sobre una posición se muestran los valores de volumen, abandonos, espera y atención.

También se puede cambiar el intervalo de consulta entre **Minuto**, **30 min** y **Por hora**.

### 3.3 Tablas y rankings

Las tablas permiten cambiar la vista entre **Unidades** y **Servicios**. Los resultados pueden organizarse por las columnas disponibles en orden ascendente o descendente.

Al seleccionar una tarjeta o una fila se puede consultar información detallada relacionada con la unidad o el servicio.

## 4. Panel de administración

El panel de administración permite consultar los usuarios registrados, su rol, estado, conexión y acciones disponibles.

Las operaciones de creación y eliminación de usuarios requieren permisos de administrador. Si una sesión no tiene autorización, el sistema muestra un mensaje y no ejecuta la operación.

## 5. Mensajes y solución de problemas

- **Usuario o contraseña incorrectos:** revisar las credenciales entregadas por el administrador.
- **Sesión no válida:** cerrar el navegador, abrir nuevamente el enlace e iniciar sesión.
- **Error de conexión:** comprobar la conexión a internet y actualizar la página.
- **No aparecen datos:** revisar los filtros seleccionados y utilizar la opción para limpiar la selección.
- **No se puede administrar usuarios:** confirmar que la cuenta tenga rol de administrador.

## 6. Ejecución local para desarrolladores

1. Instalar Node.js y pnpm.
2. Clonar o descargar el repositorio.
3. Abrir la carpeta del proyecto en una terminal.
4. Ejecutar:

   ```bash
   pnpm install
   pnpm dev
   ```

5. Abrir la dirección local mostrada por Vite.

Para ejecutar las pruebas unitarias:

```bash
pnpm test
```

El resultado esperado es la aprobación de las pruebas de las clases principales del dominio.

## 7. Seguridad

No se deben publicar contraseñas, tokens ni claves privadas en GitHub. Las variables de configuración deben mantenerse en el entorno correspondiente y las operaciones administrativas deben ejecutarse mediante las funciones seguras del proyecto.

**Nota.** Manual elaborado para la entrega final del proyecto Datos en Vivo.
