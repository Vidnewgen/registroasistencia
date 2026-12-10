# Sistema de Control de Asistencia

Aplicación web para que los Docentes registren a sus estudiantes, tomen asistencia diaria, consulten el historial y calculen el porcentaje de asistencia de cada estudiante. Los Estudiantes pueden consultar su propio historial.

Proyecto de Ingeniería de Software 3 (práctica de QSA).

## Requisitos implementados

| ID | Requisito | Pantalla |
|---|---|---|
| RF1 | Registrar estudiantes | Estudiantes |
| RF2 | Registrar asistencia (solo el día de la sesión) | Asistencia |
| RF3 | Consultar historial (por estudiante o por sesión) | Historial |
| RF4 | Calcular porcentaje de asistencia y nivel (Normal, Precaución, Crítico) | Historial, Resumen |
| RNF1 | Integridad de datos: validaciones en el dominio y triggers en la base de datos | — |
| RNF2 | Disponibilidad durante horas académicas: alojamiento en Vercel y Supabase | — |

Funciones complementarias: gestión de cursos, retiro de estudiantes, corrección y justificación de asistencia, resumen del curso con filtros, gráficos y exportación a CSV.

### Regla de cálculo (RF4)

```
porcentaje = presentes / (total de registros − justificados) × 100
```

- El porcentaje se redondea a 2 decimales.
- Si no hay sesiones computables, el resultado es «Sin datos» (0.00 %).
- Nivel **Normal**: porcentaje ≥ mínimo (75 % por defecto).
- Nivel **Precaución**: porcentaje ≥ mínimo − 10.
- Nivel **Crítico**: en los demás casos.

## Tecnologías

- **Frontend:** Vue 3, Vite y Vue Router.
- **Backend:** Supabase, que aporta la base de datos PostgreSQL (con triggers y políticas RLS) y la autenticación.
- **Alojamiento:** Vercel.

## Arquitectura

Arquitectura limpia en cuatro capas. Las dependencias apuntan siempre hacia el dominio.

```
src/
├── domain/           Entidades (Estudiante, Asistencia, Curso, Inscripcion), enums y reglas
├── application/      Casos de uso (RegistrarAsistencia, CalcularPorcentaje, …), contratos y DTOs
├── infrastructure/   Repositorios Supabase y container.js (inyección de dependencias)
└── presentation/     Vistas Vue, componentes, composables y router
```

## Instalación local

Requisitos: Node.js 22.18 o superior, y un proyecto de Supabase con el esquema creado.

1. Instala las dependencias:

   ```sh
   npm install
   ```

2. Crea el archivo `.env.local` en la raíz del proyecto. El archivo no se sube a git.

   ```
   VITE_SUPABASE_URL=https://<tu-proyecto>.supabase.co
   VITE_SUPABASE_KEY=<publishable key (sb_publishable_...)>
   ```

   Ambos valores están en Supabase, en **Project Settings → API**.

3. Ejecuta el proyecto:

   ```sh
   npm run dev
   ```

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila para producción en `dist/` |
| `npm run preview` | Sirve la compilación de producción |
| `npm run test:unit` | Pruebas unitarias (Vitest) |
| `npm run lint` | Revisión de código (oxlint y ESLint) |
| `npm run test:e2e` | Pruebas de caja negra en el navegador (Playwright) |

## Pruebas de caja negra (Playwright)

El archivo `e2e/caja-negra.spec.js` ejecuta en el navegador los 8 casos CN-01 a CN-08, que cubren RF1 a RF4.

1. Instala el navegador. Solo se hace una vez:

   ```sh
   npx playwright install chromium
   ```

2. Agrega a `.env.local` las credenciales de un **Docente de prueba**:

   ```
   E2E_CORREO=docente.prueba@correo.com
   E2E_CLAVE=********
   ```

3. Ejecuta las pruebas:

   ```sh
   npm run test:e2e
   ```

   Este comando levanta la app local por su cuenta. Para probar la versión publicada en Vercel, define antes la URL:

   ```powershell
   $env:E2E_BASE_URL="https://tu-app.vercel.app"; npm run test:e2e
   ```

Cada ejecución crea un curso de prueba con un paralelo único y tres estudiantes. Al final, cierra ese curso; el cierre es definitivo. El informe queda en `playwright-report/`.

## Despliegue en Vercel

1. Importa el repositorio en Vercel. El framework se detecta como **Vite**.
2. En **Settings → Environment Variables**, agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`.
3. Despliega.

El archivo `vercel.json` redirige todas las rutas a `index.html`. Sin él, recargar una página como `/cursos` daría un error 404.

En Supabase, entra a **Authentication → URL Configuration** y configura:

- **Site URL:** la URL de Vercel.
- **Redirect URLs:** la misma URL seguida de `/**`.

## Roles

- **Docente:** gestiona sus cursos y estudiantes, registra la asistencia y consulta historiales y resúmenes.
- **Estudiante:** se registra con su carnet y solo consulta su propio historial, en modo de lectura.
