# Log

## 2026-12-15
- Revisión de todo el material de los proyectos y del documento de fichas.
- Avatar de puntos: pruebas desde fotos y video; se elige un personaje 3D tierno hecho en código (prueba 1).
- Portada hecha: avatar de la cintura para arriba, zoom hasta cuerpo entero y caminata que sale por el lado, con los tres textos de presentación. Menú con los apartados (todavía sin enlaces activos).
- Se crean los archivos de planificación (README, context, criterio, estructura, narrativa, personalidad, referentes, memoria, log).

- Portada mejorada: scroll con inercia, el avatar aparece con un pequeño crecimiento, saluda con la mano al llegar (y cada 7 s), camina con más rebote y balanceo, cambia el peso de pie cuando está quieta y mira hacia atrás antes de irse. Las frases entran línea por línea desde una máscara. Se quitan las líneas que separaban las secciones. Textos de bienvenida nuevos (ver `narrativa.md`).

- Textos de la portada reescritos con la voz de mis entregas de Identidad y Referentes (ver «Voz» en `narrativa.md`).

- Menú de apartados: al apretar cada uno se abre un panel que crece desde la esquina (efecto Nocturne) con sus proyectos y la foto de cada uno; video cuando exista. Mantiene tipografías y colores del sitio.

- Fondo del menú: al abrir un apartado, el fondo de atrás se vuelve blanco con puntos negros, estipulados como el avatar. El tono es un campo líquido que fluye lento. Encima corre una simulación de fluido simple (grilla de 18 px, incompresible): el cursor le da velocidad y tinta; la corriente arrastra la tinta y los puntos en remolinos, y se calma sola. El trazo del cursor se suaviza para dibujar curvas. El panel tiene una sombra suave y la × del cursor es negra. En el celular no aparece. Los proyectos sin foto muestran un cuadro gris liso.

- Panel del menú con el color de cada proyecto: el color que resalta en su imagen, en versión intensa y con letras blancas legibles (nada de crema, blanco ni negro). Club terracota #BD531F, Refugio ocre #A3671F, Azul Studio violeta #7E2E9E, Moda gris suave #72767B. Sin foto, provisorios: MIA cobalto #2E50B8, Orden mental salvia #3D7F59, trabel petróleo #247D8F, Tarot burdeo #8F2447, lentes coral #CC4733, Mi historia índigo #5946B9. Contacto se queda color papel.

- Disolución de la avatar: si se aprieta un apartado con la avatar en pantalla, se leen sus puntos tal como se ven y se convierten en puntos del fondo. El papel pasa a blanco; los puntos se sueltan de la cabeza hacia abajo y viajan en curva, la mayoría hacia la franja libre a la izquierda del panel. El panel espera 0,7 s para entrar y no tapar la disolución. (avatar.js ahora usa preserveDrawingBuffer para poder leerla.)

- Textos de la portada reescritos: más como presentación, gentiles y abiertos, menos literales (ver narrativa.md).

- Espacios · 01 Club de bienestar · Parte 1 «Cómo nace» (club.js). Un video hecho con los renders corre solo, en bucle, como una cámara que avanza por el club (puerta, recepción, espera, pasillo, pieza, cocina, patio), con un rótulo de lo que se ve. La historia avanza con el scroll en 5 pasos y el video cambia de tamaño en cada uno: apertura (ventana en arco), observar (ventana grande y 8 señales que caen y se ordenan), la base (video chico en la esquina y cifras del trabajo: 21 señales, 5 referentes, 2 fuerzas, 3 horizontes), identificar (pantalla completa: soledad voluntaria) y la visión («¿Y si existiera un lugar fuera de casa…?» · Así nace el club). Todo en español. Referentes que guían: Embers Foundry (cámara por el lugar) y Cho Gi-Seok (piezas sueltas que se ordenan). Imágenes en img/nt/.

- Transición portada → club: la sección del club se monta sobre el último tramo de la portada (margin-top:-100vh). Mientras la avatar sale caminando, llega una nube de puntos desde ese lado y arma el arco; después aparece la imagen adentro y el texto «Club de bienestar». El puntillismo se queda como marco difuso del video en todos sus tamaños: afuera, puntos negros que se desvanecen; adentro, puntos color papel que deshacen el borde de la imagen; el borde respira. La frase 3 de la portada termina en 0,9.

- Transición portada → club, versión 2: se quitó el marco de puntos de las imágenes. Ahora, cuando la avatar va saliendo, se leen sus puntos y ella se oculta; su copia en puntos se suelta de la cabeza a los pies y cae como lluvia por toda la pantalla, de arriba abajo, hasta desaparecer. Ahí aparecen el arco y la información del proyecto. Si se vuelve a subir, la avatar vuelve.
- Desde el menú: al apretar «Club de bienestar», la foto cuadrada del panel vuela y se transforma en el arco del proyecto (Web Animations), y luego se funde con el video. La portada salta sin recorrerse en los saltos grandes, y su etiqueta se apaga al final.

- Club · Parte 1: nuevo paso «Desde mí» antes de observar (ahora son 6 pasos): el proyecto nace de mi gusto por irme sola por el mundo; tener un lugar cómodo y silencioso fuera de la rutina es «un regalo al alma, sin pedirle nada a nadie y sin que nadie tenga por qué saberlo»; la primera usuaria fui yo. Observar pasa a «Después, mirar».

- Forma única para las imágenes: todas con las cuatro esquinas redondeadas (40 px en escritorio, 24 px en celular). Al bajar solo cambian el tamaño y el lugar, nunca la forma; a pantalla completa queda como una tarjeta grande con 16 px de margen. La foto del panel del menú también va redondeada (28 px) y el vuelo hacia el club conserva la forma. Sombra suave bajo el video.

- Club · Parte 1 más grande: textos y video agrandados para que quede menos fondo y se lea mejor (títulos hasta 108 px, cuerpo hasta 23 px, cifras hasta 140 px; el video ocupa entre 38 % y 46 % del ancho y hasta 84 % del alto).

- La avatar ya no llueve: cuando se rompe, todos sus puntos vuelan en curva hasta «Sobre mí» en el menú (se sueltan de la cabeza a los pies, cada uno con su desvío y su tiempo). «Sobre mí» se enciende mientras los recibe. Después aparece la información del proyecto.

- Club · Parte 1 reescrita (7 pasos): el centro vuelve a ser la investigación y el usuario, como pide New Trends. Se quita «Desde mí»; entran «El encargo» (leer lo que está cambiando) y «Para quién» (adultos que lo cargan todo; Mindful Autonomist; «No huyen de los demás: eligen cuándo encontrarse»; me reconozco en él, pero el club es una comunidad). Datos más precisos (Eenmaal a Somadome, el club en 2035). Visión: «Entiendo el club como un umbral».

- Club · Parte 2 «Entrar al club» (pasos 7 a 13) y nuevo video. El video ya no da vueltas en bucle: es una sola toma conducida por el scroll que recorre el lugar en orden. En la Parte 1 solo se ve la fachada y la cámara se acerca a la puerta burdeo; en la visión llega y cruza. En la Parte 2: recepción, espera, pasillo, pieza, cocina y patio, cada imagen con su tramo (data-desde / data-hasta) y la siguiente fundiéndose encima con la cámara en movimiento; un vaivén leve la mantiene viva. Los tamaños cuentan la arquitectura (compresión y apertura): llegar a pantalla completa, prepararse en ventana mediana, el pasillo en franja ancha y baja, la pieza vertical y angosta, la cocina grande, el patio a pantalla completa y cierre «El tiempo vuelve a ser tuyo.». Cada paso lleva su dato (m², 14 piezas). La barra de abajo dice en qué parte vas.

- Ventanas del video siempre casi cuadradas: ya no hay franjas ni verticales angostas. Lo que cuenta la arquitectura es el tamaño: la pieza es la ventana más chica (lo íntimo), la cocina la más grande, y llegar, encontrarse y el cierre van a pantalla completa.

- Club reducido a 7 pasos con foco de portafolio (investigación, lo que se observó y cómo se tradujo), tono profesional: apertura, 01 Investigar (21 señales, 5 referentes, las 5 señales que sostienen el proyecto), 02 Identificar (soledad voluntaria y el usuario, pantalla completa), 03 Traducir (tres criterios: degradado, baja estimulación, lugar propio por hora), 04 Recorrer (la cámara cruza la puerta y recorre el edificio; es el tramo más largo del scroll), 05 La pieza y el objeto, Resultado. Se quitaron los pasos que describían cada espacio. El paso de cada tramo se calcula con pesos (PESOS en club.js).

## Siguiente
- Visto bueno del menú.
- Apartado Espacios: Club de bienestar (New Trends) con recorrido por los renders.

## 2026-12-16 · Club con fotos y planos + Habitar el viento
- Club: nuevo paso «03 · Traducir · decisiones» («Cada criterio, una decisión.»): degradado → dos plantas, baja estimulación → materia y luz, lugar propio → tres tamaños, y la tensión estar a solas sin aislarse. Ahora son 8 pasos.
- Club: las ventanas muestran fachada, páginas de señales, usuario, modelo, plantas, renders del recorrido y el objeto. En Resultado queda un espacio para el video completo («Video del recorrido · pronto»).
- Nuevo `proyecto.js`: motor genérico de recorrido para los demás proyectos (configuración en data-marcos / data-pesos). Láminas y planos con `class="contener"`, sin recorte.
- Refugio: a pedido, menos lámina — ventanas con renders y maqueta; solo queda el esquema «viento»; lo de la lámina pasa al texto.
- Nueva sección `#refugio` «Habitar el viento» (Espacios · 02), 8 pasos: lugar, usuario, tensión, traducir, analogías, construir, resultado. Imágenes en img/rf (recortes de la lámina, grillas recompuestas, maqueta y renders).
- Siguiente: Para otros · Azul Studio × Gimaguas.

## 2026-12-16 · Pulido de los recorridos (club y refugio)
- Nunca más páginas del PDF tal cual: de las señales se usan solo sus fotos, sacadas del PDF original (img/nt/sen-*.jpg). De la lámina del refugio, solo esquemas sueltos y sin texto (v2–v4, a-bote, a-pez, e2, e3).
- Un solo motor para todos los proyectos (proyecto.js); club.js queda solo con la lluvia de puntos y el vuelo desde el menú.
- La ventana toma la forma del dibujo o plano que muestra (class="ajustar" / "dibujo"); los dibujos van enteros sobre papel blanco, sin velo.
- Las imágenes entran como cortina que sube, con la cámara avanzando; el rótulo cambia con un fundido.
- Títulos que suben palabra por palabra; etiqueta, cuerpo y detalles entran en orden.
- Listas sincronizadas con la imagen (criterios, decisiones, señales, analogías, construcción); en celular solo se abre la descripción del punto activo.
- Contador de pasos (01 / 09) junto a la barra.
- Club en 9 pasos: el modelo 3D y las plantas pasan a «07 · Resultado»; el cierre a pantalla completa queda para el video.
- Refugio en 9 pasos: lugar, usuario, tensión, traducir (envolver/contraer/proyectar), analogías, construir, resultado (maqueta) y cierre.

## 2026-12-21 · Etapa 1 · Carga y portada
- Nuevo `carga.js`: rueda de 60 puntos que se llena de 0 a 100 % siguiendo la carga real (three.js, avatar, fuentes, load), con un mínimo de ~2,3 s. Gira lento; cada punto se enciende con un pequeño salto.
- Al 100 %: el número se va, la rueda dice «Hola», sus puntos vuelan en arco al pecho del avatar (Avatar.centro()).
- El avatar se arma desde una nube de puntos (uniform uArma en avatar.js: cada punto llega con su retraso y un giro suave).
- A mitad del armado entran el texto de la portada y el menú, en orden (html.cargando → sin scroll ni menú mientras carga).
- script.js toma el tiempo de la portada desde Carga.tEntrada (saludo, «Bajar», entrada de líneas).

## 2026-12-21 · Fase 3 · Nuevo comienzo: carga y portada
- Se parte de cero con el estilo de los referentes: hoja de archivo fotocopiada (grano, pliegues 4×3), tinta negra, anotaciones en Geist Mono, titular de afiche en Geist, notas en Instrument Serif, marcos de cámara REC, líneas con nodos y códigos de tiempo, trazos de lápiz rojo y azul.
- La versión anterior completa sigue en `fase-2.html` (mismos archivos de antes).
- Carga (prompt de Noa): rueda de 96 puntos, contador 000–100 en mono, registro de descargas reales (three.js y el retrato). Al 100 cada punto deja la rueda y vuela en arco a su lugar.
- Avatar: mezcla de caricatura y Belén. Cuerpo y ropa sacados de un cuadro de su video (recorte + zonas de color planas + contorno), proporciones de muñeca (piernas más cortas) y cabeza dibujada: melena con raya, lentes de escudo con reflejo, sonrisa. 64.000 puntos en `img/belen-puntos.txt` (base64) (generado con `herramientas/puntos.py`).
- Interacción: el cursor es una lupa (los puntos cercanos crecen y se tiñen de azul) y la cabeza lo sigue; una banda de tinta la recorre una vez al armarse; polvo que sube.
- Portada: titular «BELÉN ■ TOMIC DISEÑO 2026», relojes BCN/SCL en vivo, dos marcos REC (club y refugio), anotaciones “OBSERVA” / “HACE” / “HABITA” unidas al cuerpo, índice de capítulos como libro de registro.
- Ajuste: se quitan el sello negro del titular, «portafolio de diseño», «Barcelona — Santiago» y los relojes. Los capítulos van repartidos bajo el titular, solo con su número y nombre (sin cantidad de proyectos).
- Se agregan una cita provisoria abajo a la izquierda (Instrument Serif itálica, comilla roja) y un tercer marco REC (02 · Azul Studio × Gimaguas) que cuelga de la regla a la derecha.
- Cita en una sola línea y más chica; firma «— Belén Tomic Torres».
- Fluidez del índice: el nombre rueda dentro de su propia caja (sans → serif cursiva) sin cambiar de ancho, así nada se corre; los demás se atenúan; subrayado rojo que entra y sale por lados opuestos; sin retrasos una vez armada la portada.
- Los marcos REC son enlaces a su proyecto (#club, #refugio, #azul): al pasar se colorean, se acercan y dicen «Ver proyecto →». Mientras el capítulo no exista, aparece un aviso «… · en construcción» junto al clic. La mira del cursor se abre en X sobre lo que se puede apretar.

## 2026-12-21 · Relatos de proyecto · base común + A solas (etapas 1 y 2)
- Base para todos los proyectos: `relato.css` + `relato.js` (cabecera con capítulos 01 Origen · 02 Mirada · 03 Proceso · 04 Resultado · 05 Cierre, separadores donde los puntos forman el nombre del capítulo y luego se los lleva el viento, apariciones palabra por palabra, texto a máquina, escenas fijas por pasos).
- `a-solas.html`: el club cambió por completo y ahora es «A solas» (experiencia de 15 minutos en actos: noise, search, void, light). Contado como un cuento:
  · Entrada: titular A — SOLAS, marco REC de la sala, ficha.
  · 01 Origen: el problema (un mundo que no se calla; notificaciones con frases del guion que se multiplican y se apartan con el cursor), el encargo y el objetivo (documento a máquina con sello), la primera inclinación (foto de Belén en Barcelona + «un regalo al alma, sin pedirle nada a nadie»).
  · 02 Mirada: la lupa que enfoca detalles de la multitud, notas de campo, el dato de los quince minutos (Wilson et al., Science, 2014) con reloj que descuenta, la mesa de señales unidas a «soledad voluntaria», «me miré a mí» (la niebla se va), y lo que entendí: «La gente no huye de estar sola. Huye de escucharse.»
- En la portada, el primer marco ahora es A solas y lleva a su página: la foto crece hasta llenar la pantalla y en la página nueva se encoge hasta su marco.
- Textos provisorios (sobre todo las notas de campo): Belén los reemplaza con sus observaciones reales.
