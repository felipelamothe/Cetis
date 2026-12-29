# Backlog

Etapas 1 a 7 del documento técnico, con el detalle puesto en el MVP (etapa 4).

**Cómo leerlo**

- **Estado:** ✅ hecho · 🟡 empezado · ⬜ pendiente.
- **Tamaño:** S (hasta un día), M (dos o tres días), L (una semana). Es una estimación relativa para ordenar, no un compromiso.
- **Orden:** cada bloque deja algo usable antes de pasar al siguiente.
- Los códigos W, P y A son pantallas de [mockup.md](mockup.md). R1 a R18 son las reglas de [architecture.md](architecture.md#4-reglas-de-negocio-r1r18).

| Etapa | Objetivo | Estado |
|---|---|---|
| [1 · Relevamiento](#etapa-1--relevamiento) | Datos y políticas reales del centro | 🟡 |
| [2 · Diseño](#etapa-2--diseño) | Prototipo validado con profesionales | 🟡 |
| [3 · Base técnica](#etapa-3--base-técnica) | Repositorio listo, autenticación | 🟡 |
| [4 · MVP](#etapa-4--mvp) | Las tres aplicaciones funcionando | ⬜ |
| [5 · Pruebas](#etapa-5--pruebas-y-puesta-en-producción) | Suite completa, celulares reales, producción | ⬜ |
| [6 · Piloto](#etapa-6--piloto) | Grupo reducido usándolo de verdad | ⬜ |
| [7 · Lanzamiento](#etapa-7--lanzamiento) | Todo el centro | ⬜ |

---

## Decisiones cerradas

Respuestas al relevamiento de diciembre de 2026 y a las dudas que dejó. Ya están en el modelo de datos, las políticas y los contratos, salvo lo que se indica.

| # | Tema | Qué respondió el centro | Cómo quedó |
|---|---|---|---|
| D-01 | Pasos de la reserva web | 1: especialidad y profesional. 2: fecha y horario. 3: para quién es, resumen y envío | El paso 2 dice "Continuar"; la solicitud se envía recién en el 3. Pantalla en E4.6-04 |
| D-02 | Aprobación de reservas | Aparece pendiente y la profesional la acepta o no | Toda reserva web nace en `PENDING` y ocupa el horario (R14). Pantallas en E4.4-08 |
| D-03 | Feriados | Se atienden según la profesional. Si un turno fijo cae en feriado, se habla con el paciente | `Professional.worksHolidays` (R13). La fecha se crea en `PENDING`, "a confirmar" |
| D-04 | Duración | Fonoaudiología 30 a 45 min. TO 45, con entrevista de 1 h. El resto, 45 a 60 | Rango por especialidad; cada profesional elige su duración y cada cuánto empieza un horario. Se puede ajustar por turno |
| D-05 | Límite de turnos | No hay | `booking.maxUpcomingPerPatient` sin valor (R7) |
| D-06 | Paciente nuevo | Puede reservar online si completa sus datos. Hay primeras entrevistas, virtuales | R17 y `AppointmentKind.INTERVIEW` |
| D-07 | Ventana del recordatorio | Se amplía: de 20 a 24 h antes | Si el sistema se cae hasta unas 4 horas, los recordatorios atrasados salen al volver. Tarea en E4.7-03 |
| D-08 | Cancelación tardía y faltas | Con menos de 24 h se abona. Si falta, también | `Appointment.chargeReason` (R15). Registra que se debe; no cobra |
| D-09 | Estadísticas | Todavía no | Fuera del MVP. Se quitó del menú ✅ |
| D-10 | Datos del paciente | Motivo de derivación, nacimiento, DNI, obra social, nombre y apellido, y adulto referente si es menor | Obligatorios en la web (R17), opcionales en el alta rápida. **Falta la validación legal, E1-05** |
| D-11 | Dejar de repetir un turno | El turno del día se mantiene; deja de repetirse desde la semana siguiente | La serie termina en la fecha del turno abierto. Pantalla en E4.5-05 |
| D-12 | "Reasignados" en el dashboard | Se llama "Reprogramados": cancelados de hoy que ya tienen nueva fecha | Turnos de hoy cancelados con `rescheduledTo`. Pantalla en E4.8-01 |
| D-13 | Anticipación para reservar | Como máximo 48 h antes. No se puede sacar turno para el mismo día | `booking.minLeadMinutes` en 48 h (R2) |
| D-14 | Solicitud sin respuesta | Se da por cancelada. No se abona | Se cancela sola con `EXPIRED` y libera el horario (R14). Tarea en E4.3-10; el plazo es D-19 |
| D-15 | WhatsApp | Alcanza con un botón que abre WhatsApp con el turno | `whatsappUrl()` y `appointmentMessage()` ✅. Botones en E4.7-05 |
| D-16 | Quién ve el motivo de derivación | Las profesionales y el admin | La profesional, el de sus pacientes; ADMIN, todos |
| D-17 | Dos profesionales en una sala | No, una sola por sala | Ya lo garantiza `appointment_no_overlap_room` ✅ |
| D-18 | Reprogramar con menos de 24 h | No genera cargo, porque lo hace la profesional. Si el paciente cancela tarde sin reprogramar, se abona | El turno original se cancela sin `chargeReason`; la cancelación tardía sigue igual (R15). Endpoint en E4.3-03 |
| D-19 | Cuándo vence una solicitud sin respuesta | 24 h antes del turno | `booking.requestExpiryHours` en 24 ✅ (R14) |
| D-20 | A qué WhatsApp escribe el paciente | Al de cada profesional, que lo carga ella misma | `Professional.contactPhone`, editable en `/pro/horarios`. Lo ven solo sus pacientes, no el perfil público |
| D-21 | Quién ve las agendas de las demás | Cada profesional ve solo la suya. Todas, únicamente quien tiene el panel | `/admin` exige rol ADMIN. Una profesional puede ser también ADMIN |

Además:

- **Áreas y profesionales (14):** Psicología 5, Terapia ocupacional 3, Fonoaudiología 2, Psicopedagogía 2, Musicoterapia 1, Rehabilitación visual 1.
- **Salas (5):** una fija para Terapia ocupacional, Psicología, Fonoaudiología y Psicopedagogía, y un Multiespacio para el resto y los talleres. Abre a las 7, aproximadamente.
- **No hay recepción.** Las profesionales manejan todo, con un admin. El documento técnico y los bocetos suponían ese rol: se eliminó del sistema.
- **Edades:** cada profesional define qué edades atiende (R16).
- **Frecuencia:** semanal, quincenal o más de una vez por semana.
- **Horarios:** cada profesional maneja los suyos, sus pacientes y qué publica en la web (R18).
- **Celulares:** iPhone y Android. La PWA cubre los dos sin pasar por las tiendas.
- **Obra social:** depende de la profesional; figura en su perfil.
- **Talleres y cursos:** sección propia en la web ✅.
- **Más adelante:** cobro de sesiones online. Ver [Después del MVP](#después-del-mvp).

---

## Decisiones pendientes

No queda ninguna abierta. Lo que falta para avanzar son datos y trámites: ver [lo que quedó sin responder](#etapa-1--relevamiento) y E1-05.

---

## Etapa 1 · Relevamiento

| ID | Tarea | Resultado esperado |
|---|---|---|
| E1-01 ✅ | Reunión con el centro | [Decisiones cerradas](#decisiones-cerradas) |
| E1-02 🟡 | Lista real de profesionales, especialidades, horarios y salas | Especialidades, cantidades y salas ✅. Faltan nombres, horarios, edades y obras sociales de cada una, para cargar en E6-01 |
| E1-03 ✅ | Políticas: cancelación, anticipación, límite de turnos, feriados | D-02 a D-06 y D-08 cerradas |
| E1-04 ⬜ | Pacientes fijos por profesional, aproximado | Dimensión de la carga inicial |
| E1-05 ⬜ | Asesoramiento legal sobre datos personales | Consentimiento, inscripción ante la AAIP, dónde se alojan los datos. **Más urgente que antes:** ahora se guardan DNI, obra social y motivo de derivación, que es un dato de salud |

**Quedó sin responder**

- ¿Qué porcentaje de pacientes son menores? ¿Quién suele sacar los turnos?
- ¿Cuántos pacientes fijos tiene cada profesional? (E1-04)
- ¿Con qué obras sociales trabaja cada una?

---

## Etapa 2 · Diseño

| ID | Tarea | Criterio de aceptación |
|---|---|---|
| E2-01 ✅ | Relevar los bocetos | Pantallas, tokens e inconsistencias en [mockup.md](mockup.md). Los dos PDF se corrigieron y tienen el visto bueno |
| E2-02 ✅ | Diseñar las pantallas sin boceto | W5 a W10, P4 a P8 y A2 a A12 tienen diseño o referencia acordada. Especificadas en [mockup.md](mockup.md) |
| E2-03 ⬜ | Prueba de usabilidad con una o dos profesionales | Sin ayuda: agendan a un paciente fijo, marcan asistencia y cancelan una semana |
| E2-04 ✅ | Isotipo en SVG | El de los bocetos, en `apps/web/public/icons/isotipo.svg`. Reemplazó los íconos provisorios de `apps/web/public/icons` y `app/icon.png` |
| E2-05 ✅ | Cerrar modelo y contratos | Schema y contratos, ajustados a las [decisiones cerradas](#decisiones-cerradas) |

---

## Etapa 3 · Base técnica

| ID | Tarea | Tamaño | Estado |
|---|---|---|---|
| E3-01 | Monorepo: pnpm, Turborepo, ESLint, Prettier, tsconfig | S | ✅ |
| E3-02 | Docker Compose con Postgres 16 y Mailpit | S | ✅ |
| E3-03 | NestJS: módulos, Prisma, errores uniformes, validación, Swagger | M | ✅ |
| E3-04 | Schema, migraciones, constraints y seed | M | ✅ |
| E3-05 | Autenticación y autorización en la API | L | ✅ |
| E3-06 | Pantallas de cuenta (W7), `proxy.ts`, renovación de sesión | M | ⬜ |
| E3-07 | CI en GitHub Actions y actualización de dependencias | S | 🟡 |

### E3-05 · Autenticación y autorización

Registro, login, refresh, logout, recuperación, invitaciones, verificación de correo, `JwtAuthGuard`, `RolesGuard`.

- [x] Un endpoint sin `@Public()` responde 401 sin sesión, aunque nadie haya pensado en protegerlo.
- [x] El login con contraseña incorrecta y con correo inexistente da la misma respuesta, en un tiempo similar.
- [x] Cada refresh entrega un token nuevo y revoca el anterior. Reutilizar uno revocado hace más de 30 segundos cierra todas las sesiones del usuario.
- [x] Dos pestañas que renuevan a la vez no pierden la sesión.
- [x] Desactivar un usuario lo deja afuera en el pedido siguiente.
- [x] El sexto intento de login en un minuto responde 429.
- [x] Un enlace de invitación sirve una sola vez y vence a los 7 días.
- [x] Ni contraseñas ni tokens aparecen en los logs o en la base en claro.

Cada criterio tiene su test en `apps/api/test/integration/auth.spec.ts`. Queda para otros ítems:

- Crear profesionales y administradores, y enviar o reenviar su invitación desde el panel: E4.1-03 y E4.1-05. El envío ya está (`AuthService.sendInvite`).
- Vincular un paciente ya cargado con una cuenta: E4.6-07.
- **Para producción hace falta un correo desde donde enviar.** Sin eso nadie puede registrarse, recuperar la contraseña ni aceptar una invitación. El centro no tiene dominio (E4.7-04): hasta tenerlo, sirve una casilla común con SMTP.

### E3-06 · Pantallas de cuenta

- [ ] Existen `/verificar`, `/restablecer` e `/invitacion`. Leen el token de la dirección, después de `#`, y lo quitan de la barra.
- [ ] Un 401 renueva la sesión una sola vez, aunque fallen varios pedidos juntos.
- [ ] Con una sesión vigente, abrir `/pro` después de 20 días no pide contraseña.
- [ ] Después de ingresar se vuelve a la página que se quería ver.
- [ ] Cada rol cae en su área: paciente en `/`, profesional en `/pro`, ADMIN en `/admin`. Un ADMIN que también atiende pasa de `/admin` a `/pro` sin volver a ingresar.
- [ ] Registrarse exige aceptar términos y privacidad, con la casilla sin marcar de entrada.

### E3-07 · CI

- [x] En cada pull request: lint, typecheck, formato, tests unitarios y de integración, build.
- [ ] `main` no acepta cambios con la verificación en rojo. **Bloqueado:** el repositorio es privado y las reglas de rama necesitan GitHub Pro. Mientras tanto, es un acuerdo: no mergear en rojo.
- [x] Dependabot activo, con `typescript` y `prisma` fijados según [architecture.md](architecture.md#versiones-fijadas-a-propósito).

---

## Etapa 4 · MVP

### E4.1 · Administración básica

*Al terminar: el centro tiene cargadas sus profesionales, con horarios.*

| ID | Historia | Pantalla | Tamaño |
|---|---|---|---|
| E4.1-01 | Como ADMIN, gestiono especialidades | A6 | S |
| E4.1-02 | Como ADMIN, gestiono salas | A7 | S |
| E4.1-03 | Como ADMIN, creo una profesional y le llega la invitación | A5 | M |
| E4.1-04 | Como ADMIN, configuro sus horarios de atención | A5 | M |
| E4.1-05 | Como ADMIN, gestiono usuarios y roles | A9 | S |
| E4.1-06 | Como ADMIN, edito políticas y feriados | A10 | S |
| E4.1-07 | Como ADMIN, cargo y publico talleres y cursos | A12 | S |

- [ ] Crear una profesional crea su usuario, sin contraseña, y envía el correo. Si el correo falla, la profesional queda creada y se puede reenviar.
- [ ] Los horarios se guardan como grilla completa. Dos franjas superpuestas el mismo día se rechazan con un mensaje claro.
- [ ] Cambiar horarios **no toca** los turnos ya agendados. Los que quedan fuera se listan.
- [ ] Desactivar una profesional muestra sus turnos futuros y obliga a decidir: reasignar o cancelar (R12).
- [ ] Nadie puede quitarse su propio rol ADMIN ni desactivar al último.
- [ ] La duración de una profesional queda dentro del rango de su especialidad.
- [ ] Se configuran edades que atiende, feriados y obra social. Una edad mínima mayor que la máxima se rechaza.
- [ ] Un taller sin publicar no aparece en la web, y uno terminado deja de aparecer al día siguiente ✅ (`http.spec.ts`).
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
- [ ] Una fonoaudióloga con sesiones y paso de 30 minutos, de 9 a 11: cuatro horarios.
- [ ] Una entrevista de 60 minutos no se ofrece donde solo entra una sesión de 45.
- [ ] Una franja con `onlineBooking = false` no se ofrece en la web y se ve en `/pro` (R18).
- [ ] Un horario que empieza en 47 h 59 min no se ofrece; en 48 h, sí (R2). Límite equivalente para el día 60 (R3).
- [ ] En un feriado, la web ofrece horarios solo si la profesional atiende feriados (R13). En `/pro` se ven siempre, con el nombre del feriado.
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
| E4.3-07 | Aceptar o rechazar una reserva web, con R14 | S |
| E4.3-08 | Registrar lo que se debe por faltas y cancelaciones tardías, con R15 | S |
| E4.3-09 | Edad y datos completos: R16 y R17 | S |
| E4.3-10 | Cancelar solas las solicitudes sin respuesta, con R14 | S |

- [ ] Dos reservas simultáneas del mismo horario: una responde 201 y la otra 409 `SLOT_TAKEN`.
- [ ] Dos reservas simultáneas del mismo paciente, con profesionales distintas y a la misma hora: una sola prospera.
- [ ] Una reserva web nace en `PENDING`, y ese horario deja de ofrecerse.
- [ ] Aceptar una solicitud ya cancelada por el paciente responde `INVALID_TRANSITION`.
- [ ] Rechazar libera el horario, no genera cargo y no cuenta como cancelación del paciente.
- [ ] El paciente cancela a 24 h 01 min y no puede a 23 h 59 min. La profesional puede siempre.
- [ ] Si la profesional cancela a pedido del paciente a 23 h 59 min, queda `LATE_CANCELLATION`; si cancela ella, no se debe nada. La regla está ✅ (`rules.spec.ts`); falta el endpoint.
- [ ] Una solicitud sin respuesta se cancela 24 h antes del turno, libera el horario y no genera cargo. Un turno fijo pendiente por feriado no vence. La regla está ✅ (`rules.spec.ts`); falta la tarea programada.
- [ ] Aceptar una solicitud vencida responde `INVALID_TRANSITION`, aunque la tarea todavía no haya corrido.
- [ ] Marcar "No vino" deja `NO_SHOW`. Corregirlo a "Vino" lo borra.
- [ ] Un paciente de 4 años no puede reservar con quien atiende de 0 a 3: `PATIENT_AGE_NOT_ACCEPTED`. La edad se mide a la fecha del turno.
- [ ] Con la ficha incompleta responde `PATIENT_DATA_INCOMPLETE` y dice qué falta.
- [ ] La profesional y ADMIN pueden agendar sin las restricciones de edad, datos y anticipación.
- [ ] Reprogramar a un horario ocupado deja el turno original intacto.
- [ ] Reprogramar de 14:00 a 14:30 no choca consigo mismo.
- [ ] Reprogramar con menos de 24 h no genera cargo, aunque lo haya pedido el paciente (D-18).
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
| E4.4-08 | Acepto o rechazo las reservas de la web | P8, P3 | M |
| E4.4-09 | Configuro mis horarios y cuáles se publican en la web | P7 | M |

- [ ] Agendar a un paciente conocido lleva tres toques desde la agenda: horario, paciente, guardar.
- [ ] Una solicitud nueva se ve al abrir la app, sin buscarla, y se acepta en un toque.
- [ ] Cada profesional edita solo sus horarios. Cambiar qué se publica no toca los turnos ya agendados.
- [ ] El motivo de derivación se ve en la ficha del paciente, nunca en la agenda ni en los listados.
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
| E4.5-01 | Agendo a un paciente todas las semanas o cada 15 días | P2 | M |
| E4.5-02 | El sistema extiende las series cada noche | — | M |
| E4.5-03 | Cancelo solo esta semana | P3 | S |
| E4.5-04 | Cambio día u horario: esta vez o de acá en adelante | P3 | L |
| E4.5-05 | Dejo de repetir un turno | P3 | S |
| E4.5-06 | ADMIN gestiona turnos fijos de cualquier profesional | A3 | M |

- [ ] Crear "Felipe, martes 14:00" genera 12 turnos, y esos horarios dejan de ofrecerse en la web.
- [ ] Con una fecha ocupada se crean las otras y se informa cuál falta. Si la ocupada es la primera, no se crea nada.
- [ ] Si la profesional atiende feriados, la fecha se crea en `PENDING` y se informa para hablarla con el paciente. Si no atiende, se saltea y se informa como feriado, no como ocupada.
- [ ] Un paciente puede tener dos turnos fijos por semana: son dos series.
- [ ] Correr el cron dos veces seguidas no crea turnos de más.
- [ ] Una instancia cancelada no reaparece al día siguiente.
- [ ] Una serie quincenal conserva sus semanas después de extenderse.
- [ ] "De acá en adelante" no modifica turnos pasados ni asistencias.
- [ ] "Dejar de repetir" mantiene el turno del día, cancela los siguientes y conserva el historial (D-11).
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
| E4.6-08 ✅ | Veo los talleres y cursos del centro | W10 | S |
| E4.6-09 | Reservo una primera entrevista, virtual o presencial | W2, W3 | S |

- [ ] Reservar por primera vez, con registro incluido, lleva menos de tres minutos en un celular.
- [ ] Elegir horario no envía nada: la solicitud sale en el paso 3, después de elegir para quién es y ver el resumen (D-01).
- [ ] Al enviar, queda claro que falta la confirmación de la profesional. No dice "reservado".
- [ ] Sin los datos que pide el centro no se puede reservar. Si es menor, pide un adulto referente (R17).
- [ ] Las profesionales que no atienden la edad del paciente se distinguen antes de elegir horario.
- [ ] Antes de enviar se informa que cancelar con menos de 24 h o faltar se abona.
- [ ] Quien elige horario sin sesión lo conserva después de ingresar.
- [ ] Una cuenta con dos hijos elige para quién es el turno, y "Mis turnos" los distingue.
- [ ] Si el horario se ocupa mientras completa, lo sabe enseguida y sigue eligiendo en el mismo día.
- [ ] Fuera del plazo de cancelación ve cómo escribirle a la profesional, no un botón que falla.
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
| E4.7-04 | SPF, DKIM y DMARC del dominio. **Bloqueado:** el centro no tiene dominio | S |
| E4.7-05 | Botón de WhatsApp con el turno ya escrito: el paciente en W4 y W6, la profesional en P3 y al aceptar. Mensaje y enlace ✅ | S |

- [ ] Con el servidor de correo caído, la reserva funciona y el correo sale al volver.
- [ ] Cada turno recibe un solo recordatorio, aunque el cron corra dos veces o en dos servidores.
- [ ] Si el sistema estuvo caído tres horas, los recordatorios de ese lapso salen al volver (D-07).
- [ ] Un turno cancelado o sin aceptar no recibe recordatorio.
- [ ] Una reserva web avisa a la profesional al crearse, y al paciente cuando se acepta o se rechaza.
- [ ] El mensaje de WhatsApp no menciona la especialidad, la sala ni el motivo de derivación. Los nombres de las salas son los de las áreas: tampoco van en el asunto del correo ni en el calendario.
- [ ] Al aceptar una solicitud se ofrece avisarle al paciente por WhatsApp. Sin dominio propio, es el único aviso que le llega fuera de la app.
- [ ] Crear una serie manda un correo, no doce.
- [ ] Si cancela el paciente, se avisa también a la profesional.
- [ ] Reprogramar manda un solo correo, con el horario anterior y el nuevo.
- [ ] El **asunto no menciona la especialidad**: se lee en la pantalla bloqueada. "Tu turno del martes 15 a las 14:00".
- [ ] Los correos se leen bien en Gmail y en Outlook, también sin imágenes.

### E4.8 · Panel

*Al terminar: ADMIN ve todo el centro en una pantalla.*

| ID | Historia | Pantalla | Tamaño |
|---|---|---|---|
| E4.8-01 | Veo los indicadores y los turnos de hoy | A1 | M |
| E4.8-02 | Veo qué salas están ocupadas ahora | A1 | S |
| E4.8-03 | Veo las agendas de todas las profesionales | A2 | L |
| E4.8-04 | Busco, creo y modifico turnos | A3 | M |
| E4.8-05 | Gestiono pacientes y veo su historial | A4 | M |
| E4.8-06 | Estadísticas. **Fuera del MVP** (D-09) | A8 | M |

- [ ] Los turnos por especialidad suman el total del día.
- [ ] "Hoy" es el día del centro: a las 22:00 no aparecen los turnos de mañana.
- [ ] Un turno reservado en la web aparece en menos de 60 segundos sin recargar.
- [ ] Los filtros quedan en la dirección: se puede compartir o recargar sin perderlos.
- [ ] El dashboard responde en menos de 500 ms con un año de turnos cargados.
- [ ] Una profesional que no es ADMIN no accede a ningún endpoint de `/admin`.
- [ ] Los choques de turnos fijos, las solicitudes sin responder y los correos fallidos aparecen en "Para revisar".
- [ ] Se puede ver qué pacientes deben una sesión por falta o cancelación tardía.

---

## Casos clave de prueba

Los seis obligatorios del documento técnico. El MVP no se da por terminado sin estos en verde.

| # | Caso | Nivel | Estado |
|---|---|---|---|
| 1 | La profesional agenda un fijo y ese horario desaparece de la web | Integración + E2E | ⬜ E4.5 |
| 2 | Un paciente reserva por la web, aparece pendiente en `/pro` y en `/admin`, y la profesional lo acepta | E2E | ⬜ E4.8 |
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
| E7-04 ⬜ | Revisión a los 30 días: ausentes, cancelaciones, solicitudes vencidas, proporción de reservas web |

---

## Después del MVP

Fuera de alcance hoy. El orden es una propuesta según lo que aportaría al centro.

1. **WhatsApp automático** para confirmaciones y recordatorios. Hoy alcanza con el botón (D-15). Necesita un número dedicado y la API de WhatsApp Business, que tiene costo. `NotificationChannel` ya lo contempla.
2. **Lista de espera** para cubrir cancelaciones.
3. **Notificaciones push** en la PWA.
4. **Estadísticas y reportes** de asistencia, ocupación y cancelaciones (E4.8-06).
5. **Google Calendar** de la profesional.
6. **Pagos online** de sesiones virtuales y primeras entrevistas, con un apartado por profesional. El centro confirmó interés. `chargeReason` ya registra lo que se debe.
7. **App nativa** con React Native y Expo, sobre la misma API.
8. **Historia clínica.** Solo con un diseño propio de seguridad y cumplimiento (Ley 26.529).
