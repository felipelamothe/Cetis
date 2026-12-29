# Pantallas y design tokens

Especificación funcional y visual relevada de los dos PDF de bocetos:

- **"Cetis – Boceto de la app.pdf"**: W1 a W4 (pacientes) y A1 (administración).
- **"Cetis – Boceto de la app-selection.pdf"**: P1 a P3 (profesionales).

Cada pantalla tiene un código (W, P o A) que usan el [backlog](backlog.md) y las pantallas pendientes de la web. Las que no estaban en los bocetos se diseñaron después, a partir del documento técnico, en el [lienzo de pantallas](https://claude.ai/artifact/Via47LukVMbvh5UWWse9V8).

Los dos PDF ya están **corregidos** (diciembre de 2026): resuelven las [inconsistencias](#8-inconsistencias-de-los-bocetos-y-cómo-se-resuelven) y suman seis pantallas que faltaban: el paso 3 de la reserva, la agenda en feriado, el resultado al guardar una serie, la asistencia marcada, la confirmación de "Dejar de repetir" y el detalle de un turno en A1. Están en los archivos del proyecto, no en el repositorio, como "… (corregido).pdf". Si un PDF y este documento difieren, vale este documento.

> Los bocetos originales son anteriores a las [respuestas del centro](backlog.md#decisiones-cerradas). Los textos y comportamientos de este documento ya las incluyen. Los datos de ejemplo de las tablas (Sala 2, cantidad de profesionales) siguen siendo los del boceto original.

## Índice

1. [Design tokens](#1-design-tokens)
2. [Accesibilidad y guía de UX](#2-accesibilidad-y-guía-de-ux)
3. [Textos](#3-textos)
4. [Web de pacientes (W)](#4-web-de-pacientes)
5. [PWA de profesionales (P)](#5-pwa-de-profesionales)
6. [Panel de administración (A)](#6-panel-de-administración)
7. [Contratos clave entre UI y API](#7-contratos-clave-entre-ui-y-api)
8. [Inconsistencias de los bocetos y cómo se resuelven](#8-inconsistencias-de-los-bocetos-y-cómo-se-resuelven)

---

## 1. Design tokens

Implementados en `apps/web/app/globals.css`. Los de marca vienen del documento técnico. Los de estado se midieron sobre los bocetos, que son imágenes comprimidas: pueden diferir en una o dos unidades del original.

### Color

El contraste se calcula con la fórmula de WCAG 2. AA exige 4,5:1 en texto normal, 3:1 en texto grande (24 px, o 18,66 px en negrita) y 3:1 en bordes que delimitan un control.

| Token | Hex | Uso | Contraste |
|---|---|---|---|
| `coral` | `#F4505A` | Encabezados, barras de progreso, borde de paciente fijo | Blanco encima: **3,4:1**, solo texto grande |
| `coral-logo` | `#FF4B56` | Fondo del isotipo | Blanco encima: 3,3:1 |
| `coral-strong` | `#C7303C` | Botones con texto blanco, horario elegido, ítem activo | Blanco encima: 5,4:1 |
| `coral-dark` | `#A8242F` | Texto de acento, hover de botones, foco | Sobre `bg`: 6,7:1 |
| `coral-soft` | `#FDE3E2` | Avatares, chips, ítem activo del menú, sala ocupada | Con `coral-dark`: 5,8:1 |
| `coral-wash` | `#FEF0F0` | Tarjeta seleccionada | — |
| `ink` | `#2B1E20` | Texto principal | Sobre `bg`: 15,2:1 |
| `muted` | `#6E5558` | Texto secundario | Sobre `bg`: 6,4:1 |
| `bg` | `#FFF7F6` | Fondo de pacientes y `/pro` | — |
| `bg-admin` | `#FAF4F4` | Fondo del panel | — |
| `surface` | `#FFFFFF` | Tarjetas | — |
| `line` | `#F6DCDD` | Bordes decorativos | 1,3:1, no alcanza para delimitar un control |
| `line-strong` | `#B98286` | Bordes de campos, botones secundarios y "Libre · Agendar" | Sobre `bg`: 3,0:1 |

`coral-soft`, `coral-wash`, `bg-admin` y `line-strong` no están en el documento técnico. Los tres primeros salen de los bocetos. `line-strong` se agregó porque el borde punteado de "Libre · Agendar" tiene 1,5:1 en el boceto, y es el control principal de la agenda.

### Isotipo

El de los bocetos: persona, corazón, globo de diálogo y mano en un solo trazo blanco sobre `coral-logo`. El SVG es `apps/web/public/icons/isotipo.svg`, calcado de los PDF. De ahí salen los PNG de esa carpeta y `app/icon.png`. `icon-maskable-512` y `apple-touch-icon` llevan el fondo hasta el borde, porque el celular recorta las esquinas.

### Estados

| Estado | Fondo | Texto | Contraste | También se usa en |
|---|---|---|---|---|
| Confirmado | `success-soft` `#E5F5EB` | `success` `#1A623D` | 6,5:1 | "Vino", sala libre, aviso de recordatorio |
| Atendido | `info-soft` `#E2F0FD` | `info` `#205CA4` | 5,8:1 | Enlace para llamar |
| Pendiente | `warning-soft` `#FFF0D7` | `warning` `#844502` | 6,6:1 | KPI de ausentes |
| Ausente | `neutral-soft` `#EEE5E6` | `neutral` `#58484B` | 7,0:1 | "No vino", horario ocupado |
| Cancelado | `coral-soft` `#FDE3E2` | `coral-dark` `#A8242F` | 5,8:1 | KPI de cancelados |

`web-booking` `#81B0E6` es el borde de los turnos reservados por la web. Tiene 2,3:1 sobre blanco, y alcanza porque el texto "Reservó por la web" dice lo mismo. Ningún estado se comunica solo con color.

### Tipografía

**Baloo 2** para la marca y los títulos sobre coral. **Nunito** para todo lo demás, incluidos los títulos sobre fondo claro. Se sirven desde el propio sitio (Fontsource), sin pedidos a Google.

| Uso | Pacientes y admin | `/pro` |
|---|---|---|
| Título sobre coral | Baloo 2 · 30 px · 700 | Baloo 2 · 28 px · 700 |
| Título de pantalla | Nunito · 24 px · 800 | Nunito · 24 px · 800 |
| Título de sección | Nunito · 20 px · 800 | Nunito · 18 px · 800 |
| Nombre en tarjeta | Nunito · 16 px · 800 | Nunito · 20 px · 800 |
| Texto | Nunito · 16 px · 400 | Nunito · 18 px · 400 |
| Secundario | Nunito · 14 px · 400 | Nunito · **16 px** · 600 |
| Botón | Nunito · 16 px · 800 | Nunito · 18 px · 800 |

### Forma y tamaño

| Token | Valor | Uso |
|---|---|---|
| `radius-control` | 14 px | Botones, campos, chips grandes |
| `radius-card` | 18 px | Tarjetas |
| `radius-sheet` | 28 px | Encabezado coral, hoja de confirmación |
| `spacing-touch` | 44 px | Alto mínimo de un control |
| `spacing-touch-pro` | 52 px | Alto mínimo en `/pro` |

---

## 2. Accesibilidad y guía de UX

### Para todas las pantallas

- Contraste AA. Sobre coral va solo texto blanco grande. El texto chico sobre coral de los bocetos ("Hola, Lucía", "Te enviamos la confirmación…") sube a 24 px, o a 19 px en negrita.
- `<button>` para acciones, `<a>` para navegar. Los campos llevan `<label>` visible: el texto de ejemplo no lo reemplaza.
- Foco visible en coral oscuro; blanco sobre fondos coral (`.on-coral`).
- El zoom del navegador no se bloquea. Con letra al 200 % no se pierde contenido.
- Los resultados se anuncian con `role="status"` y los errores con `role="alert"`.
- Cuatro estados en toda pantalla con datos: cargando, vacío, error con reintento y con datos.
- Se respeta `prefers-reduced-motion`.

### Además, en `/pro`

La usan personas grandes y poco técnicas, en el celular y entre sesión y sesión.

- Letra de 16 a 24 px. **Nada por debajo de 16**, ni siquiera lo secundario.
- Botones de 52 px o más. Las dos respuestas de asistencia, 88 px. Separación mínima de 12 px.
- Una acción principal por pantalla, abajo, al alcance del pulgar.
- Casi nada para tipear. Los pacientes se eligen de una lista.
- Confirmaciones en palabras: "Turno guardado". Nunca solo un ícono.
- Las acciones destructivas van separadas, abajo, y confirman repitiendo qué va a pasar.
- "Cancelar solo esta semana" y "Dejar de repetir" nunca se parecen en aspecto ni en texto.

---

## 3. Textos

Español rioplatense, de vos, cálido y corto. La persona lee qué pasó y qué puede hacer.

| Situación | Texto |
|---|---|
| Botones de reserva | Paso 2: "Continuar". Paso 3: "Enviar solicitud" |
| Reserva web enviada | "¡Solicitud enviada! Te avisamos cuando la profesional la confirme." |
| Reserva aceptada, para el paciente | "Tu turno está confirmado." |
| Solicitud vencida, para el paciente | "La profesional no llegó a confirmar este turno, así que se canceló. No tenés que abonar nada. Elegí otro horario." |
| WhatsApp | "Tu turno en Cetis: Martes 5 de enero a las 14:00 hs, con Lic. Martina Sosa. Presencial." |
| Reserva rechazada, para el paciente | "La profesional no puede tomar este turno. Elegí otro horario." |
| Antes de enviar una reserva | "Si cancelás con menos de 24 hs o no venís, la sesión se abona." |
| Fuera de las edades que atiende | "Esta profesional no atiende pacientes de esa edad." |
| Éxito en `/pro` | "Turno guardado" |
| Horario tomado (409) | "Ese horario acaba de ser reservado. Elegí otro." |
| Cancelación tardía (R5) | "Falta poco para el turno y la sesión se abona igual. Para cancelarlo, contactá a la profesional." |
| Serie con fechas ocupadas | "Se agendaron 11 de 12 fechas. El martes 2/2 ya estaba ocupado." |
| Sin conexión | "No pudimos conectarnos. Revisá tu conexión a internet." |
| Sin horarios | "No hay horarios libres esta semana. Probá con la siguiente." |
| Sin turnos próximos | "Todavía no tenés turnos. Reservá el primero." |

Formatos: "Martes 15 de diciembre", "14:00 hs", "15:00 a 15:50 hs", "Todos los martes a las 15:00". Los nombres de pacientes se muestran con inicial del apellido ("Felipe G.") en agendas y listados; el apellido completo aparece en la ficha.

---

## 4. Web de pacientes

Mobile-first. Barra inferior fija: **Inicio · Mis turnos · Equipo · Talleres · Perfil**.

### W1 · Inicio — `/`

- **Encabezado coral** con esquinas inferiores redondeadas: isotipo y "Cetis"; "Hola, Lucía" si hay sesión; título **"¿Con quién querés atenderte?"**.
- **Buscador** superpuesto al borde del encabezado: "Buscar profesional o especialidad". Sin distinguir tildes ni mayúsculas.
- **Especialidades**, grilla de dos columnas con enlace "Ver todas". Cada tarjeta: ícono con su color, nombre y cantidad.

  | Especialidad | Ícono | Color | En el boceto |
  |---|---|---|---|
  | Psicología | Corazón | Coral | 6 profesionales |
  | Terapia ocupacional | Mano | Ámbar | 4 profesionales |
  | Fonoaudiología | Globo de diálogo | Azul | 3 profesionales |
  | Psicopedagogía | Libro | Verde | 3 profesionales |
  | Musicoterapia | Nota musical | Coral claro | No figura |
  | Rehabilitación visual | Ojo | Gris | No figura |

- **Tu próximo turno**, solo con sesión y si existe: bloque con día, número y mes; profesional; "T. Ocupacional · 10:00 hs · Sala 2"; estado. Toca y abre el detalle. Con varios pacientes a cargo, dice para quién es. Debajo, **Reprogramar** (como en W6: un pendiente no lo ofrece, y fuera de plazo pasa a "No puedo ir") y **Cómo llegar**, que abre el mapa con la dirección del centro. En sesiones virtuales no aparece "Cómo llegar".

**Datos:** `GET /specialties` · `GET /me/appointments?scope=upcoming`

### W2 · Perfil profesional — `/profesionales/[id]`

- Encabezado coral con volver y "Perfil profesional".
- Tarjeta con foto o iniciales, "Lic. Alejandra Gonzalez", especialidad y chips: **Presencial**, **Virtual**, **Sesión de 45 min**, las edades que atiende ("De 0 a 3 años", "Solo adultos") y **Obra social** si trabaja con alguna, con el detalle más abajo.
- Tres datos: **Lun–Jue** (días de atención), **9 a 17** (horario), **Sala 2** (ubicación).
- **Sobre mí** (`bio`).
- **Información para pacientes** (`infoForPatients` + política de cancelación + dirección del centro).
- Barra inferior fija: "Próximo disponible · Jue 17 dic · 10:00" y botón **Ver horarios**.
- Enlace **Es mi primera vez**: abre W3 para una primera entrevista, virtual salvo que se elija otra cosa.

Detalles: si los días no son consecutivos, se listan ("Lun, mié y vie"). Si los horarios varían según el día, dice "Según el día" y se detalla en W3. Sin disponibilidad dentro de R3, la barra dice "Sin horarios disponibles por ahora" y ofrece ver otras profesionales de la especialidad.

**Datos:** `GET /professionals/:id`

### W3 · Elegí fecha y horario — `/reservar/[professionalId]`

- Volver, **"Paso 2 de 3"**, título **"Elegí fecha y horario"** y barra de progreso.
- Tarjeta con la profesional: "Terapia ocupacional · 45 min · Presencial".
- Mes y flechas de semana anterior y siguiente. Cinco días por fila; el elegido, en coral fuerte.
- **Horarios disponibles**, grilla de tres columnas: disponible (blanco con borde), elegido (coral fuerte), ocupado (gris, tachado y deshabilitado). Leyenda debajo.
- Barra inferior fija: "Turno elegido: **Jueves 17 de diciembre · 10:00 hs**" y botón **Continuar**.

Comportamiento:

- Abre en la semana del próximo horario disponible, no en la actual si está completa.
- Un sábado se muestra solo si la profesional atiende ese día.
- Los horarios son un `radiogroup`: se recorren con flechas y anuncian "10:00, disponible".
- Sin sesión, al continuar va a `/login` y vuelve con el horario elegido.
- Con **409** al enviar, avisa, vuelve al paso 2 con los horarios actualizados y conserva el día.
- El paso 3 avisa la política de cancelación y que falta la confirmación de la profesional.
- Si al paciente le faltan datos (R17), se piden ahí mismo sin perder el horario elegido.
- Los días sin horarios se ven en gris y no se pueden elegir.
- En el paso 3, un paciente fuera de las edades que atiende la profesional (R16) aparece deshabilitado y con el motivo. "Otra persona a mi cargo" agrega un paciente.

**Los tres pasos.** 1: especialidad y profesional (W1, W5, W2). 2: fecha y horario (W3). 3: **¿Para quién es el turno?**, con el paciente, la modalidad si hay más de una, el resumen y el botón **Enviar solicitud**. El boceto pone "Confirmar reserva" en el paso 2; se reemplaza por "Continuar" (D-01).

**Datos:** `GET /professionals/:id/availability` · `GET /me/patients` · `POST /me/appointments`

### W4 · Solicitud enviada — `/reservar/confirmado/[id]`

- Fondo coral con tilde, **"¡Solicitud enviada!"** y "Te avisamos cuando la profesional la confirme." El boceto dice "¡Turno reservado!": ese texto queda para cuando la acepta. La misma ruta muestra el estado actual.
- Tarjeta: profesional y especialidad; **Fecha**, **Horario** ("10:00 a 10:45 hs"), **Para** quién es, **Modalidad** y **Lugar**, con la sala y la dirección del centro; aviso verde "Te recordaremos el turno 24 hs antes" y el plazo con día y hora: "Cancelás sin cargo hasta el miércoles 16 a las 10:00."
- **Enviarme el turno por WhatsApp**: abre WhatsApp con el turno escrito (E4.7-05). Si está pendiente, el texto lo aclara.
- **Cómo llegar**, solo si es presencial.
- **Agregar al calendario** (solo si está confirmado), **Volver al inicio** y, como enlace, **Cancelar o reprogramar**.

Detalles: "Agregar al calendario" descarga un `.ics` con hora en UTC. El título es "Turno en Cetis", sin la especialidad: los calendarios suelen estar compartidos. El aviso de recordatorio no aparece si faltan menos de 24 h. En sesiones virtuales no hay sala.

**Datos:** `GET /me/appointments/:id`

### Diseñadas después del boceto (W5 a W10)

Dibujadas en el [lienzo de pantallas](https://claude.ai/artifact/Via47LukVMbvh5UWWse9V8), página "Pacientes". Es privado: lo ve quien tenga acceso. Lo que define cada una está acá.

#### W5 · Profesionales de una especialidad — `/especialidades/[slug]`

- Encabezado coral con volver y el nombre de la especialidad. Debajo, su descripción.
- **¿Para quién es?**, solo con sesión: un botón por paciente a cargo, con la edad, y "Todos". Sin sesión no aparece.
- Tarjeta por profesional: iniciales o foto, nombre, chips (modalidades, edades, "Obra social"), próximo disponible y **Ver perfil**.
- Quien no atiende la edad elegida va al final, en gris y con el motivo: "No atiende a los 2 años de Olivia." No se oculta.
- Vacío: "Todavía no hay profesionales publicadas en esta especialidad."

#### W6 · Mis turnos — `/mis-turnos`

- Pestañas **Próximos** y **Anteriores**. Filtro por paciente si hay más de uno.
- Tarjeta: día en un bloque ("Hoy" si corresponde), paciente, estado, profesional, especialidad, hora y modalidad.
- Acciones: **Enviarme el turno por WhatsApp**, **Reprogramar** y **Cancelar**. Un pendiente no ofrece reprogramar y dice "Falta que la profesional lo confirme."
- **Un turno fijo no llena la lista.** Se muestran los dos próximos y una tarjeta "Felipe tiene turno fijo", con "Ver las próximas 10 fechas".
- **Cancelar** confirma con día, hora y profesional. Si es fijo aclara "Los demás martes siguen igual", y siempre dice si se abona.
- **Fuera de plazo** (R5), la tarjeta cambia esas acciones por "No puedo ir", que explica que la sesión se abona y abre WhatsApp con la profesional.
- **Anteriores** dice qué pasó: "No vino. La sesión se abona", "Lo canceló el centro. No se abona", o el texto de solicitud vencida con "Elegir otro horario".

#### W7 · Cuenta — `/login`, `/registro`, `/recuperar`, `/verificar`, `/restablecer`, `/invitacion`

- Sin barra inferior. "Cetis" arriba y una sola acción principal.
- Si viene de elegir horario, `/login` lo recuerda: "Tu horario sigue elegido: jueves 17 de diciembre, 10:00 hs."
- **Registro en dos pasos, con el correo en el medio:** 1, la cuenta y la casilla de términos sin marcar; después, "Revisá tu correo"; 2, los datos del paciente. Ni registrarse ni verificar abren sesión: el enlace lleva a `/login`, con "Tu correo ya está confirmado. Ingresá para seguir.", y de ahí al paso 2.
- "Revisá tu correo" aclara que el horario **todavía no está reservado**. El enlace puede abrirse en otro navegador: el horario elegido tiene que viajar en él.
- Paso 2: "Para mí" o "Alguien a mi cargo". Al cargar un nacimiento de menor aparece **Adulto referente** en lugar del teléfono. Los errores van debajo de cada campo.
- `/recuperar` responde lo mismo exista o no la cuenta.
- `/restablecer` e `/invitacion` comparten pantalla: una contraseña, "Mostrar la contraseña" y entrar.

#### W8 · Perfil — `/perfil`

- Cuenta con su correo verificado o no; **Pacientes a cargo**, con "Editar", "Agregar paciente" y aviso si faltan datos para reservar (R17); datos, contraseña, privacidad y **Cerrar sesión**.
- Al editar un paciente se cambian obra social, adulto referente y teléfono. Nombre, nacimiento y DNI se corrigen en el centro.

#### W9 · Equipo — `/equipo`

- Buscador, "¿Para quién es?" y especialidad. Las tarjetas son las de W5, con la especialidad.
- Con un paciente elegido, dos grupos: "Atienden a Felipe" y, al final y en texto, "No atienden su edad".
- Sin sesión, en lugar del paciente se elige la edad.

#### W10 · Talleres y cursos — `/talleres` ✅

Ya implementada (E4.6-08). La pantalla actual es la referencia.

---

## 5. PWA de profesionales

Celular, letra grande. Barra inferior fija: **Agenda · Pacientes · Bloquear**.

### P1 · Mi agenda — `/pro`

- Encabezado coral con isotipo y "Mi agenda". Selector de día: flecha anterior, **"Martes"** y "15 de diciembre", flecha siguiente. Arriba a la derecha, botón **Hoy**.
- Resumen: "6 pacientes · 3 horarios libres".
- Una fila por horario, con la hora a la izquierda y una tarjeta:

  | Tipo | Borde | Contenido |
  |---|---|---|
  | Paciente fijo | Coral | **Tomás R.** · ícono de repetición · "Fijo · todos los martes" |
  | Reservado por la web | Azul | **Julia S.** · "Reservó por la web" |
  | Pendiente | Azul punteado | **Julia S.** · chip "Pendiente" · "Tocá para responder" |
  | Fijo en feriado | Coral punteado | **Tomás R.** · "Feriado: a confirmar con el paciente" |
  | Turno único | `line-strong` | **Nombre** · "Turno único" |
  | Libre | Punteado | **+ Libre · Agendar** |
  | Bloqueado | Sin borde, fondo gris | "Bloqueado · Reunión de equipo" |

- Arriba de la lista, si hay solicitudes sin responder de cualquier día: "**2 solicitudes nuevas**", que abre P8.
- Un turno con asistencia marcada suma "Vino" o "No vino" a la derecha.

Comportamiento:

- Tocar un turno abre P3. Tocar un libre abre P2 con ese horario.
- Deslizar cambia de día, pero las flechas siempre están: el gesto solo no se descubre.
- Los cancelados no se muestran y su horario vuelve a figurar libre.
- Hoy, la lista se posiciona en el turno actual.
- Día feriado: cinta con el nombre del feriado y cuántos turnos fijos faltan confirmar ("Feriado: Inmaculada Concepción · 2 turnos fijos para confirmar"). No impide agendar.
- Día sin atención: "Los viernes no atendés" y botón "Agendar igual".
- Junto a "Hoy", acceso a la vista semanal (P6). Falta dibujarlo.

**Datos:** `GET /pro/agenda?date=`, se refresca al volver a la app y cada 60 s.

### P2 · Agendar paciente — `/pro/agendar?start=`

- Volver y "Agendar paciente". Tarjeta coral suave: "**Martes 15 de diciembre** · 15:00 a 15:50 hs".
- **"¿Qué paciente?"** con buscador "Escribí el nombre".
- Lista con iniciales, nombre y una línea de contexto. La elegida se marca con borde coral, fondo suave y tilde.

  | Ejemplo | Contexto | De dónde sale |
  |---|---|---|
  | **FG** Felipe G. | "8 años · viene los martes" | Edad y serie activa |
  | **FD** Francisca D. | "11 años · última sesión 24/11" | Último turno `ATTENDED` |
  | **FL** Facundo L. | "14 años · paciente nuevo" | Sin turnos anteriores |

- **+ Paciente nuevo**, con borde punteado.
- **"¿Se repite?"**: No, Cada semana o Cada 15 días. Debajo, en palabras, "Todos los martes a las 15:00" y hasta cuándo: "Se agendan 12 fechas, hasta el 2 de marzo. Después sigue solo, hasta que lo termines." El boceto trae un interruptor con dos opciones; el centro también trabaja quincenal.
- **Duración**, con la habitual ya elegida. Se puede cambiar para ese paciente.
- Botón fijo abajo: **✓ Guardar turno**.

Comportamiento:

- El orden sugiere primero a quienes suelen venir ese día. Buscar ignora tildes.
- "¿Se repite?" arranca en No. Sin fecha de nacimiento, se omite la edad.
- "Guardar turno" se habilita al elegir paciente.
- **Paciente nuevo**: nombre, apellido y un teléfono. Opcionales: fecha de nacimiento, y nombre y vínculo del responsable. Al guardar vuelve con el paciente elegido.
- Si el paciente elegido **ya tiene un turno ese día**, avisa debajo de su nombre ("Felipe ya tiene turno ese día, a las 14:00. Podés agendarlo igual.") y deja seguir. Es el mismo aviso que en A3.
- Con serie, si hubo fechas ocupadas o feriados a confirmar, se listan y hay que tocar "Entendido".
- Con 409: "Ese horario acaba de ser reservado" y vuelve a la agenda actualizada.

**Datos:** `GET /pro/patients?q=` · `POST /pro/patients` · `POST /pro/appointments`

### P3 · Turno — `/pro/turno/[id]`

- Volver y "Turno". Tarjeta: iniciales, nombre, "8 años", **"Martes 15 de diciembre · 14:00 hs"**, chip "Paciente fijo · todos los martes 14 hs" y enlace azul **"Llamar a Lucía, su mamá"** (`tel:`).
- **"¿Cómo fue la sesión?"** con dos botones grandes: **✓ Vino** (verde) y **✕ No vino** (gris).
- Separadas, abajo: **Cambiar día u horario**, **Cancelar solo esta semana** y, como enlace, **Dejar de repetir este turno**.

Comportamiento:

- El texto de llamada sale de `guardianName` y `guardianRelationship`, igual que en P4: "Llamar a Lucía, su mamá". Sin nombre cargado, "Llamar a la mamá", "al papá" o "al responsable". Sin responsable, "Llamar a Felipe".
- Si está pendiente, en lugar de la asistencia muestra **✓ Aceptar turno** y **Rechazar**, con el motivo de derivación y la obra social del paciente. Rechazar pide confirmación y un motivo opcional, que el paciente ve.
- Cancelar pregunta quién lo pidió: "¿Lo pidió el paciente?". Si fue el paciente y faltan menos de 24 h, avisa "La sesión se abona" y permite no cobrarla.
- Marcar "No vino" avisa "La sesión queda para abonar".
- Junto a la llamada, **Escribir por WhatsApp** con el mensaje ya redactado (E4.7-05).
- Antes del inicio (R10), en lugar de los botones dice "Vas a poder marcar la asistencia cuando empiece el turno".
- Marcada la asistencia, los dos botones se reemplazan por la respuesta ("Vino") con **Cambiar**, y debajo "Lo podés corregir hasta el final del día."
- En un turno único, los textos son "Cancelar turno" y no aparece "Dejar de repetir".
- **Cambiar día u horario** en un turno fijo pregunta primero: "¿Solo esta vez o de acá en adelante?".
- Confirmaciones:
  - "¿Cancelar el turno de Felipe del martes 15? Los demás martes siguen igual." → **Sí, cancelar este** / Volver
  - "Felipe no va a venir más los martes a las 14:00. El turno de hoy se mantiene y se cancelan los 11 siguientes." → **Sí, dejar de repetir** / Volver
- Si el paciente no tiene correo: "No tiene correo cargado: avisale por WhatsApp."

**Datos:** `GET /pro/appointments/:id` · `POST …/confirm` · `…/reject` · `…/attendance` · `…/cancel` · `…/reschedule` · `POST /pro/recurrences/:id/end`

### Diseñadas después del boceto (P4 a P8)

Dibujadas en el [lienzo de pantallas](https://claude.ai/artifact/Via47LukVMbvh5UWWse9V8), página "Profesionales".

#### P4 · Pacientes — `/pro/pacientes`

- Buscador, **Paciente nuevo** y dos grupos: **Vienen hoy**, por hora, y **Los demás**, por nombre. La fila es la de P2.
- **Ficha:** nombre completo y edad; **Llamar a Lucía, su mamá** y **Escribirle por WhatsApp**; **Agendar un turno**, que abre P2 con el paciente elegido; turno fijo y próximas fechas; y los datos, con el motivo de derivación (D-16) y "Corregir datos".

#### P5 · Bloquear — `/pro/bloquear`

- Tres opciones: **Un rato**, **Un día entero**, **Vacaciones**. Según cuál, pide día y horas, solo el día, o dos fechas.
- Motivo opcional, con "No pongas datos de pacientes."
- **Si hay turnos adentro**, una segunda pantalla los lista y pregunta qué hacer. La opción principal es **Bloquear y dejar los turnos**. Separada, **Bloquear y cancelar los 2 turnos**, que avisa que no se les cobra. Volver no bloquea nada.
- Abajo, "Lo que ya bloqueaste", con **Quitar**, y el acceso a **Mis horarios de atención** (P7).

#### P6 · Mi semana — `/pro/semana`

- Encabezado coral como P1, con flechas de semana y "Ver el día".
- Siete filas, de lunes a domingo: "6 pacientes · 3 horarios libres". Suman "1 solicitud" o los bloqueados si hay. Hoy va con borde coral. Los días sin atención, en gris, también se tocan: P1 permite agendar igual.

#### P7 · Mis horarios — `/pro/horarios`

- Una tarjeta por día con sus franjas. Cada una dice **Se ofrece en la web** o **Solo para mí**, con ícono y texto.
- Tocar una franja abre una hoja con desde, hasta, dónde se ve y, separado, "Dejar de atender en este horario".
- Debajo: atiende feriados, edades y WhatsApp para pacientes.
- Guardar no toca los turnos agendados. Si alguno queda afuera, se listan.
- **Cerrar sesión** está al final: `/pro` no tiene otro lugar para eso.
- Sin `canEditAvailability`, las franjas se ven sin lápiz ni "Agregar", con "Para cambiarlos, hablá con la administración."

#### P8 · Solicitudes — `/pro/solicitudes`

- Una tarjeta por solicitud, la más próxima primero: paciente, edad, fecha, hora, sesión o entrevista, y hasta cuándo se puede responder.
- **Aceptar turno** en un toque. En su lugar queda "Turno aceptado" con **Avisarle por WhatsApp**.
- **Rechazar** confirma, con un motivo opcional que la familia lee. **Ver datos** abre P3, donde está el motivo de derivación: en esta lista no se muestra.
- Aparte, **Feriados a confirmar**, con otras palabras: "Va a venir" y "No va a venir". Estos no vencen.
- Vacío: "No tenés solicitudes sin responder."

---

## 6. Panel de administración

Pensado para escritorio, usable en tablet: por debajo de 1024 px el menú lateral pasa a una fila superior.

Menú: **Dashboard · Agendas · Turnos · Pacientes · Profesionales · Especialidades · Salas · Talleres · Usuarios y permisos · Configuración · Auditoría**. Especialidades, Configuración y Auditoría no están en el boceto, pero el documento técnico las pide; Talleres lo pidió el centro. Estadísticas sí está en el boceto, pero queda para después del MVP (D-09). Lo usa solo ADMIN: en el centro no hay recepción. Si además atiende, el menú suma un acceso a su agenda (`/pro`).

### A1 · Dashboard — `/admin`

- **Encabezado:** "Martes 1 de diciembre", **"Buen día, Lucía"** (el boceto dice "Recepción", que en el centro no existe) y las acciones **Registrar paciente** (secundaria) y **+ Nuevo turno** (principal). El saludo cambia según la hora.
- **Cinco indicadores:**

  | Indicador | Boceto | Detalle debajo | Cómo se calcula |
  |---|---|---|---|
  | Turnos del día | 42 | "18 ya atendidos" | Turnos de hoy no cancelados; `ATTENDED` |
  | Próximos 7 días | 186 | "en 16 profesionales" | De mañana a 7 días, no cancelados; profesionales distintas |
  | Cancelados hoy | 3 | "2 reprogramados" (el boceto dice "reasignados") | Turnos **de hoy** cancelados; de esos, los que ya tienen nueva fecha (`rescheduledTo`) |
  | Ausentes hoy | 2 | "sin aviso previo" | Turnos de hoy `ABSENT` |
  | Ocupación | 78 % | Barra | Minutos con turno ÷ minutos ofrecidos hoy (horarios de atención menos bloqueos) |

- **Turnos de hoy**, con filtros por profesional, especialidad y estado. Columnas: hora, paciente, profesional, especialidad, sala y estado.

  | Hora | Paciente | Profesional | Especialidad | Sala | Estado |
  |---|---|---|---|---|---|
  | 09:00 | Tomás R. | Lic. Martina Sosa | Psicología | Sala 2 | Atendido |
  | 09:00 | Valentina G. | Lic. Diego Paz | Terapia ocupacional | Sala 1 | Ausente |
  | 10:00 | Benjamín L. | Lic. Martina Sosa | Psicología | Sala 2 | Confirmado |
  | 10:00 | Sofía M. | Lic. Ana Ríos | Fonoaudiología | Sala 3 | Cancelado |
  | 10:30 | Mateo F. | Lic. Diego Paz | Terapia ocupacional | Sala 1 | Confirmado |
  | 11:00 | Emma C. | Lic. Laura Vega | Psicopedagogía | Sala 4 | Pendiente |
  | 11:30 | Joaquín D. | Lic. Ana Ríos | Fonoaudiología | Sala 3 | Confirmado |

  Al tocar una fila se abre un panel lateral con el detalle y las acciones: confirmar o rechazar si está pendiente, marcar asistencia desde que empieza, reprogramar y cancelar. Los pendientes se destacan con la fila en ámbar. Las solicitudes web vencen 24 h antes (R14), así que hoy solo puede haber pendientes por feriado: las de otros días se ven en "Para revisar".
- **Turnos por especialidad:** barras horizontales. En el boceto, Psicología 16, Terapia ocupacional 11, Fonoaudiología 9 y Psicopedagogía 6, que suman los 42 del día. Escala desde cero, relativa a la mayor.
- **Salas ahora:** una tarjeta por sala. Ocupada, en coral suave con la especialidad ("Ocupada · TO"); libre, en verde, con la hora del próximo turno ("Libre hasta 11:00") o "Libre" si no hay más. Un turno marcado ausente libera la sala.
- **Para revisar**, solo si hay algo: solicitudes sin responder, fechas de turnos fijos que chocaron, correos que fallaron y turnos futuros de profesionales inactivas. No está en el boceto; sin este lugar, esos avisos no los ve nadie.

**Datos:** `GET /admin/dashboard?date=`, se refresca cada 60 s.

### Diseñadas después del boceto (A2 a A12)

Dibujadas en el [lienzo de pantallas](https://claude.ai/artifact/Via47LukVMbvh5UWWse9V8), página "Administración". Comparten la estructura de A1: título y acción principal arriba, filtros guardados en la URL y tabla. Lo corto se crea y edita en un **panel lateral** sobre la tabla; pacientes y profesionales tienen página propia.

#### A2 · Agendas — `/admin/agenda`

- **Día:** una columna por profesional que atiende, con las que no atienden nombradas abajo. **Semana:** una profesional, elegida en un desplegable.
- El fondo gris es fuera del horario de atención. Cada turno dice hora y tipo en palabras: fijo, por la web, turno único, pendiente, vino, no vino. Los colores son los de P1.
- Un hueco libre muestra "+ Nuevo turno" y abre A3 con profesional, día y hora. Con más de cinco columnas se desplaza a lo ancho.

#### A3 · Turnos — `/admin/turnos`

- Dos pestañas: **Turnos** y **Turnos fijos** (E4.5-06). La segunda avisa arriba las fechas que chocaron.
- La columna "A abonar" dice por qué: "Sí, faltó" o "Sí, canceló tarde". La fila abre el mismo panel que en A1.
- **Nuevo turno:** paciente, profesional, día, horarios, tipo, duración, sala y repetición. Si el paciente **ya tiene un turno ese día, avisa** y deja seguir. Si se repite, dice cuántas fechas se crean, hasta cuándo y cuáles no.
- "Usar otro horario" permite agendar fuera de la atención.

#### A4 · Pacientes — `/admin/pacientes`

- Tabla: edad, contacto, cuenta web, próximo turno y sesiones a abonar. Obra social, DNI y motivo, solo en la ficha.
- **Ficha:** contacto y datos a la izquierda; lo que debe, el turno fijo y el historial a la derecha.
- **Registrar:** si coincide el DNI, o el nombre y el nacimiento, avisa "Puede que ya esté cargado", dice en qué coincide y enlaza a esa ficha. "Registrar igual" sigue disponible.

#### A5 · Profesionales — `/admin/profesionales`

- Tabla con días, edades y estado. "Invitación enviada" suma **Reenviar**.
- **Ficha:** datos y grilla semanal. Cada franja dice "En la web" o "Solo agenda". Si un cambio deja turnos afuera, los nombra antes de guardar.
- **Desactivar** es una pantalla propia (R12): una fila por turno o serie, con "Pasar a…" o "Cancelar", y el resultado al lado ("Horario libre", "No atiende su edad"). El botón se habilita cuando no queda nada por resolver.

#### A6 · Especialidades — `/admin/especialidades`

- Tabla y panel lateral: nombre, descripción, sesión mínima y máxima, entrevista, activa. Si una profesional quedaría fuera del rango, lo dice con su nombre.

#### A7 · Salas — `/admin/salas`

- Una fila por sala, con el día en una línea de tiempo: ocupada, con la profesional, o libre. Una sala con turnos por delante no se desactiva.

#### A8 · Estadísticas — `/admin/estadisticas`

Fuera del MVP (D-09). No se diseñó, no figura en el menú y la ruta queda reservada.

#### A9 · Usuarios y permisos — `/admin/usuarios`

- Tabla: nombre y correo, rol, último ingreso, estado. **Invitar usuario** y **Reenviar**. En la fila propia, "No podés quitarte el rol" ocupa el lugar de la acción.

#### A10 · Configuración — `/admin/configuracion`

- Cada política con su efecto en palabras, que cambia con el valor: "Un paciente puede pedir turno hasta 48 horas antes." Agrupadas en reservas, cancelaciones y turnos fijos.
- Una combinación inválida explica por qué y qué valor sirve. A la derecha, los feriados.

#### A11 · Auditoría — `/admin/auditoria`

- Cuándo, quién, qué hizo y el cambio, con antes y después. Los nombres de campos y estados van en castellano. Si cambió el motivo de derivación, dice solo que cambió.

#### A12 · Talleres — `/admin/talleres`

- Tabla con estado: Borrador, Publicado o Terminado. El panel lateral tiene los campos de W10 y dos botones: **Guardar borrador** y **Publicar**.

---

## 7. Contratos clave entre UI y API

Esquemas completos en `packages/shared/src/schemas/`. Los instantes van en UTC; la web los muestra en `NEXT_PUBLIC_APP_TIMEZONE`.

### Especialidades — `GET /specialties`

```json
[
  {
    "id": "cm…",
    "name": "Psicología",
    "slug": "psicologia",
    "description": null,
    "professionalCount": 6
  }
]
```

### Horarios — `GET /professionals/:id/availability?from=2026-12-17&to=2026-12-17`

```json
{
  "professionalId": "cm…",
  "timezone": "America/Argentina/Buenos_Aires",
  "slots": [
    { "start": "2026-12-17T12:00:00Z", "end": "2026-12-17T12:50:00Z", "status": "FREE" },
    { "start": "2026-12-17T13:00:00Z", "end": "2026-12-17T13:50:00Z", "status": "TAKEN" }
  ]
}
```

### Agenda del día — `GET /pro/agenda?date=2026-12-15`

```json
{
  "date": "2026-12-15",
  "holidayName": null,
  "slots": [
    {
      "start": "2026-12-15T12:00:00Z",
      "end": "2026-12-15T12:50:00Z",
      "free": false,
      "appointment": {
        "id": "cm…",
        "patientName": "Tomás R.",
        "kind": "SESSION",
        "modality": "IN_PERSON",
        "status": "CONFIRMED",
        "source": "RECURRING",
        "recurrenceLabel": "Todos los martes"
      },
      "blockReason": null
    },
    {
      "start": "2026-12-15T13:00:00Z",
      "end": "2026-12-15T13:50:00Z",
      "free": false,
      "appointment": null,
      "blockReason": "Reunión de equipo"
    },
    { "start": "2026-12-15T14:00:00Z", "end": "2026-12-15T14:50:00Z", "free": true }
  ],
  "summary": { "booked": 1, "pending": 0, "free": 1 }
}
```

El backend arma la lista y la pantalla solo la dibuja. Suma a lo previsto en el documento técnico `holidayName`, `blockReason` y `appointment: null`, para poder mostrar feriados y bloqueos.

### Agendar — `POST /pro/appointments`

```json
{ "patientId": "cm…", "startsAt": "2027-01-05T14:00:00-03:00", "repeat": "WEEKLY" }
```

Con `repeat` en `WEEKLY` o `BIWEEKLY`, responde 201 con el resultado de la serie:

```json
{
  "recurringId": "cm…",
  "requested": 12,
  "created": 11,
  "toConfirm": ["2027-02-09"],
  "skipped": [{ "date": "2027-02-02", "reason": "TAKEN" }]
}
```

En pantalla: "Se agendaron 11 de 12 fechas. El martes 2/2 ya estaba ocupado. El martes 9/2 es feriado: confirmalo con el paciente." Si la profesional no atiende feriados, esa fecha va en `skipped` con `HOLIDAY`.

### Lo que piden las pantallas nuevas y la API todavía no prevé

| Pantalla | Falta |
|---|---|
| W1, W4 | La dirección del centro, para mostrarla y para "Cómo llegar". Falta que la pase el centro |
| P2 | Saber si el paciente ya tiene un turno ese día, como en A3 |
| P4 | `GET` y `PATCH /pro/patients/:id`, para la ficha y "Corregir datos" |
| P5 | Que `POST /pro/exceptions` devuelva los turnos que quedan adentro, y poder cancelarlos en el mismo pedido |
| P7 | Editar el perfil propio: feriados, edades y WhatsApp. Hoy solo está `PUT /pro/availability-rules` |
| W7 | Conservar el horario elegido al volver desde el correo de verificación. Reenviarlo ya funciona: es repetir `POST /auth/register` |
| W8 | Editar la cuenta y cambiar la contraseña con sesión. `PATCH /me/patients/:id` tiene que incluir la obra social |
| A3 | Saber si el paciente ya tiene un turno ese día, y simular una serie antes de guardarla |
| A5 | Que `POST /admin/professionals/:id/deactivate` reciba qué hacer con cada turno |

### Qué hace la pantalla con cada error

| `code` | Pantalla |
|---|---|
| `SLOT_TAKEN`, `SLOT_UNAVAILABLE` | Avisa, refresca horarios y conserva el día |
| `PATIENT_OVERLAP` | Avisa y enlaza al turno que choca |
| `LEAD_TIME_TOO_SHORT`, `BEYOND_HORIZON` | Avisa y refresca: pasó el tiempo con la pantalla abierta |
| `PATIENT_DATA_INCOMPLETE` | Pide los campos de `details` y conserva el horario |
| `PATIENT_AGE_NOT_ACCEPTED` | Avisa y ofrece otras profesionales de la especialidad |
| `MAX_UPCOMING_REACHED`, `CANCELLATION_WINDOW_CLOSED` | Ofrece escribirle a la profesional por WhatsApp |
| `ATTENDANCE_TOO_EARLY`, `INVALID_TRANSITION` | Avisa y recarga el turno |
| `VALIDATION_ERROR` | Marca cada campo de `details` |
| `UNAUTHENTICATED` | Renueva la sesión una vez; si falla, va a `/login` y después vuelve |
| `RATE_LIMITED`, `INTERNAL`, `NETWORK` | Avisa y permite reintentar sin perder lo cargado |

---

## 8. Inconsistencias de los bocetos y cómo se resuelven

Los datos de ejemplo de los bocetos originales se contradecían en algunos puntos. Todo lo de esta tabla ya está resuelto en los PDF corregidos.

| En el boceto | Problema | Resolución |
|---|---|---|
| W1, W3, W4: "Jueves 4 de diciembre", semana Lun 1 a Vie 5, "Diciembre 2026" | En 2026 el 4 de diciembre es **viernes**; esa semana corresponde a 2025. Las pantallas de `/pro` y administración sí usan el calendario de 2026 | Ejemplos con fechas reales de 2026 |
| P1 a P3: agenda del martes 8 de diciembre | Es **feriado nacional** (Inmaculada Concepción) | Ejemplos con el martes 15. Se atiende según la profesional (D-03) |
| "Lic. Alejandra Gonzalez" y "Gonzales", con iniciales **MS** | El nombre varía y las iniciales son de Martina Sosa | "Gonzalez", iniciales AG |
| W3: "Psicología"; W2 y W4: "Terapista Ocupacional" | Especialidades distintas para la misma persona | Terapia ocupacional |
| W2: atiende "Lun–Jue, 9 a 17"; W3: ofrece viernes, 17:00 y 18:00 | Horarios fuera de su atención | El último es a las 16:00 |
| W3: "Confirmar reserva" en el paso 2 de 3 | Falta el paso 3 | Paso 2: "Continuar". El 3 elige paciente, muestra el resumen y envía la solicitud (D-01) |
| W2: "Cancelación **sin cargo** hasta 24 hs antes" | Correcto: el centro confirmó que después se abona (D-08) | "Cancelación sin cargo hasta 24 hs antes. Después, la sesión se abona" |
| W1: campana · W2: corazón | No hay notificaciones en la app ni favoritos en el alcance | No se incluyen en el MVP |
| Todas: Sala 1 a Sala 4 y cuatro especialidades | El centro tiene cinco salas, con nombre de área, y seis especialidades | Los datos reales están en el seed |
| A1: "Sala 3 · Libre hasta 11:00" | En la tabla, el próximo turno de la Sala 3 es 11:30 | "Libre hasta 11:30" |
| W2 a W4: sesión de 50 min | Terapia ocupacional trabaja con sesiones de 45 (D-04) | 45 min; el turno va de 10:00 a 10:45 |
| W2: "Sobre mí" habla de ansiedad y vínculos familiares | Es un texto de psicología | Texto provisorio de terapia ocupacional; el real lo escribe cada profesional |
| W2: la foto tapa el título "Perfil profesional" | Error de maquetado | Foto más chica |
| P1: barras de desplazamiento del navegador a la vista | Error de captura | Se quitaron |
| P1 y P2: a Felipe G., que viene a las 14:00, se lo agenda también a las 15:00 | Podía ser un error y nada lo avisaba | Aviso de turno el mismo día |
| A1: "en 16 profesionales" y "18 ya atendidos" a las 10:35 | El centro tiene 14 profesionales; con cinco salas, 18 a esa hora no entran | "en 14 profesionales" y "12 ya atendidos" |
