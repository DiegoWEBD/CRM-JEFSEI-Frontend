<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Current Summary

**Rotación de contraseñas (vigencia + cambio forzado + bloqueo): DONE**

- **Migración** (`migraciones/migracion_rotacion_password.sql` + acumulado en `bd.sql`): tabla `ConfiguracionSeguridad` (fila única `id=1`: `vigencia_password_valor` + `vigencia_password_unidad` `DIAS`/`MESES`, NULL+NULL = desactivada), columnas `Usuario.fecha_cambio_password` (backfill `fecha_registro`) y `Usuario.cambio_password_obligatorio`, permiso `ADMINISTRAR_POLITICA_PASSWORD` (GERENTE_GENERAL y DESARROLLADOR).
- **Backend**: `requiere_cambio_password` se calcula **en SQL** en `repositorio_usuarios_postgres` (flag marcada O contraseña vencida según la política vigente, `make_interval(days => …) <= now()`; meses = 30 días) — mismo reloj DB que escribe los timestamps. El gate vive al final de `get_current_user`: con cambio pendiente solo se permiten `/auth/me`, `/auth/logout`, `/auth/logout-all` y `PUT /usuarios/{rut}/password`; todo lo demás → `403 {'detail', 'codigo': 'CAMBIO_PASSWORD_REQUERIDO'}` (handler de `CambioPasswordRequeridoException` en `main.py`). Endpoints: `GET/PUT /configuracion-seguridad` y `POST /usuarios/{rut}/forzar-cambio-password` (ambos con `ADMINISTRAR_POLITICA_PASSWORD`). `actualizar_password_hash` se renombró a `registrar_cambio_password` (hash + `fecha_cambio_password=now()` + limpia la flag). `RegistrarUsuario`/`ActualizarUsuario` con password seteado por admin → `cambio_password_obligatorio=true` (patrón contraseña temporal). `/auth/me` y `UsuarioJson` exponen `requiere_cambio_password` (+ `fecha_cambio_password`, `cambio_password_obligatorio`).
- **Frontend**: `TokenPayload.requiere_cambio_password` (merge desde `/auth/me` en `obtenerSesionCompleta`). **Cambio obligatorio = pantalla dedicada `/cambiar-password`** (patrón estándar, sin modal sobre error): el layout raíz redirige a ella antes de renderizar cuando hay cambio pendiente (lee la ruta del header `x-pathname`, inyectado por `proxy.ts`; predicado `debeRedirigirCambioPassword`/`urlCambioPasswordConDestino` en `lib/rutas.ts` con el mismo criterio anti open-redirect que el login), `app-layout.tsx` la muestra **bare** (sin sidebar/header, como `/login`) y no carga datos de la app — con lo que no existe la pantalla de Error del SSR. La guardia `guardia-cambio-password.tsx` cubre los cambios en caliente (flag o evento `password-change-required` del interceptor axios ante el 403) redirigiendo con `window.location.replace`; tras el cambio exitoso se navega al `?next=` o al home (navegación completa). El formulario vive en `components/cambiar-password/form-cambiar-password.tsx` (compartido con `DialogCambiarPassword` de `/perfil`, que quedó como wrapper fino; el modo `forzado` se eliminó). `notificarError` omite el toast para `CAMBIO_PASSWORD_REQUERIDO`. UI en `/personal`: tarjeta `PoliticaPasswordCard` **en fila compacta** (badge "Vigencia actual: N meses/Sin vigencia" en el título, input + select con `h-9 w-full` idénticos en wrappers `w-32` para alinearlos, botón Guardar `h-9`; **ojo**: el input numérico debe guardarse con `formik.setFieldValue('valor', String(...))` porque Formik lo convierte a number y rompe `.trim()`) y acciones por fila "Forzar cambio"/"Quitar obligación" + badge "Cambio de contraseña pendiente" (visible con `ADMINISTRAR_POLITICA_PASSWORD`). BFF: `/api/configuracion-seguridad`, `/api/usuarios/[rut]/forzar-cambio-password`.
- **Tests**: backend 1601 en verde (dominio `ConfiguracionSeguridad`, use cases guardar/forzar, integración de endpoints + `test_cambio_password_requerido_gate.py` que ejercita el `get_current_user` real). Frontend 557 en verde (guardia/redirección, formulario compartido, pantalla dedicada, tarjeta, BFF, `rutas.ts`, `esErrorCambioPasswordRequerido`); `typecheck`/`lint`/`build` OK.

**Permisos fuera del JWT (`GET /auth/me` + sesión fusionada): DONE**

- **Problema raíz de los 502**: el access token embebía `codigo_permisos` (O(100+) códigos) y las respuestas que rotaban tokens (`Set-Cookie` con el JWT) superaban el `proxy_buffer_size` por defecto de nginx (4 KB) al expirar el access token → nginx descartaba la respuesta (el navegador nunca recibía las cookies nuevas) y cada reintento volvía a fallar. Solo `/login` escapaba: respondía un redirect 307 sin headers de página. Mitigado en nginx con `proxy_buffer_size 16k` y eliminado de raíz sacando los permisos del token.
- **Backend**: `GET /auth/me` (`auth_router.py`) → `{rut, nombre, roles[], permisos[]}` frescos desde BD vía `get_current_user` (valida JWT + sesión viva). `_claims_de_usuario` ya no embebe `codigo_permisos`: quedan `rut`, `nombre`, `codigo_roles`, `nombre_roles` (este último lo usa `header.tsx` en SSR, por eso se queda). Contrato del token testeado en `tests/unit/infraestructura/auth/test_jwt_claims.py`.
- **Frontend**: `TokenJwt` (claims reales del JWT; `codigo_permisos?` por tokens antiguos) vs `TokenPayload` (sesión completa). **`obtenerSesionCompleta()` en `lib/auth.ts`** es la fuente única del merge: identidad/exp del JWT + roles/permisos de `obtenerUsuarioActual` (`GET /auth/me`, use case server con cookies → axiosClient). La usan `get-session/route.ts` y `app/layout.tsx` (para `initialPayload`, evita el pop-in de los `PermissionGuard` tras la hidratación). Degradación: `/auth/me` 401 → sesión revocada detectada al instante (redirect a `/login`); `/auth/me` caído → fallback a claims del token (tokens antiguos traen permisos) o `[]` — los guards ocultan y el backend sigue autorizando.
- **`session-refreshed`**: `auth-context` ya no usa el `detail` del evento (hoy solo trae identidad); reconsulta `/get-session`. Máx. 1 fetch extra por rotación de access token. Los dispatchers (`client-axios`, `use-actualizar-perfil`) quedan igual.
- **Tests**: `get-session/__tests__/route.test.ts` reescrito (merge vs claims del token, fallback, token slim sin permisos, sesión revocada), `auth-context.test.tsx` (la reconsulta ignora el `detail`). Suite frontend 524 en verde + `typecheck`/`lint`/`build` OK; backend 1568 en verde.
- **Deploy**: subir frontend primero o ambos juntos (el frontend viejo con backend slim perdería permisos hasta actualizarse; el frontend nuevo con backend viejo degrada al fallback sin romper).

**Perfil (`/perfil`) — nombre editable inline + contraseña en diálogo: DONE**

- **Nombre en "Mis datos"**: ahora es solo lectura con botón **"Editar"** (ícono `Pencil`) junto al valor. Al editar se muestra el `Input` (validación Yup 2–120) con "Cancelar" y "Guardar cambios". El botón **queda visible pero deshabilitado mientras el nombre sea igual al original** (`nombre.trim() !== usuario.nombre`); se habilita solo al cambiarlo. "Cancelar" hace `resetForm()` y sale de edición; guardar con éxito sale de edición (el hook `useActualizarPerfil` ya invalida `['usuario', rut]` y emite `session-refreshed`). `DatoSoloLectura` acepta prop opcional `accion`.
- **Contraseña**: eliminada la tarjeta con el formulario. Ahora un botón "Cambiar contraseña" al pie de "Mis datos" abre **`src/components/dialog-cambiar-password/dialog-cambiar-password.tsx`** (patrón `open`/`onOpenChange` de `dialog-crear-recordatorio`; `handleOpenChange` resetea formik al cerrar — sin setState en efectos). Diálogo con los 3 inputs (toggle ojo), `esquemaPassword(true)`, footer Cancelar / "Cambiar contraseña".
- **Tests**: `src/app/perfil/__tests__/perfil-client.test.tsx` reescrito (14 casos: edición del nombre con estados del botón Guardar, cancelar sin guardar, y el diálogo con validaciones, cierre tras guardar y reset al reabrir). Suite completa 521 en verde; `typecheck`, `lint` y `build` OK.

**Redirects por sesión (login ↔ app): DONE**

- **Requisito**: `/login` con sesión activa redirige al home (o a `?next=`); sin sesión, cualquier ruta redirige a `/login`.
- **`src/proxy.ts`** (fuente única): token vigente → `/login` redirige al destino (`?next=` validado o `/`) y rutas protegidas pasan; sin sesión → redirect a `/login?next=<ruta+query>` limpiando cookies huérfanas; refresh exitoso en `/login` redirige adjuntando los `Set-Cookie` nuevos. El BFF (`/api/**`) queda fuera del matcher: sigue respondiendo 401/403 JSON. **Ojo**: el matcher de Next prohíbe grupos capturantes (`(png|svg)` rompe el arranque con "Capturing groups are not allowed"); usar solo alternados `.*\.png$|.*\.svg$` (se agregó `svg` al exclude).
- **`src/lib/rutas.ts`**: `destinoSeguro` (anti open-redirect: solo rutas internas, sin `//`, `/\`, ni rutas públicas), `urlLoginConDestino`, `esRutaPublica` (`['/login']`).
- **`login/page.tsx`**: server component async; con sesión → `redirect(destinoSeguro(next) ?? '/')` (defensa en profundidad sobre el proxy).
- **`use-auth.ts`**: `login` navega a `destinoSeguro(next de window.location.search) ?? '/'` en vez de siempre `/`.
- **`redirigir-sesion-expirada.tsx`** (montado en `providers.tsx`): escucha `session-expired` y redirige a `/login?next=` (sin redirect si ya estamos en `/login`).
- **Tests nuevos**: `src/lib/__tests__/rutas.test.ts`, `src/hooks/auth/__tests__/use-auth.test.tsx`, `src/components/providers/__tests__/redirigir-sesion-expirada.test.tsx` y `src/__tests__/proxy.test.ts` reescrito al contrato nuevo (476 en verde).
- **Nota**: `next/experimental/testing/server` (`unstable_doesMiddlewareMatch`) **no se puede importar en un test que también importa `next/server`**: rompe el runtime con "Invariant: AsyncLocalStorage accessed in runtime where it is not available" (probado con scratch tests). El matcher se prueba evaluando el patrón como regex; la validación real la hace `next dev`/`next build` al arrancar.

**Sidebar migrado a shadcn/ui (`SidebarProvider` + `Sidebar`): DONE**

- **Primitivas**: `src/components/sidebar/` ahora contiene el sidebar de shadcn (Tailwind v4): `sidebar.tsx` (`SidebarProvider`, `useSidebar`, `Sidebar`, `SidebarInset` + constantes), `sidebar-trigger.tsx`, `sidebar-rail.tsx`, `sidebar-header/-content/-footer/-separator/-input.tsx`, `sidebar-group.tsx`, `sidebar-menu.tsx` (con `sidebarMenuButtonVariants`) y barrel `index.ts`. Compone los primitivos existentes (`sheet`, `tooltip`, `separator`, `button`, `input`, `skeleton`, `use-mobile`); sin dependencias nuevas.
- **Sidebar de la app**: `src/components/app-sidebar/` — `app-sidebar.tsx` (SSR, lee roles de la sesión), `app-sidebar-client/app-sidebar-client.tsx` (branding "IB"/"CRM JEFSEI" + `Nav` + footer "Contraer/Expandir" + `SidebarRail`, `collapsible='icon'` = mini-rail con tooltips). `nav/nav.tsx` conserva la matriz de secciones/roles tal cual y renderiza con `SidebarGroup`/`SidebarMenu`; `nav/nav-element.tsx` usa `SidebarMenuButton isActive` (tooltip automático en modo icon) y `setOpenMobile(false)` al navegar.
- **Estado**: eliminado `src/global_states/sidebar-store.ts` (zustand + rehidratación). Ahora vive en `SidebarProvider`: cookie `sidebar_state` (persistencia; `defaultOpen` leído en `app-layout.tsx` con `cookies()`), atajo **Ctrl+B**, drawer móvil con `Sheet`. `toggle-sidebar-button.tsx` usa `useSidebar().toggleSidebar` (conserva el ícono `Menu` del header).
- **Layout**: `app-layout.tsx` envuelve todo en `SidebarProvider` + `SidebarInset` (este es ahora el único `<main>`; `main-content-layout.tsx` quedó como `div` contenedor con scroll). Tokens `--sidebar-width: 16rem` / `--sidebar-width-icon: 3rem` en `globals.css`.
- **Tests**: `src/components/app-sidebar/nav/__tests__/nav.test.tsx` (matriz de visibilidad por rol) envuelve el render en `SidebarProvider`. `typecheck`, `lint`, `test` (367) y `build` en verde.
- **Nota**: el `SidebarMenuSkeleton` oficial de shadcn llama `Math.random()` en render (viola `react-hooks/purity` de React 19); aquí el ancho pseudoaleatorio se deriva de `useId()`.

**Fix sidebar mobile (`useIsMobile` sin valor inicial): DONE**

- **Bug**: en la primera carga a viewport mobile el botón del header no abría el drawer. `useIsMobile` solo escuchaba el evento `change` de la media query y nunca calculaba el valor al montar: quedaba en `false`, se renderizaba el sidebar desktop (oculto en mobile) y `toggleSidebar` alternaba un estado invisible. Solo "arreglaba" al redimensionar cruzando 1024px (cuando por fin entraba el evento `change`).
- **Fix**: `src/components/use-mobile/use-mobile.tsx` reescrito con `React.useSyncExternalStore` (`subscribe` = evento `change` de `matchMedia`, `getSnapshot` = `window.innerWidth < 1024`, `getServerSnapshot` = `false`). Valor correcto desde el primer render, seguro ante hidratación y elimina el lint `react-hooks/set-state-in-effect` que AGENTS.md documentaba en `use-mobile.tsx:14`.
- **Breakpoints alineados**: las primitivas `src/components/sidebar/*` pasaron de `md:` (768px, estándar shadcn) a `lg:` (1024px, el breakpoint del hook y el comportamiento histórico del drawer): `sidebar.tsx` (`md:block`/`md:flex`/`peer-data-[variant=inset]`), `sidebar-menu.tsx` y `sidebar-group.tsx` (`md:after:hidden`, `md:opacity-0`). Sin parpadeo del sidebar desktop en 768–1023px antes de la hidratación.
- **Tests**: `src/components/use-mobile/__tests__/use-mobile.test.tsx` con mock de `matchMedia` que emite `change` (el shim de `vitest.setup.ts` no emite eventos): primer render mobile/desktop y cruce de breakpoint al redimensionar.

**Notificaciones / campana header + refresh por WebSocket: DONE**

- **Tipos**: `src/types/notificaciones/notificacion.ts` (Notificacion, paginado, contador, responses, `TicketWebSocketResponse`, `EventoCanalNotificaciones`).
- **BFF**: `/api/notificaciones` (GET), `/api/notificaciones/contador`, `/api/notificaciones/[id]/leer` (PATCH), `/api/notificaciones/leer-todas` (POST), `/api/auth/ws-ticket` (POST).
- **Use cases server**: `src/aplicacion/notificaciones/use-cases/*` con cookies → axiosClient al backend. El del ticket: `obtener-ticket-websocket`.
- **Hooks**: `use-notificaciones`, `use-contador-no-leidas` (**sin `refetchInterval`**), `use-marcar-notificacion-leida`, `use-marcar-notificaciones-leidas`, **`use-canal-notificaciones`**.
- **Campana**: `src/components/header/campana-notificaciones/campana-notificaciones.tsx` — popover con badge de contador, lista no leídas, click marca leída y navega a `/prospectos/${id_prospecto}`, "Marcar todas". Usa el item compartido `src/components/notificaciones/item-notificacion/item-notificacion.tsx`.
- **Header**: montada en `header-client.tsx` junto al usuario.
- **Sin polling**: el backend avisa por **WebSocket** (`ws://…/ws/notificaciones?ticket=…`) con `{"evento":"notificaciones_actualizadas"}` y el cliente hace `invalidateQueries(['notificaciones'])`.
  - Canal: `src/hooks/notificaciones/use-canal-notificaciones.ts` + `src/components/providers/canal-notificaciones.tsx`, montado en `providers.tsx` dentro de `AuthProvider` (solo con `VER_ALERTAS`).
  - Reconecta con backoff 1s→30s pidiendo ticket nuevo; **no** reintenta ante cierre `1008` ni ante `401/403` del ticket; al reconectar invalida para recuperar lo perdido.
  - Ticket: el navegador no puede leer la cookie httpOnly `token`, así que el BFF la cambia por un JWT de 60 s con `proposito='ws'`.
  - El socket habla **directo con FastAPI** (un route handler de Next no puede terminar un WS); el origen se valida a mano (`CRM_ORIGENES_PERMITIDOS`), cierre `1008`.
  - Detalles y deuda: `alertas.md` §5.3, §6.5 y §9.

**Rediseño del home (`/`) + KPIs a `/prospectos`: DONE**

- **Home** (`panel-home-client.tsx`): ya no tiene `PanelKpiContainer` ni `CardProspectosClient`. Ahora es "pendientes": bienvenida → `MetricasEjecutivoComercial` → **sección Alertas** → `CardCalendario` → `CardComunicadoGerencia`.
- **Alertas del home**: `src/components/paneles/home/alertas-ejecutivo/` (`alertas-ejecutivo.tsx` + skeleton), bajo `PermissionGuard ['VER_ALERTAS']`. Dos grupos (`lg:grid-cols-2`): **Críticas** (`CRITICO`) y **Avisos** (`AVISO`), solo no leídas, top 5 + `Paginacion` propia por grupo, total por grupo, "N sin leer" y "Marcar todas leídas". Al marcar se reinicia la página del grupo.
- **`/prospectos`**: `src/components/prospectos/panel-prospectos/` (`panel-prospectos.tsx` SSR → `panel-prospectos-client.tsx` → KPIs + tabla). Los 9 KPI migraron a `src/components/prospectos/kpis-prospectos/kpis-prospectos.tsx` y **conservan el click-filtro** sobre `CardProspectosClient` (`filtroExterno`/`onFiltroChange`). `page.tsx` quedó en `Suspense + PanelProspectosSkeleton`.
- **Borrado**: `src/components/prospectos/card-prospectos/card-prospectos.tsx` (el wrapper server ya no se usa).
- Backend: router `/notificaciones` registrado, APScheduler (`CRM_INICIAR_SCHEDULER`, intervalo `CRM_SCHEDULER_INTERVALO_MINUTOS`) genera alertas SLA. **Quien cambia el estado publica en el hub desde el use case** (generar alertas, marcar leída, marcar todas); el router y el scheduler no tienen side effects de tiempo real.

**E3 Frontend — Cotizaciones/Estudios Emitidos panel: DONE**

All components are built:
- **BFF aggregator** (`/api/panel-estudios`): returns wrapper `{ data: [...] }` — this was a runtime fix; the original endpoint returned items directly, causing a deserialization crash. Fixed by returning wrapper.
- **SSR page** (`page.tsx`): uses `Suspense` boundary + `initialData` prefetch via `HydrationBoundary` for instant table render.
- **KPIs** (`kpis-cotizaciones-estudios-emitidos.tsx`): 4 cards — Pendientes, Opciones recibidas, Aseguradoras contactadas, Estudios emitidos. Skeleton transitions while loading. Labels corrected from genérico to match prototype.
- **Table** (`tabla-cotizaciones-estudios-emitidos.tsx`): sortable by any column, click-to-expand row, reordered columns with vencimiento as standalone column using vencimiento-cell.
- **Vencimiento cell** (`vencimiento-cell.tsx`): emits colored badges — green "Vigente", amber "Por vencer", red "Vencida hace X días". Relative text based on calendar-day diff.
- **Dialog Ver Cotizaciones** (`dialog-ver-cotizaciones.tsx`): prototype-matching layout — header with border, summary row (Cliente, Línea, Ejecutivo, Opciones), table (Compañía, Monto asegurado, Vencimiento, Estado venc.), footer with Cerrar. Uses ScrollArea, skeleton loaders.
- **Dialog Generar Estudio** (`dialog-generar-estudio.tsx`): radio group of cotizaciones to select recommended option, plus observaciones textarea and file upload. No set-state-in-effect (fixed via `handleOpenChange`).
- **Dialog Ver Estudio** (`dialog-ver-estudio.tsx`): shows estudio details with download link if PDF available.
- **Skeletons**: used everywhere — KPIs, table body, dialog content, vencimiento badges.
- **SSR + initialData**: page fetches on server, passes `initialData` to QueryClient, table uses that data. Suspense fallback renders skeletons.

**Lineamientos seguidos**: skeletons en estados de carga, Suspense con SSR, initialData para hidratación instantánea, ScrollArea en tablas largas, layout consistente en dialogs (header+border / scroll-body / footer).

**Recordatorios — usuario destino en `POST /recordatorios`: DONE**

- **Hook** (`src/hooks/recordatorios/use-registrar-recordatorio.ts`): `RegistrarRecordatorioRequest` incluye `rut_usuario_destino?: string | null`.
- **Dialog** (`src/components/dialog-crear-recordatorio/dialog-crear-recordatorio.tsx`): con el permiso `CREAR_RECORDATORIO_GLOBAL` (solo al crear, no en edición) se muestra el Select "Asignar a (opcional)" con los usuarios (`useUsuarios`, 100/página). Opción por defecto "Para mí" (→ `rut_usuario_destino: null`); el BFF `POST /api/recordatorios` reenvía el body tal cual, sin cambios.
- **Tests** (`src/components/dialog-crear-recordatorio/__tests__/dialog-crear-recordatorio-destino.test.tsx`): visibilidad por permiso/edición y envío del destino. Nota: Radix renderiza un `BubbleSelect` nativo que duplica el texto de las opciones dentro de `<form>`; usar `findByRole('option', { name })` para hacer click en el item.
- **Backend** (ya implementado): permisos `CREAR_RECORDATORIO_PROPIO`/`CREAR_RECORDATORIO_GLOBAL` (`migraciones/migracion_permisos_crear_recordatorio.sql`), el caso de uso valida el destino y la auditoría describe "…para el usuario X en el prospecto Y".

**403 → vista genérica "Sin permisos": DONE**

- **Problema**: un 403 del backend (p. ej. ejecutivo que ya no está asignado a un prospecto) mostraba el error genérico de `ErrorFallback`. En render de servidor el error llega serializado a `error.tsx` (en producción solo sobrevive `digest`), así que `axios.isAxiosError(error)` no lo detecta.
- **Mecanismo**: `src/lib/errores.ts` expone `DIGEST_SIN_PERMISOS`, `marcarErrorSinPermisos(error)` (estampa `digest = 'SIN_PERMISOS'` **sin reemplazar el AxiosError**, porque el BFF reenvía status/mensaje con `normalizarErrorServidor`) y `esErrorSinPermisos(error)`. Next respeta un `digest` preexistente en el error (verificado en `create-error-handler.js`), así que el marcador cruza la serialización Server → Client.
- **Interceptores**: `axios-client.ts` (servidor) y `client-axios.ts` (navegador) estampan el digest en cualquier respuesta 403. El flujo 401 (refresh → retry → logout) queda intacto; el 403 es denegación definitiva: **sin refresh ni redirect**.
- **Vista**: `error-fallback.tsx` muestra "Sin permisos" (ShieldAlert + "No tienes permiso para acceder a este recurso…" + "Volver al inicio") para `esErrorSinPermisos(error)`, `UnauthorizedError` o axios 401. La rama genérica "Error / Reintentar" queda para el resto.
- **Tests**: `src/lib/__tests__/errores.test.ts`, `src/infraestructura/axios/__tests__/axios-client.test.ts`, caso nuevo en `client-axios.test.ts` y `src/components/error-fallback/__tests__/error-fallback.test.tsx` (incluye el error serializado de SSR).

**Fix eliminar solicitud de cotización (UI se vaciaba al borrar la última): DONE**

- **Bug**: al eliminar la última solicitud de cotización de una oportunidad, la UI mostraba vacío (desaparecían las restantes) hasta recargar; al eliminar la primera funcionaba. La eliminación en BD era correcta.
- **Causa**: `oportunidad-item.tsx` navegaba las solicitudes con `selectedIndex` posicional y nunca se acotaba tras el refetch; al borrar la última, `solicitudes[selectedIndex]` quedaba fuera del arreglo y se renderizaba `null` (y con 2→1 la tira de pestañas se oculta por `length > 1`, así que "desaparecía todo").
- **Fix**: índice derivado `indexSeleccionado = Math.min(selectedIndex, solicitudes.length - 1)` (sin efectos, evita `react-hooks/set-state-in-effect`), usado para el highlight de la tira de pestañas y para el `SolicitudCotizacionItem` renderizado.
- **Tests**: `.../oportunidad-item/__tests__/seleccion-solicitud-tras-eliminar.test.tsx` — simula el refetch con menos elementos (misma sesión, mismo árbol) y cubre: eliminar la última de varias, eliminar la última de dos, eliminar la primera y quedar sin solicitudes.

**Pre-existing lint issues (not from our work)**:
- `campos-condominio-registrar.tsx:35`: `@typescript-eslint/no-explicit-any`
- `use-mobile.tsx:14`: `react-hooks/set-state-in-effect` (React 19 lint rule) — **resuelto** al reescribir el hook con `useSyncExternalStore` (ver "Fix sidebar mobile")
