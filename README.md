# Sistema de Control de Inventario

Sistema de gestión de inventario mediante códigos QR y de barras. El proyecto permite registrar productos, consultar existencias y llevar un control de los movimientos de inventario.

El proyecto está organizado como un monorepositorio que contiene tres aplicaciones independientes: una aplicación web, una API REST y una aplicación móvil.

## Estructura del proyecto

```text
Control de Inventario/
├── apps/
│   ├── web/          # Frontend web - React + Vite
│   ├── api/          # Backend - NestJS
│   └── mobile/       # Aplicación móvil - Ionic + Angular
├── .gitignore
└── README.md
```

### Aplicaciones

| Aplicación | Tecnologías | Descripción |
|---|---|---|
| Web | React, TypeScript y Vite | Administración de productos, consulta de existencias y movimientos de inventario. |
| API | NestJS y TypeScript | API REST, lógica de negocio y validación de operaciones. |
| Móvil | Ionic, Angular y Capacitor | Aplicación móvil para escanear códigos QR y de barras. |

Las aplicaciones web y móvil se comunicarán con la misma API. El backend será responsable de procesar las operaciones y gestionar la información del inventario.

## Requisitos previos

Antes de ejecutar el proyecto, instala las siguientes herramientas:

- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) y npm
- [Ionic CLI](https://ionicframework.com/docs/cli), para el desarrollo de la aplicación móvil

Utiliza una versión de Node.js compatible con las dependencias de cada aplicación.

## Instalación y ejecución

### 1. Obtener el proyecto

Si todavía no tienes el repositorio en tu computadora, clónalo:

```bash
git clone <URL_DEL_REPOSITORIO>
cd "Control de Inventario"
```

Reemplaza `<URL_DEL_REPOSITORIO>` con la dirección real del repositorio de GitHub.

Si ya tienes el proyecto descargado, abre una terminal en su carpeta principal y ejecuta:

```bash
git pull
```

Si tienes cambios locales sin guardar, confirma o guarda esos cambios antes de actualizar el repositorio cuando sea necesario.

### 2. Instalar las dependencias

Cada aplicación tiene su propio archivo `package.json`, por lo que las dependencias deben instalarse por separado.

**Frontend web**

```bash
cd apps/web
npm install
```

**Backend API**

```bash
cd ../api
npm install
```

**Aplicación móvil**

```bash
cd ../mobile
npm install
```

Estos comandos instalan las dependencias necesarias para cada aplicación.

### 3. Ejecutar el frontend web

Desde la carpeta principal del proyecto:

```bash
cd apps/web
npm run dev
```

Vite mostrará una dirección local, normalmente:

```text
http://localhost:5173
```

Abre esa dirección en tu navegador para visualizar la aplicación web.

### 4. Ejecutar el backend

Abre una terminal independiente y ejecuta:

```bash
cd apps/api
npm run start:dev
```

NestJS iniciará el servidor en modo desarrollo y detectará los cambios en el código.

La dirección predeterminada suele ser:

```text
http://localhost:3000
```

El puerto definitivo dependerá de la configuración del backend.

### 5. Ejecutar la aplicación móvil

Abre otra terminal y ejecuta:

```bash
cd apps/mobile
ionic serve
```

Este comando inicia la aplicación Ionic en el navegador, lo que permite desarrollar y probar su interfaz.

Para probar funcionalidades nativas, como el escaneo mediante la cámara, será necesario ejecutar la aplicación en un dispositivo compatible o emulador con la configuración correspondiente de Capacitor.

## Flujo de desarrollo

Durante el desarrollo, las tres aplicaciones se ejecutan en terminales independientes.

| Aplicación | Comando | Dirección habitual |
|---|---|---|
| Web | `npm run dev` | `http://localhost:5173` |
| API | `npm run start:dev` | `http://localhost:3000` |
| Móvil | `ionic serve` | Dirección mostrada por Ionic CLI |

Las aplicaciones web y móvil consumirán la API mediante peticiones HTTP.

**Importante:** al probar la aplicación móvil en un teléfono físico, no utilices `localhost` como dirección del servidor API. Debes utilizar una dirección IP accesible de tu computadora dentro de la red local o la URL del servidor desplegado.

## Flujo de trabajo con Git

Ejecuta los comandos de Git desde la carpeta principal del repositorio, salvo que se indique lo contrario.

Consultar el estado del repositorio:

```bash
git status
```

Obtener los últimos cambios:

```bash
git pull
```

Guardar y subir los cambios:

```bash
git add .
git commit -m "Descripción de los cambios"
git push
```

No deben subirse al repositorio las carpetas `node_modules`, los archivos generados durante la compilación, las credenciales ni los archivos de entorno que contengan información sensible.

## Alcance del sistema

El sistema está orientado a implementar las siguientes funcionalidades:

- Registro y administración de productos.
- Lectura de códigos QR y de barras.
- Consulta de existencias.
- Registro de entradas y salidas de inventario.
- Historial de movimientos.
- Sincronización de la información entre las aplicaciones web y móvil.

Las funcionalidades se incorporarán progresivamente durante el desarrollo del proyecto.