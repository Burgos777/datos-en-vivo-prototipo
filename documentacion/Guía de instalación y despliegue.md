# Guía de instalación y despliegue

## 1. Requisitos

- Node.js.
- pnpm.
- Git.
- Acceso al repositorio del proyecto.

## 2. Instalación local

```bash
git clone https://github.com/Burgos777/datos-en-vivo-prototipo.git
cd datos-en-vivo-prototipo
pnpm install
pnpm dev
```

Luego se abre en el navegador la dirección local indicada por Vite.

## 3. Construcción de producción

```bash
pnpm build
```

El resultado se genera en la carpeta `dist`.

## 4. Pruebas

```bash
pnpm test
```

## 5. Despliegue en Netlify

1. Conectar el repositorio de GitHub con Netlify.
2. Configurar el comando de construcción `pnpm build`.
3. Configurar la carpeta de publicación `dist`.
4. Registrar en Netlify las variables de entorno necesarias.
5. Ejecutar el despliegue y verificar el enlace público.

Las claves privadas no deben incluirse en este archivo ni en GitHub.
