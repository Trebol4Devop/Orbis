# Mundos interactivos

Orbis incluye **9 mundos interactivos**: cada paleta de apariencia trae un fondo ilustrado (día / noche) y un compañero animado que reacciona al Pomodoro, a las tareas y a la interacción del usuario (acariciar, lanzar premio, comer, dormir…).

## Arquitectura

| Archivo | Responsabilidad |
| --- | --- |
| `app/core/themes-registry.js` | Registro de los 9 mundos (`COMPANION_THEMES`): nombre, compañero, premio, contenedor, perfil de sonido, motor de render y mensajes. |
| `app/core/companion.js` | Máquina de estados del compañero (idle, walk, fetch, eat, happy, scratch, shake, pant, sleep) y enrutado entre motor vóxel 3D y motor 2D. |
| `app/core/companion-stage.js` | Escenario: posición, premio, contenedor y eventos de usuario. |
| `app/core/voxel-renderer.js` | Motor vóxel 3D para **Pradera** y **Cerezo**. |
| `app/core/companions-renderer.js` | Motor 2D ilustrado (canvas) y despacho a renderizadores dedicados. |
| `app/core/renderers/*.js` | Renderizadores dedicados: `kirby-renderer.js` (Nube), `hollow-renderer.js` (Abismo), `stardew-renderer.js` (Valle), `pokemon-renderer.js` (Pokémon). |
| `app/core/fx.js` / `app/core/sfx.js` | Partículas y efectos de sonido por perfil. |
| `styles/style.css` | Paletas `data-palette`, `.scene-backdrop` con fondos día/noche y FX. |
| `assets/icons/theme-*-{day,night}.jpg` | Fondos de cada mundo (1344×756). |
| `assets/audio/` | Sonidos del compañero (ver `ATTRIBUTION.md`). |

## Mundos

| id | Nombre | Motor | Fondo |
| --- | --- | --- | --- |
| `voxel` | Pradera | vóxel 3D | `theme-day.jpg` / `theme-night.jpg` |
| `cherry` | Cerezo | vóxel 3D | `theme-cherry-*.jpg` |
| `hollow` | Abismo | 2D | `theme-hollow-*.jpg` |
| `hyrule` | Santuario | 2D | `theme-hyrule-*.jpg` |
| `dreamland` | Nube | 2D | `theme-dreamland-*.jpg` |
| `valley` | Valle | 2D | `theme-valley-*.jpg` |
| `pokemon` | Pokémon | 2D pixel art | `theme-pokemon-*.jpg` |
| `astro` | Astro | 2D | `theme-astro-*.jpg` |
| `crew` | Tripulación | 2D | `theme-crew-*.jpg` |

## Dirección de arte: el compañero debe "pertenecer" al fondo

Regla: **las formas y animaciones no cambian; el tipo de trazo y relleno se adapta al fondo.**

### Nube (`kirby-renderer.js`) — acuarela + lápiz de color
- Helpers `sketchOutline` (trazo de lápiz con halo translúcido y segundo trazo desplazado), `watercolorFill` (relleno plano pastel + lavado de sombra abajo-derecha, luz cálida arriba-izquierda, grano de papel determinista y borde de pigmento) y `softBlush` (mejillas difuminadas).
- Contornos marrón-rosado cálido (`#7d5560`) en lugar de oscuros; grosores −20 %.
- Sin degradados "3D" ni brillos plásticos; ojos mate tipo gouache.
- Aplicado a todo: cuerpo, brazos, zapatos, ojos, estrellas, corazones, notas, pastel, cesta, gorro de dormir, burbujas y polvo.

### Abismo (`hollow-renderer.js`) — tinta + acuarela fría
- Contornos negros → tinta azul pizarra (`#2a3445`), grosores −18 %; negro del vacío → azul tinta (`#1c2433`); máscara → blanco papel.
- `applyInkWatercolorFinish`: capa `source-atop` con lavado frío, grano de papel y manchas de pigmento, más halo de bruma (`blur`) bajo la figura. Se aplica envolviendo `drawHollowTreat`, `drawHollowContainer` y `drawHollowCompanion` (las funciones originales quedan como `*Raw`). Trabaja en píxeles reales del canvas (respeta `devicePixelRatio`).

### Cerezo — fondos rehechos
- Antes era el fondo de Pradera recoloreado (troncos manchados, parches verdes, halo).
- Nuevos fondos generados a partir de `theme-day.jpg` / `theme-night.jpg` conservando composición, con árboles basados en el cerezo japonés real (*Prunus serrulata*): tronco corto que se bifurca bajo en ramas torcidas, copa ancha en paraguas, corteza castaña con lenticelas horizontales y flores rosa pálido a blanco. Sin pétalos en el suelo ni bloques colgando bajo la copa; pétalos flotando en el aire.
- Caché del navegador invalidada con `?v=6` en `style.css`.

## Herramientas utilizadas
- Canvas 2D (Path2D, gradientes radiales, `globalCompositeOperation`, `filter`).
- Generación/edición de imágenes con IA para los fondos de Cerezo (edición de los fondos de Pradera del propio proyecto).
- ImageMagick (`magick -resize 1344x756!`) para igualar tamaño de fondos.
- `node --check` para validar sintaxis de los módulos ES.

## Cómo añadir un mundo
1. Añade la entrada en `COMPANION_THEMES` (`themes-registry.js`).
2. Crea la paleta `html[data-palette="<id>"]` y su `.scene-backdrop` día/noche en `style.css`.
3. Añade el renderizador (o reutiliza el motor 2D) y regístralo en `drawThemeCompanion`.
4. Coloca los fondos en `assets/icons/theme-<id>-{day,night}.jpg`.
