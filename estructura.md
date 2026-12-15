# Estructura

## Menú (siempre visible arriba)
Espacios · Para otros · Experiencia digital · Expresión · Sobre mí · Contacto.
Al apretar un apartado se abre un **panel** que crece desde la esquina superior derecha (efecto «Nocturne · expanding menu», en `menu.js`):
- El fondo se oscurece (negro al 95 %) y el panel color papel se expande en 618 ms.
- Dentro: el nombre del apartado, la lista de sus proyectos (aparecen uno tras otro, con una línea fina que se dibuja debajo) y, al lado, el video del proyecto o, si no hay, su foto. Al pasar el mouse por un proyecto cambia la imagen.
- Al apretar un proyecto se cierra el panel y baja hasta él (mientras no exista, baja a «Siguiente parte»).
- Se cierra con la ×, con Escape o tocando el fondo. Fuera del panel el cursor se vuelve una × que sigue al mouse.
- Para poner un video en un proyecto: en `menu.js`, agregar `video: 'img/nombre.mp4'` a ese proyecto.

## Recorrido

| # | Sección | Qué pasa | Estado |
| --- | --- | --- | --- |
| 0 | Portada | Avatar de la cintura para arriba → la cámara se aleja y se ve completa → camina hacia abajo y sale por el lado. Textos de presentación. | Hecha |
| 1 | Espacios | Club de bienestar · Habitar el viento (refugio) | Por hacer |
| 2 | Para otros | Azul Studio × Gimaguas | Por hacer |
| 3 | Experiencia digital | MIA · Orden mental · trabel · Tarot | Por hacer |
| 4 | Expresión | Shooting moda · Shooting lentes | Por hacer |
| 5 | Sobre mí | El avatar vuelve; la historia de cómo pienso | Por hacer |
| 6 | Contacto | Correo, Instagram, LinkedIn y CV | Por hacer |

## Cómo se recorre un proyecto
1. Al llegar se entra a los renders: un recorrido fluido de uno a otro, como una cámara que avanza.
2. Termina en una pantalla con un render completo, el título y un texto corto que evoca.
3. Al seguir bajando se recorre el proyecto (proceso, decisiones, resultado).

## Portada en detalle (scroll de 0 a 100 %)
| Tramo | Avatar | Texto |
| --- | --- | --- |
| 0–30 % | De la cintura para arriba, a la derecha; la cabeza sigue al mouse | «Hola, soy Belén.» |
| 6–34 % | La cámara se aleja hasta verla completa | — |
| 30–58 % | De cuerpo entero, quieta | «Soy una mente creativa.» |
| 38–96 % | Camina hacia la cámara, gira y sale por el lado derecho; los pasos siguen al scroll | «Y esto es lo que trabajo, de a poco y aprendiendo.» |
