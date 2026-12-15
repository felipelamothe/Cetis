# Backlog

Etapas 1 a 7 del documento técnico, con el detalle puesto en el MVP (etapa 4).

**Cómo leerlo**

- **Estado:** ✅ hecho · 🟡 empezado · ⬜ pendiente.
- **Tamaño:** S (hasta un día), M (dos o tres días), L (una semana). Es una estimación relativa para ordenar, no un compromiso.
- **Orden:** cada bloque deja algo usable antes de pasar al siguiente.
- Los códigos W, P y A son pantallas de [mockup.md](mockup.md). R1 a R13 son las reglas de [architecture.md](architecture.md#4-reglas-de-negocio-r1r13).

| Etapa | Objetivo | Estado |
|---|---|---|
| [1 · Relevamiento](#etapa-1--relevamiento) | Datos y políticas reales del centro | ⬜ |
| [2 · Diseño](#etapa-2--diseño) | Prototipo validado con profesionales | 🟡 |
| [3 · Base técnica](#etapa-3--base-técnica) | Repositorio listo, autenticación | 🟡 |
| [4 · MVP](#etapa-4--mvp) | Las tres aplicaciones funcionando | ⬜ |
| [5 · Pruebas](#etapa-5--pruebas-y-puesta-en-producción) | Suite completa, celulares reales, producción | ⬜ |
| [6 · Piloto](#etapa-6--piloto) | Grupo reducido usándolo de verdad | ⬜ |
| [7 · Lanzamiento](#etapa-7--lanzamiento) | Todo el centro | ⬜ |

---

## Decisiones pendientes

Cada una tiene un valor por defecto, así que **ninguna frena el desarrollo**. Conviene cerrarlas antes del bloque indicado.

| # | Pregunta | Por defecto | Quién | Antes de |
|---|---|---|---|---|
| D-01 | El boceto pone "Confirmar reserva" en el paso 2 de 3. ¿Cuál es el paso 3? | Paso 2 dice "Continuar"; el 3 elige paciente, muestra el resumen y confirma | Diseño | E4.6 |
| D-02 | ¿La reserva web se confirma sola o la aprueba la profesional (`PENDING`)? | Se confirma sola | Centro | E4.3 |
| D-03 | ¿Se atiende en feriados? ¿Los turnos fijos se saltean? | Sin reserva online; los fijos se saltean y se avisa | Centro | E4.5 |
| D-04 | ¿Todas las sesiones empiezan en punto? ¿El intervalo varía por profesional? | 60 minutos para todas | Centro | E4.2 |
| D-05 | ¿Máximo de turnos futuros por paciente en la web (R7)? | 4 | Centro | E4.6 |
| D-06 | ¿Un paciente nuevo reserva directo o pasa por admisión? | Reserva directo | Centro | E4.6 |
| D-07 | ¿Ampliar la ventana del recordatorio para recuperar los atrasados? | Ventana del documento: 23 h 45 a 24 h. **Recomendado: 20 h a 24 h** | Desarrollo | E4.7 |
| D-08 | "Cancelación sin cargo": ¿se cobra la cancelación tardía? | No se menciona el cobro | Centro | E4.6 |
| D-09 | ¿Estadísticas entra en el MVP? Está en el boceto, pero los reportes están fuera de alcance | No. El ítem del menú se oculta al lanzar | Centro | E4.8 |
| D-10 | ¿Qué datos del paciente se necesitan de verdad? ¿DNI, obra social? | Solo nombre, contacto, nacimiento y responsable | Centro + legal | E4.4 |
| D-11 | Al "dejar de repetir", ¿el turno de hoy se mantiene? | Sí. La serie termina desde la semana siguiente | Centro | E4.5 |
| D-12 | Qué dato es "reasignados" en el dashboard | Cancelados que se reprogramaron | Centro | E4.8 |

---

## Etapa 1 · Relevamiento

| ID | Tarea | Resultado esperado |
|---|---|---|
| E1-01 ⬜ | Reunión con el centro | Respuestas a las preguntas de abajo |
| E1-02 ⬜ | Lista real de profesionales, especialidades, horarios y salas | Planilla lista para cargar en E6-01 |
| E1-03 ⬜ | Políticas: cancelación, anticipación, horizonte, límite de turnos | D-02 a D-06 cerradas |
| E1-04 ⬜ | Pacientes fijos por profesional, aproximado | Dimensión de la carga inicial |
| E1-05 ⬜ | Asesoramiento legal sobre datos personales | Consentimiento, inscripción ante la AAIP, dónde se alojan los datos |

**Preguntas para la reunión**

- **Organización.** ¿Cuántas profesionales por especialidad? ¿Presencial, virtual o ambas? ¿Cuántas salas, fijas o rotativas? ¿Horario del centro?
- **Turnos.** ¿Duración por especialidad? ¿Primera vez con otra duración? ¿Turnos quincenales? ¿Cada profesional decide qué horarios publica en la web y cuáles reserva para fijos?
- **Políticas.** ¿Qué pasa si alguien falta sin avisar?
- **Pacientes.** ¿Qué porcentaje son menores? ¿Quién suele sacar los turnos?
- **Profesionales.** ¿Android o iPhone? ¿Quién configura sus horarios, ellas o recepción?
- **Comunicación.** ¿Correo o WhatsApp? ¿Tienen dominio y correo institucional?
- **Futuro.** ¿Cobro online? ¿Obras sociales?

---

## Etapa 2 · Diseño

| ID | Tarea | Criterio de aceptación |
|---|---|---|
| E2-01 🟡 | Relevar los bocetos | Pantallas, tokens e inconsistencias en [mockup.md](mockup.md) ✅. Falta corregir el prototipo |
| E2-02 ⬜ | Diseñar las pantallas sin boceto | W5 a W9, P4 a P7 y A2 a A11 tienen diseño o referencia acordada |
| E2-03 ⬜ | Prueba de usabilidad con una o dos profesionales | Sin ayuda: agendan a un paciente fijo, marcan asistencia y cancelan una semana |
| E2-04 ⬜ | Isotipo en SVG | Reemplaza los íconos provisorios de `apps/web/public/icons` y `app/icon.png` |
| E2-05 🟡 | Cerrar modelo y contratos | Schema y contratos principales ✅. Falta validarlos con las respuestas de E1 |

---

## Etapa 3 · Base técnica

| ID | Tarea | Tamaño | Estado |
|---|---|---|---|
| E3-01 | Monorepo: pnpm, Turborepo, ESLint, Prettier, tsconfig | S | ✅ |
| E3-02 | Docker Compose con Postgres 16 y Mailpit | S | ✅ |
| E3-03 | NestJS: módulos, Prisma, errores uniformes, validación, Swagger | M | ✅ |
| E3-04 | Schema, migraciones, constraints y seed | M | ✅ |
| E3-05 | Autenticación y autorización en la API | L | ⬜ |
| E3-06 | Pantallas de cuenta (W7), `proxy.ts`, renovación de sesión | M | ⬜ |
| E3-07 | CI en GitHub Actions y actualización de dependencias | S | ⬜ |

### E3-05 · Autenticación y autorización

Registro, login, refresh, logout, recuperación, invitaciones, verificación de correo, `JwtAuthGuard`, `RolesGuard`.

- [ ] Un endpoint sin `@Public()` responde 401 sin sesión, aunque nadie haya pensado en protegerlo.
- [ ] El login con contraseña incorrecta y con correo inexistente da la misma respuesta, en un tiempo similar.
- [ ] Cada refresh entrega un token nuevo y revoca el anterior. Reutilizar uno revocado hace más de 30 segundos cierra todas las sesiones del usuario.
- [ ] Dos pestañas que renuevan a la vez no pierden la sesión.
- [ ] Desactivar un usuario lo deja afuera en el pedido siguiente.
- [ ] El sexto intento de login en un minuto responde 429.
- [ ] Un enlace de invitación sirve una sola vez y vence a los 7 días.
- [ ] Ni contraseñas ni tokens aparecen en los logs o en la base en claro.

### E3-06 · Pantallas de cuenta

- [ ] Con una sesión vigente, abrir `/pro` después de 20 días no pide contraseña.
- [ ] Después de ingresar se vuelve a la página que se quería ver.
- [ ] Cada rol cae en su área: paciente en `/`, profesional en `/pro`, recepción y ADMIN en `/admin`.
- [ ] Registrarse exige aceptar términos y privacidad, con la casilla sin marcar de entrada.

### E3-07 · CI

- [ ] En cada pull request: lint, typecheck, formato, tests unitarios y de integración, build.
- [ ] `main` no acepta cambios con la verificación en rojo.
- [ ] Renovate o Dependabot activo, con `typescript` y `prisma` fijados según [architecture.md](architecture.md#versiones-fijadas-a-propósito).

---

## Etapa 4 · MVP

### E4.1 · Administración básica

*Al terminar: el centro tiene cargadas sus profesionales, con horarios.*

| ID | Historia | Pantalla | Tamaño |
|---|---|---|---|
| E4.1-01 | Como ADMIN, gestiono especialidades | A6 | S |
| E4.1-02 | Como recepción, gestiono salas | A7 | S |
| E4.1-03 | Como ADMIN, creo una profesional y le llega la invitación | A5 | M |
| E4.1-04 | Como ADMIN, configuro sus horarios de atención | A5 | M |
| E4.1-05 | Como ADMIN, gestiono usuarios y roles | A9 | S |
| E4.1-06 | Como ADMIN, edito políticas y feriados | A10 | S |

- [ ] Crear una profesional crea su usuario, sin contraseña, y envía el correo. Si el correo falla, la profesional queda creada y se puede reenviar.
- [ ] Los horarios se guardan como grilla completa. Dos franjas superpuestas el mismo día se rechazan con un mensaje claro.
- [ ] Cambiar horarios **no toca** los turnos ya agendados. Los que quedan fuera se listan.
- [ ] Desactivar una profesional muestra sus turnos futuros y obliga a decidir: reasignar o cancelar (R12).
- [ ] Nadie puede quitarse su propio rol ADMIN ni desactivar al último.
- [ ] Una política inválida (reserva web más allá de los turnos fijos) se rechaza explicando por qué.

### E4.2 · Motor de disponibilidad

*Al terminar: la API responde qué horarios están libres, con tests. Es la pieza con más reglas del sistema.*

| ID | Historia | Tamaño |
|---|---|---|
| E4.2-01 | Función pura que calcula horarios | M |
| E4.2-02 | `GET /professionals/:id/availability` | S |
| E4.2-03 | Bloqueos: API de `AvailabilityException` | S |

- [ ] Atención de 9 a 17, sesión de 50 y paso de 60: ocho horarios, de 09:00 a 16:00.
- [ ] Con franjas 9–13 y 14–18 no hay horario a las 13:00.
- [ ] Un bloqueo de 10:30 a 11:15 ocupa los horarios de 10:00 y de 11:00.
- [ ] Un turno que termina 10:50 no ocupa uno que empieza 10:50.
- [ ] Un horario que empieza en 1 h 59 min no se ofrece; en 2 h, sí (R2). Límite equivalente para el día 60 (R3).
- [ ] Un feriado no ofrece horarios en la web (R13), y en `/pro` sí, con el nombre del feriado.
- [ ] Una regla con `validTo` de hoy rige hoy y no mañana.
- [ ] Si otra profesional ocupa la sala, el horario figura ocupado para sesiones presenciales y libre para virtuales.
- [ ] Los resultados son iguales con el servidor en UTC y en otra zona horaria.
- [ ] Casos de fin de mes, fin de año y 29 de febrero.

### E4.3 · Turnos

*Al terminar: la API crea, cancela, reprograma y marca asistencia sin permitir superposiciones.*

| ID | Historia | Tamaño |
|---|---|---|
| E4.3-01 | Crear turno, por la web y manual | M |
| E4.3-02 | Cancelar, con R4 y R5 | S |
| E4.3-03 | Reprogramar | M |
| E4.3-04 | Marcar asistencia, con R9 y R10 | S |
| E4.3-05 | Reglas por paciente: R6 y R7 | S |
| E4.3-06 | Auditoría y su consulta (A11) | M |

- [ ] Dos reservas simultáneas del mismo horario: una responde 201 y la otra 409 `SLOT_TAKEN`.
- [ ] Dos reservas simultáneas del mismo paciente, con profesionales distintas y a la misma hora: una sola prospera.
- [ ] El paciente cancela a 24 h 01 min y no puede a 23 h 59 min. Recepción puede siempre.
- [ ] Reprogramar a un horario ocupado deja el turno original intacto.
- [ ] Reprogramar de 14:00 a 14:30 no choca consigo mismo.
- [ ] Marcar asistencia un minuto antes del inicio responde `ATTENDANCE_TOO_EARLY`.
- [ ] Reabrir un turno cancelado solo lo hace ADMIN, y falla si el horario se ocupó.
- [ ] Cada alta, cancelación, reprogramación y asistencia deja un `AuditLog` con autor y campos cambiados, en la misma transacción.

### E4.4 · PWA de profesionales

*Al terminar: una profesional maneja su día desde el celular, sin turnos fijos todavía.*

| ID | Historia | Pantalla | Tamaño |
|---|---|---|---|
| E4.4-01 | Veo mi agenda del día y cambio de día | P1 | M |
| E4.4-02 | Agendo a un paciente tocando un horario libre | P2 | M |
| E4.4-03 | Veo mis pacientes y cargo uno nuevo | P4, P2 | M |
| E4.4-04 | Abro un turno: llamo, marco asistencia, cancelo, reprogramo | P3 | M |
| E4.4-05 | Bloqueo un horario, un día o mis vacaciones | P5 | M |
| E4.4-06 | Veo la semana | P6 | S |
| E4.4-07 | Instalo la app en mi celular | — | S |

- [ ] Agendar a un paciente conocido lleva tres toques desde la agenda: horario, paciente, guardar.
- [ ] Ningún texto mide menos de 16 px ni ningún botón menos de 52 px.
- [ ] Con letra del sistema al 200 % se puede completar P1, P2 y P3.
- [ ] Una profesional no accede a turnos, series ni pacientes de otra: responde 404.
- [ ] Un paciente recién cargado aparece en su lista aunque no tenga turnos.
- [ ] Un bloqueo sobre turnos existentes los lista y **no cancela ninguno** sin confirmación.
- [ ] El paciente nunca ve el motivo de un bloqueo.
- [ ] Sin conexión, la app lo dice. No muestra una agenda vieja como si fuera actual.
- [ ] Se instala en Android (Chrome) y iPhone (Safari), y abre en `/pro`.

### E4.5 · Turnos fijos

*Al terminar: los pacientes de todas las semanas se cargan una sola vez.*

| ID | Historia | Pantalla | Tamaño |
|---|---|---|---|
| E4.5-01 | Agendo a un paciente todas las semanas | P2 | M |
| E4.5-02 | El sistema extiende las series cada noche | — | M |
| E4.5-03 | Cancelo solo esta semana | P3 | S |
| E4.5-04 | Cambio día u horario: esta vez o de acá en adelante | P3 | L |
| E4.5-05 | Dejo de repetir un turno | P3 | S |
| E4.5-06 | Recepción gestiona turnos fijos | A3 | M |

- [ ] Crear "Felipe, martes 14:00" genera 12 turnos, y esos horarios dejan de ofrecerse en la web.
- [ ] Con una fecha ocupada se crean las otras y se informa cuál falta. Si la ocupada es la primera, no se crea nada.
- [ ] Los feriados se saltean y se informan como feriado, no como ocupados.
- [ ] Correr el cron dos veces seguidas no crea turnos de más.
- [ ] Una instancia cancelada no reaparece al día siguiente.
- [ ] Una serie quincenal conserva sus semanas después de extenderse.
- [ ] "De acá en adelante" no modifica turnos pasados ni asistencias.
- [ ] "Dejar de repetir" cancela los futuros y conserva el historial.
- [ ] Si el cron no corre durante una semana, al volver completa lo que faltaba.

### E4.6 · Web de pacientes

*Al terminar: un paciente reserva sin llamar por teléfono.*

| ID | Historia | Pantalla | Tamaño |
|---|---|---|---|
| E4.6-01 🟡 | Veo especialidades ✅, busco y veo mi próximo turno | W1 | S |
| E4.6-02 | Veo las profesionales de una especialidad y el equipo | W5, W9 | S |
| E4.6-03 | Veo el perfil de una profesional | W2 | S |
| E4.6-04 | Elijo fecha, horario y paciente | W3 | L |
| E4.6-05 | Recibo la confirmación y la agrego al calendario | W4 | S |
| E4.6-06 | Veo y cancelo mis turnos | W6 | M |
| E4.6-07 | Gestiono mis datos y los pacientes a mi cargo | W8 | M |

- [ ] Reservar por primera vez, con registro incluido, lleva menos de tres minutos en un celular.
- [ ] Quien elige horario sin sesión lo conserva después de ingresar.
- [ ] Una cuenta con dos hijos elige para quién es el turno, y "Mis turnos" los distingue.
- [ ] Si el horario se ocupa mientras completa, lo sabe enseguida y sigue eligiendo en el mismo día.
- [ ] Fuera del plazo de cancelación ve cómo contactar al centro, no un botón que falla.
- [ ] El archivo de calendario abre con la hora correcta en Google, Apple y Outlook.
- [ ] No se puede ver un turno ajeno cambiando el ID de la dirección.
- [ ] Vincular un paciente ya cargado exige haber verificado el correo.

### E4.7 · Notificaciones

*Al terminar: cada reserva y cada cambio se avisan por correo.*

| ID | Historia | Tamaño |
|---|---|---|
| E4.7-01 | Cola y envío | M |
| E4.7-02 | Plantillas con React Email | M |
| E4.7-03 | Recordatorio 24 h antes | S |
| E4.7-04 | SPF, DKIM y DMARC del dominio | S |

- [ ] Con el servidor de correo caído, la reserva funciona y el correo sale al volver.
- [ ] Cada turno recibe un solo recordatorio, aunque el cron corra dos veces o en dos servidores.
- [ ] Un turno cancelado no recibe recordatorio.
- [ ] Crear una serie manda un correo, no doce.
- [ ] Si cancela el paciente, se avisa también a la profesional.
- [ ] Reprogramar manda un solo correo, con el horario anterior y el nuevo.
- [ ] El **asunto no menciona la especialidad**: se lee en la pantalla bloqueada. "Tu turno del martes 15 a las 14:00".
- [ ] Los correos se leen bien en Gmail y en Outlook, también sin imágenes.

### E4.8 · Recepción

*Al terminar: recepción ve todo el centro en una pantalla.*

| ID | Historia | Pantalla | Tamaño |
|---|---|---|---|
| E4.8-01 | Veo los indicadores y los turnos de hoy | A1 | M |
| E4.8-02 | Veo qué salas están ocupadas ahora | A1 | S |
| E4.8-03 | Veo las agendas de todas las profesionales | A2 | L |
| E4.8-04 | Busco, creo y modifico turnos | A3 | M |
| E4.8-05 | Gestiono pacientes y veo su historial | A4 | M |
| E4.8-06 | Estadísticas, si D-09 lo confirma | A8 | M |

- [ ] Los turnos por especialidad suman el total del día.
- [ ] "Hoy" es el día del centro: a las 22:00 no aparecen los turnos de mañana.
- [ ] Un turno reservado en la web aparece en menos de 60 segundos sin recargar.
- [ ] Los filtros quedan en la dirección: se puede compartir o recargar sin perderlos.
- [ ] El dashboard responde en menos de 500 ms con un año de turnos cargados.
- [ ] Recepción no ve ni accede a usuarios, configuración y auditoría.
- [ ] Los choques de turnos fijos y los correos fallidos aparecen en "Para revisar".

---

## Casos clave de prueba

Los seis obligatorios del documento técnico. El MVP no se da por terminado sin estos en verde.

| # | Caso | Nivel | Estado |
|---|---|---|---|
| 1 | La profesional agenda un fijo y ese horario desaparece de la web | Integración + E2E | ⬜ E4.5 |
| 2 | Un paciente reserva por la web y aparece en `/pro` y en `/admin` | E2E | ⬜ E4.8 |
| 3 | Cancelar una instancia libera el horario y el cron no la regenera | Integración | 🟡 En la base ✅ (`constraints.spec.ts`). Falta el servicio, E4.5 |
| 4 | Dos reservas simultáneas: solo una prospera | Integración | 🟡 Base y respuesta 409 ✅ (`constraints.spec.ts`, `http.spec.ts`). Falta el endpoint real, E4.3 |
| 5 | Una profesional no ve turnos de otra | Integración | ⬜ E4.4 |
| 6 | El recordatorio se envía una sola vez | Integración | 🟡 En la base ✅ (`constraints.spec.ts`). Falta el cron, E4.7 |

---

## Etapa 5 · Pruebas y puesta en producción

| ID | Tarea | Criterio de aceptación |
|---|---|---|
| E5-01 ⬜ | Suite completa en verde | Los seis casos clave y todos los criterios de la etapa 4 |
| E5-02 ⬜ | Celulares reales | Android de gama baja y iPhone, con la app instalada y datos móviles |
| E5-03 ⬜ | Accesibilidad | axe sin errores; recorridos de W3, P2 y P3 con lector de pantalla y solo con teclado |
| E5-04 ⬜ | Revisión de seguridad | [Checklist](architecture.md#checklist-técnico) completo. Permisos probados endpoint por endpoint, con cada rol |
| E5-05 ⬜ | `docker-compose.prod.yml`, Caddy, staging y producción | Despliegue con un comando; Postgres sin puerto público; HTTPS renovado solo |
| E5-06 ⬜ | Backups | Diarios, cifrados, fuera del servidor. **Una restauración hecha y cronometrada** |
| E5-07 ⬜ | Monitoreo | Aviso si la API no responde, si hay errores nuevos o si una tarea programada no corrió |
| E5-08 ⬜ | Política de privacidad y términos | Publicados y revisados por el asesor legal |

---

## Etapa 6 · Piloto

| ID | Tarea | Criterio de aceptación |
|---|---|---|
| E6-01 ⬜ | Cargar profesionales, horarios y pacientes fijos reales | Cada profesional revisó y confirmó su agenda |
| E6-02 ⬜ | Dos o tres profesionales durante dos a cuatro semanas | Dejan de usar la planilla en paralelo |
| E6-03 ⬜ | Canal de comentarios | Un grupo y una persona que responde en el día |
| E6-04 ⬜ | Corregir y decidir | Sin turnos duplicados ni perdidos. La mayoría marca asistencia el mismo día sin que se lo recuerden |

La web de pacientes se abre **después** de que las agendas estén bien cargadas. Al revés, alguien puede reservar un horario fijo que todavía no se cargó.

---

## Etapa 7 · Lanzamiento

| ID | Tarea |
|---|---|
| E7-01 ⬜ | Incorporar al resto de las profesionales, por especialidad |
| E7-02 ⬜ | Instructivo de una página, con fotos: instalar la app, agendar, marcar asistencia |
| E7-03 ⬜ | Comunicar el enlace de reserva a los pacientes |
| E7-04 ⬜ | Revisión a los 30 días: ausentes, cancelaciones, proporción de reservas web, llamadas a recepción |

---

## Después del MVP

Fuera de alcance hoy. El orden es una propuesta según lo que aportaría al centro.

1. **WhatsApp** para confirmaciones y recordatorios. Cubre a los pacientes cargados sin correo. `NotificationChannel` ya lo contempla.
2. **Lista de espera** para cubrir cancelaciones.
3. **Notificaciones push** en la PWA.
4. **Reportes** de asistencia, ocupación y cancelaciones.
5. **Google Calendar** de la profesional.
6. **Pagos online** y gestión de cobros.
7. **App nativa** con React Native y Expo, sobre la misma API.
8. **Historia clínica.** Solo con un diseño propio de seguridad y cumplimiento (Ley 26.529).
