# Guía de estilo de Farallones: «Cartel y sello»

Esta guía explica cómo se ve y cómo se comporta la app, para que una pantalla
nueva o un flujo futuro se sienta parte del mismo producto. Si una regla de
aquí choca con el código, gana la guía y se corrige el código.

Referencia visual: el lienzo «Farallones · Replanteo de interfaz»
(https://claude.ai/artifact/A4gedVvKASSomt6kY7ogXg). Los archivos fuente están
en `design/replanteo-ui/`, junto a los repos.

## 1. La idea

Cada salida se anuncia como un **cartel**. Cuando una persona se inscribe, su
lugar queda **sellado**. Todo lo demás es papel limpio alrededor de esos dos
gestos.

- **Elegante** viene de la Noche (morado casi negro), del espacio y de una
  tipografía con carácter usada pocas veces por pantalla.
- **Picante** viene del Ají (coral) y del Alba (amarillo) usados en bloques
  planos y decididos: el sello girado, la fecha, el botón que importa.

Hay una sola interfaz, con modo claro y modo oscuro. No hay temas alternativos.

## 2. Principios

1. **La fecha manda.** En cualquier lugar donde aparece un evento, lo primero
   que se lee es cuándo. Por eso existe el bloque de fecha.
2. **Un solo gesto fuerte por pantalla.** Un cartel, un sello o una boleta.
   Si una pantalla tiene dos, sobra uno.
3. **El color ocupa superficie.** Nada de acentos tímidos sobre blanco. Si
   algo es Alba, es un bloque Alba.
4. **El estado se ve, no se lee.** «Voy», «en lista», «por aprobar» son
   sellos con forma y color propios, no una línea de texto gris.
5. **Cada plataforma se siente en casa.** iOS flota sobre vidrio; Android se
   ancla con Material. La marca es la misma, los controles no.

## 3. Color

Los cuatro colores de marca no se cambian. Lo que define el estilo es el papel
de cada uno. En el código se piden por rol (`useTheme().tokens`), nunca por
valor.

| Rol | Token | Claro | Oscuro | Para qué |
|---|---|---|---|---|
| Página | `background` | `#FBFAFD` | `#120C1C` | Fondo de toda pantalla |
| Superficie | `surface` | `#FFFFFF` | `#1F162E` | Filas, tarjetas, hojas |
| Bruma | `surfaceMuted` | `#EFEBF7` | `#2A1D40` | Rellenos, bloques secundarios |
| Noche | `night` | `#1A1226` | `#120C1C` | Cabeceras de pestaña y fondo de «ya voy» |
| Sobre Noche | `onNight` / `onNightMuted` | `#FFFFFF` / `#CFC3E6` | igual | Texto sobre Noche y sobre carteles |
| Inversa | `inverseSurface` / `onInverseSurface` | `#1A1226` / `#FFFFFF` | `#EFEBF7` / `#1A1226` | La boleta y la pestaña activa |
| Montaña | `brand` | `#6B4C9A` | `#A68BDB` | Selección, foco, cupos ocupados |
| Enlace | `brandStrong` | `#55397E` | `#BBA5E6` | Texto de enlaces y acciones de texto |
| Alba | `action` / `onAction` | `#F5B800` / `#1A1226` | igual | La acción principal y la fecha destacada |
| Ají | `spice` / `onSpice` | `#FF6B6B` / `#1A1226` | igual | El sello «Voy» y lo que pide atención hoy |
| Texto | `textPrimary` / `textSecondary` | `#16131F` / `#55526A` | `#F4F2F8` / `#B3AFC2` | |
| Borde | `border` / `borderStrong` | `#E4DFEE` / `#C9C1DA` | `#3A2C55` / `#5A4A78` | Separadores y contornos de campo |
| Cupo libre | `seatEmpty` | `#DDD5EC` | `#3A2C55` | Marcas de cupos sin ocupar |
| Error | `dangerText` sobre `dangerSubtle` | `#C23535` | `#FF8A8A` | Errores y acciones destructivas |
| Abierto | `successText` | `#2F5A43` | `#86BE9E` | «Abierto a todos», confirmaciones |

Reglas:

- **Alba es una sola cosa por pantalla**: el botón principal o la fecha del
  evento protagonista. Las fechas de eventos secundarios van en Bruma.
- **Ají no es error.** Significa «esto está vivo»: tu sello, lo que hay por
  revisar, el punto de notificaciones. Los errores usan el rojo de `dangerText`.
- **Sobre Alba y sobre Ají el texto es siempre Noche** (`#1A1226`), nunca blanco.
- Ají y Montaña no se usan como color de texto sobre la página en modo claro:
  no alcanzan contraste. Para texto con color se usa `brandStrong`.
- Nada de degradados decorativos. El único degradado permitido es el velo
  oscuro bajo el texto de un cartel con foto, porque hace legible el título.

## 4. Tipografía

Una familia, **IBM Plex** (licencia OFL), en dos anchos con papeles que no se
cruzan.

- **IBM Plex Sans Condensed** para lo que se ve de lejos:
  - `display`: Condensed Bold. Días («Sábado»), títulos de cartel, el número
    del bloque de fecha, el texto del sello, la pregunta de un paso.
  - `displayCompact`: Condensed SemiBold. Títulos de hoja.
- **IBM Plex Sans** para todo lo demás: 400 para lectura, 600 para etiquetas
  de campo y títulos de fila, 700 para botones y énfasis.

Se cargan desde `@expo-google-fonts/ibm-plex-sans` y
`@expo-google-fonts/ibm-plex-sans-condensed` en `utils/fonts.ts`.

| Estilo | Familia | Tamaño / interlínea | Uso |
|---|---|---|---|
| `display` | Condensed Bold | 60 / 58 | El día en la cabecera de «Mis planes» |
| `headingLarge` | Condensed Bold | 42 / 42 | Título de un cartel a pantalla completa |
| `headingMedium` | Condensed Bold | 36 / 38 | Pregunta de un paso de formulario |
| `headingSmall` | Condensed Bold | 28 / 30 | Título de cartel en tarjeta |
| `headingXSmall` | Condensed SemiBold | 26 / 28 | Título de hoja |
| `labelLarge` | Sans 700 | 17 / 22 | Botón principal, títulos de sección |
| `labelMedium` | Sans 700 | 16 / 20 | Título de fila, dato destacado |
| `labelSmall` | Sans 600 | 14 / 18 | Etiqueta de campo, chips |
| `paragraphMedium` | Sans 400 | 16 / 24 | Lectura |
| `paragraphSmall` | Sans 400 | 14 / 20 | Texto de apoyo |
| `paragraphXSmall` | Sans 400 | 13 / 18 | Notas |

Reglas:

- **La condensada aparece una o dos veces por pantalla.** Si todo es titular, nada lo es.
- La condensada se cierra apenas en tamaños grandes (−0,5 % a −1 %) y nunca va
  en cursiva. Como es estrecha, va más grande que una sans normal: el sello y el
  bloque de fecha están medidos para ella.
- Los textos van en mayúscula inicial. Las únicas mayúsculas sostenidas son
  el mes del bloque de fecha y el texto del sello, porque imitan un objeto
  impreso.
- No hay rótulos pequeños en mayúsculas sobre los títulos. Un título de
  sección es una frase corta en Plex Sans 700 («Después», «Tus comunidades»).
- No se mezclan otras familias ni otros miembros de Plex (Serif, Mono): ni
  monoespaciada para datos.

## 5. Forma y espacio

| Pieza | Radio |
|---|---|
| Cartel (foto o portada) | 28 |
| Hoja inferior, panel que monta sobre un cartel | 28 en Android, 32 en iOS |
| Tarjeta y fila contenedora | 20 |
| Campo de texto | 16 |
| Bloque de fecha | 14 |
| Botones, chips, la boleta, la cápsula de pestañas | completos (píldora) |

- La retícula es de 4 puntos. El margen lateral de pantalla es 20 en Android
  y 24 en iOS.
- Los botones miden 56 de alto (principal), 48–52 (secundario) y nunca menos
  de 44 de zona táctil.
- **Elevación solo para lo que flota**: la boleta, la cápsula de pestañas, el
  botón flotante de Android y el cartel protagonista de «Mis planes». Las
  filas y tarjetas se separan con borde de 1 px, no con sombra.

## 6. Las piezas propias

Estas piezas son la marca. Se usan tal como están; no se reinterpretan
por pantalla.

### La marca
Dos barras pintadas, Alba sobre Montaña, como la marca de un sendero. Abre
las pantallas de acceso y dibuja el progreso de un formulario por pasos. No
se usa como adorno dentro del contenido.

### Cartel
La imagen de un evento con su título encima.
- Foto del organizador o, si no hay, una **portada generada** (ver abajo).
- Sobre el cartel: bloque de fecha arriba a la izquierda, el sello arriba a
  la derecha si aplica, y abajo comunidad (Plex Sans), título (Plex Sans Condensed) y una
  línea de hora y lugar.
- A pantalla completa en el detalle del evento; como tarjeta de 28 de radio
  en listas destacadas. Nunca más de un cartel grande visible a la vez.

### Bloque de fecha
Un rectángulo casi cuadrado con el mes en mayúsculas pequeñas y el día en
Plex Sans Condensed.
- Alba para el evento protagonista, Bruma para los demás, blanco cuando va
  sobre un cartel.
- Tamaños: 52×56 en filas, 60×64 sobre cartel, 68×72 en el detalle.
- Es la única forma de mostrar la fecha de un evento en una lista. No se
  reemplaza por un icono de calendario con texto.

### Sello
Un círculo girado con borde punteado interior. Dice el estado de la persona
frente al evento.

| Estado | Texto | Color | Giro |
|---|---|---|---|
| Confirmado | VOY | Ají | −9° |
| Lista de espera | EN LISTA + puesto | Alba | +6° |
| Pendiente de aprobación o verificación | POR APROBAR | Montaña con tinta blanca (igual en claro y oscuro) | −6° |

- Uno por cartel. Va sobre la imagen, nunca dentro de una fila de lista.
- Aparece con una sola animación corta al inscribirse (cae y se asienta), con
  una vibración de confirmación. Después queda quieto.
- La palabra del sello nunca se parte a mitad: «VOY» va en una línea.
- Con sello en el cartel no se muestra la etiqueta «Abierto a todos»: el
  sello ya es el estado.
- No se inventan sellos para otros conceptos (roles, insignias, logros).

### Cupos
Una fila de marcas, una por persona: ocupadas en Montaña, libres en
`seatEmpty`.
- Acompaña siempre a un texto («Van 16 de 20»); nunca va sola.
- Para eventos sin cupo máximo no se dibuja: solo el texto.
- Por encima de 40 cupos se agrupa a 40 marcas proporcionales.

### Boleta
La barra flotante con la acción principal de un evento: a la izquierda el
dato que ayuda a decidir («Quedan 4 cupos»), a la derecha el botón Alba.
- Fondo `inverseSurface`: Noche en claro, Bruma clara en oscuro.
- Es sólida en las dos plataformas. No es vidrio: tiene que leerse sobre
  cualquier foto.
- Solo existe en el detalle de evento y en flujos que terminan en una
  inscripción. Una pantalla de ajustes no tiene boleta.
- Tras inscribirse, el «ya voy» usa la versión boleta de papel: tarjeta clara
  con muescas laterales y línea punteada. Debajo van «¿Cómo llegas?» si el
  evento coordina transporte, y dos acciones cortas con icono: «Calendario»
  (abre el formulario del calendario del teléfono) e «Invitar».

### Portada generada
Cuando un evento o una comunidad no tiene foto, se dibuja con vectores la
silueta de los Farallones en tres capas sobre un cielo plano.
- El cielo sale del identificador del evento: Alba, Ají o Montaña clara.
- Reemplaza al recuadro gris con icono. Un evento nunca se ve vacío.
- Se ancla abajo: una caja ancha pierde cielo, una alta pierde los lados, y
  la capa más oscura queda siempre bajo el título para que se lea.
- Pendiente de marca: redibujar la silueta a partir del perfil real de los
  Farallones de Cali. La actual es provisional.

## 7. Patrones de pantalla

### Cabecera Noche
Las pestañas raíz abren con un bloque Noche: saludo pequeño, una palabra en
`display` y una frase de apoyo. El contenido puede montarse sobre su borde
inferior (el cartel protagonista en «Mis planes»).
- La palabra grande responde a la pregunta de esa pestaña: el día de tu
  próxima salida, «Explorar», el nombre de la comunidad.
- Las pantallas interiores (formularios, ajustes, listas de gestión) no
  llevan cabecera Noche: usan una barra simple sobre la página.

### Pantalla de cartel
Detalle de evento y de comunidad: cartel arriba a todo el ancho, un panel de
página con esquinas redondeadas que monta 28 px sobre él, y la boleta
flotando abajo. **El detalle de evento no muestra la barra de pestañas**: su
borde inferior es de la boleta, y dos barras flotantes apiladas compiten.
El detalle de comunidad sí la conserva. Los datos van en filas separadas por una línea, cada una con
el dato en negrita y su explicación debajo.

### Listas
Filas con bloque de fecha (eventos) o avatar de esquinas 20 (comunidades y
personas), título en `labelMedium` y una línea de apoyo. La línea de apoyo es
una frase («Quedan 4 cupos.»), no datos unidos con puntos medios.

### Formularios por pasos
Un flujo largo se parte en pasos de una sola pregunta.
- Arriba, las marcas de progreso (una por paso; la actual en Alba) y la
  pregunta en `headingMedium`.
- Abajo, una línea que anuncia lo que sigue y el botón «Continuar» en Noche.
  El botón Alba se reserva para el último paso («Publicar»).
- Los valores que el sistema puede proponer se proponen (hora de regreso,
  repetir una salida anterior).
- Fecha y hora se eligen tocando bloques grandes, no campos de texto.

### Hojas en lugar de alertas
- **Confirmar o decidir**: hoja inferior con título, lo que va a pasar y uno o
  dos botones (`ConfirmSheet`). Incluye la confirmación de asistencia, que
  muestra qué datos verá el organizador.
- **Avisar un resultado**: aviso breve que desaparece solo (con acción
  opcional, como «Compartir»). Se lanza con `useToast().show(...)`; nunca
  pregunta nada.
- **Alerta del sistema**: solo para acciones destructivas e irreversibles
  (eliminar comunidad, eliminar cuenta).

### Vacío, carga y error
- **Vacío**: una frase que dice qué hacer y un botón, alineados a la
  izquierda como el resto de la página (`EmptyState`). Sin iconos ni
  ilustraciones genéricas.
- **Carga**: siluetas con la forma del contenido (`Skeleton`,
  `SkeletonRows`), no un indicador giratorio centrado. El giratorio solo vive
  dentro de un botón mientras envía.
- **Error**: qué pasó, y «Reintentar» (`LoadErrorState`). Nunca se muestra un
  vacío cuando en realidad falló la red.

### Una sola acción Alba por pantalla
En una lista donde cada fila tiene su acción, la fila abre una hoja y el
botón Alba vive dentro de ella; o la acción de la fila es Noche pequeña,
Bruma o texto. Varias filas con su propio botón Alba se leen como una
plantilla.

## 8. iOS y Android

### iOS: Liquid Glass
Se usa `expo-glass-effect` a través de un único componente envoltorio
(`components/ui/Glass.tsx`). Las pantallas no importan el paquete directamente.

**Dónde sí** (la capa de navegación y control que flota sobre el contenido):
- La cápsula de pestañas.
- Los botones circulares sobre un cartel (volver, compartir, más).
- Barras de herramientas flotantes y el buscador flotante de «Explorar».
- Menús y hojas del sistema, que ya son de vidrio por sí solos: se usan los
  nativos (menú contextual, hoja con alturas) en vez de imitarlos.

**Dónde no**:
- La boleta, el sello, el bloque de fecha y los botones Alba. Son color sólido.
- Tarjetas, filas y cualquier cosa que haga parte del contenido que se desplaza.
- Vidrio sobre vidrio.

**Reglas técnicas**:
- Antes de dibujar vidrio se comprueba `isLiquidGlassAvailable()` y
  `isGlassEffectAPIAvailable()`. Si falla alguna, o si la persona activó
  «Reducir transparencia», se dibuja la versión sólida (`surface` con borde).
- Ni el `GlassView` ni sus contenedores llevan `opacity` menor que 1. Para
  aparecer o desaparecer se alterna `glassEffectStyle` entre `'regular'` y
  `'none'` con `animate: true`.
- Los botones de vidrio vecinos van dentro de un `GlassContainer` para que se
  fundan al acercarse.
- `isInteractive` en todo vidrio que se toca.
- `colorScheme` sigue el modo de la app (`'light'` o `'dark'`), porque la app
  puede estar en un modo distinto al del sistema.
- Sin `tintColor` por defecto. El color lo pone el contenido que pasa por
  debajo.

**Además en iOS**: la pestaña activa muestra icono y texto; las demás solo
icono. Títulos grandes que se encogen al desplazar. Gesto de volver desde el
borde. Vibración al sellar y al confirmar.

### Android: Material
- Barra de navegación anclada, con indicador de píldora y etiqueta en las
  cuatro pestañas.
- Botón flotante extendido «Crear salida» (Alba, radio 18) para quien puede
  crear eventos, en «Mis planes» y en la comunidad.
- Sobre un cartel, los controles son iconos de 48 sin fondo, como una barra
  superior de Material.
- Hojas inferiores con asa; avisos breves tipo snackbar.
- Sin vidrio: las mismas piezas se dibujan sólidas con `surface`.
- El gesto de retroceso del sistema siempre funciona y cierra hojas primero.

En ambas plataformas la tipografía, los colores y las seis piezas propias son
idénticos.

## 9. Modo oscuro

- La página es más oscura que la Noche (`#120C1C`) y las superficies suben
  hacia el morado (`#1F162E`, `#2A1D40`). No hay grises neutros.
- Alba y Ají no cambian: sobre fondo oscuro ganan fuerza, así que se usan con
  la misma mesura.
- La boleta y la pestaña activa se invierten para seguir destacando: boleta
  en Bruma clara, pestaña activa en Alba.
- Los carteles y sus portadas generadas son iguales en ambos modos.
- Todo color nuevo se añade en los dos modos a la vez y pasa las pruebas de
  contraste de `theme/__tests__/`.

## 10. Voz y textos

- Se habla de **salidas** y **planes**, como habla la gente, además de
  «evento» donde hace falta precisión.
- Frases completas y cortas: «Faltan 3 días para tu próxima salida.»
- Un botón dice lo que pasa al tocarlo: «Asistir», «Confirmar asistencia»,
  «Crear salida», «Ya no puedo ir». No «Aceptar» ni «Enviar».
- La misma acción se llama igual en todo el flujo.
- Los datos se unen con frases, no con puntos medios ni rayas.
- Los errores dicen qué pasó y qué hacer. No se disculpan.
- Todo texto vive en `i18n/locales/es.json` y `en.json`.

## 11. Accesibilidad

- Texto a 4,5:1 como mínimo; 3:1 para texto de 24 o más y para bordes de
  campo. Por eso Ají y Montaña no son color de texto sobre papel.
- El estado nunca depende solo del color: el sello tiene texto, los cupos
  tienen su frase.
- Zonas táctiles de 44 (iOS) y 48 (Android).
- Todo botón de solo icono lleva etiqueta accesible.
- El texto respeta el tamaño que la persona eligió en el sistema; los
  titulares en la condensada limitan su crecimiento a 1,3× para no romper el cartel.
- La animación del sello se omite con «Reducir movimiento».

## 12. Lista de control para una pantalla nueva

1. ¿Cuál es su único gesto fuerte: cartel, sello, boleta o ninguno?
2. ¿Es pestaña raíz (cabecera Noche) o pantalla interior (barra simple)?
3. ¿Dónde está el único bloque Alba?
4. ¿Las fechas de eventos son bloques de fecha?
5. ¿La condensada aparece como máximo dos veces?
6. ¿Las confirmaciones son hojas y los resultados avisos breves?
7. ¿Tiene estado de carga con siluetas, vacío con acción y error con reintento?
8. ¿Se ve bien en claro y en oscuro, y pasan las pruebas de contraste?
9. En iOS, ¿el vidrio está solo en la capa flotante? En Android, ¿todo es
   sólido y el retroceso funciona?
10. ¿Los textos están en los dos catálogos y dicen lo que hace cada botón?

## 13. Qué evitar

Lo que vuelve genérica a una interfaz, y por tanto está fuera:

- Página blanca con tarjetas grises todas iguales y el color reducido a un
  acento pequeño.
- Rótulos en mayúsculas espaciadas encima de cada título.
- Datos unidos con puntos medios («Sáb · 7:00 · Pance»).
- Flechas al final del texto de los botones.
- Degradados de fondo, brillos y sombras suaves bajo todo.
- El mismo radio en todas las piezas.
- Iconos de colores o emojis como decoración.
- Un indicador giratorio centrado como único estado de carga.
- Tipografía del sistema en los titulares.
- Usar el sello, el cartel o la boleta fuera de su papel porque «se ven bien».

## 14. Dónde vive en el código

| Qué | Dónde |
|---|---|
| Colores por rol, claro y oscuro | `theme/tokens.ts` |
| Escala tipográfica y familias | `constants/typography.ts`, `assets/fonts/` |
| Radios y espaciado | `constants/radii.ts`, `constants/spacing.ts` |
| La marca, bloque de fecha, sello, cupos, boleta, portada generada, cabecera Noche | `components/brand/` |
| Piezas del detalle de evento | `components/event/` |
| Añadir una salida al calendario | `utils/calendar.ts` |
| Datos de demostración para ver todos los estados | `larallones/database/seeders/ShowcaseSeeder.php` |
| Vidrio en iOS con su alternativa sólida | `components/ui/Glass.tsx` |
| Hoja de confirmación, aviso breve, vacío y siluetas de carga | `components/ui/` (`ConfirmSheet`, `Toast`, `EmptyState`, `Skeleton`) |
| Cartel y filas de evento | `components/EventCards.tsx` |
| Barra de pestañas por plataforma | `components/FloatingTabBar.tsx` |
| Muestrario de todas las piezas | `app/playground.tsx` |

Una pieza nueva se añade primero al muestrario, en claro y en oscuro, y
después a las pantallas.
