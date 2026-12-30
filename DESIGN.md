<p align="center">
  <img src="assets/icons/orbis-logo.svg" alt="Logo de Orbis" width="56" height="56">
</p>

# Definición de Diseño

Este documento establece los parámetros visuales, escalas, componentes y reglas de redacción de la interfaz de **Orbis**.

---

## Principios

1. **Superficies opacas sin bordes:** la jerarquía se construye con escalones de luminancia y sombras suaves, sin transparencias de panel ni bordes visibles.
2. **Legibilidad mínima:** ningún texto de la interfaz utiliza un tamaño inferior a `12px`; el tamaño base es `112.5%` en escritorio y `106.25%` en móvil (`<= 640px`).
3. **Objetivos de interacción:** los botones y controles interactivos estándar mantienen una altura o dimensión mínima de `42px`.
4. **Sobriedad visual:** se muestran únicamente iconos y textos con función directa, priorizando botones de solo icono en herramientas secundarias.
5. **Consistencia:** el dashboard web y el popup de la extensión comparten paleta, tipografía y radios.

---

## Paleta de colores

### Tema oscuro

| Token | Valor | Uso |
|---|---|---|
| `--shell-bg` | `#0e0e0e` | Fondo exterior y barra lateral |
| `--bg-dark` | `#0d0d0d` | Fondos profundos |
| `--window-body-bg` | `#131313` | Superficie principal de trabajo |
| `--card-bg` | `#191919` | Tarjetas y paneles |
| `--soft-surface` | `#1f1f1f` | Campos y controles suaves |
| `--hover-surface` | `#262626` | Estado hover |
| `--input-bg` | `#121212` | Campos de entrada y bloques internos en modales |
| `--text-primary` | `#e6e6e6` | Texto principal |
| `--text-secondary` | `#ababab` | Texto secundario |
| `--accent-blue` | `#e2e2e2` | Acento principal neutro |
| `--accent-on` | `#191919` | Texto sobre acento principal |
| `--accent-green` | `#b5ccba` | Éxito y estado conectado |
| `--accent-orange` | `#e0a458` | Advertencia y prioridad media |
| `--accent-red` | `#d98883` | Error, eliminación y prioridad alta |
| `--border-color` | `rgba(198, 198, 198, 0.10)` | Borde estándar |
| `--outline-active` | `rgba(198, 198, 198, 0.28)` | Borde activo y foco |

### Tema claro

| Token | Valor | Uso |
|---|---|---|
| `--shell-bg` | `#ececec` | Fondo exterior y barra lateral |
| `--window-body-bg` | `#f4f4f4` | Superficie principal de trabajo |
| `--card-bg` | `#ffffff` | Tarjetas y paneles |
| `--soft-surface` | `#e8e8e8` | Campos y controles suaves |
| `--hover-surface` | `#dedede` | Estado hover |
| `--input-bg` | `#ebebeb` | Campos de entrada y bloques internos en modales |
| `--text-primary` | `#1a1a1a` | Texto principal |
| `--text-secondary` | `#5c5c5c` | Texto secundario |
| `--accent-green` | `#2a623f` | Éxito y estado conectado |
| `--accent-orange` | `#945b0e` | Advertencia y prioridad media |
| `--accent-red` | `#9f3935` | Error, eliminación y prioridad alta |

### Paletas y personalización

Además de la paleta **Neutra** definida arriba, **Orbis** ofrece 17 paletas adicionales en modo claro y oscuro (`ocean`, `forest`, `amber`, `lavender`, `rose`, `nord`, `sunset`, `matcha`, `cyber`, `espresso`, `sakura`, `indigo`, `copper`, `mint`, `crimson`, `solar` y `graphite`), todas verificadas con contraste WCAG AA mínimo de `4.5:1`.

- El panel **Apariencia** muestra 6 paletas principales e intercambia en el mismo espacio fijo (`128px`, con desplazamiento sin barra visible) las 12 paletas adicionales para evitar scroll en el menú principal.
- El selector de acento personalizado (`devScheduleCustomAccent`) recalcula automáticamente `--accent-on` según la luminancia del color elegido.
- El fondo de pantalla local se aplica únicamente dentro de `.app-window` con `isolation: isolate`, conservando la barra lateral y el marco exterior en `--shell-bg`.

---

## Tipografía

```css
--font-sans: "Google Sans Flex", "Google Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
--font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
```

| Token | Valor | Uso |
|---|---|---|
| `--fs-xs` | `0.8125rem` | Etiquetas breves, badges y tooltips |
| `--fs-sm` | `0.875rem` | Metadatos y texto secundario |
| `--fs-base` | `0.95rem` | Texto general, botones y campos |
| `--fs-md` | `1.05rem` | Títulos de elementos y controles destacados |
| `--fs-lg` | `1.25rem` | Títulos de tarjetas y paneles |
| `--fs-xl` | `2rem` | Encabezado principal de vista |

Los contadores numéricos dinámicos utilizan `font-variant-numeric: tabular-nums`.

---

## Espaciado, radios y dimensiones

### Espaciado
- `--space-1`: `4px`
- `--space-2`: `8px`
- `--space-3`: `12px`
- `--space-4`: `16px`
- `--space-5`: `20px`
- `--space-6`: `24px`

### Radios
- `--radius-sm`: `8px`
- `--radius-md`: `10px`
- `--radius-window`: `15px`
- `--radius-lg`: `16px`
- `--radius-xl`: `20px`
- `--radius-pill`: `999px`

### Controles, estructura y movimiento
- `--control-sm`: `42px`
- `--control-md`: `46px`
- `--control-lg`: `52px`
- Ancho de barra lateral en escritorio: `76px`
- Escala raíz: `html { font-size: 112.5% }` en escritorio y `106.25%` en `<= 640px`
- Curva de entrada en paneles deslizantes: `--ease-enter: cubic-bezier(0.05, 0.7, 0.1, 1)` (`--dur-enter: 340ms`)
- Curva de salida en paneles deslizantes: `--ease-exit: cubic-bezier(0.3, 0, 0.8, 0.15)` (`--dur-exit: 220ms`)
- Curva estándar de opacidad: `--ease-standard: cubic-bezier(0.2, 0, 0, 1)`

---

## Identidad gráfica

El logotipo oficial se encuentra en `assets/icons/orbis-logo.svg` sin trazo exterior. En la barra lateral se integra como SVG adaptable mediante `currentColor` y `--bar-logo-bg` para invertir limpiamente entre estado activo, inactivo, modo claro y modo oscuro. Los favicons e iconos de extensión residen en `assets/icons/` y `chrome-extension/icons/`.

## Redacción de interfaz

- Títulos en mayúscula inicial de oración.
- Botones con verbo imperativo concreto.
- Mensajes breves, claros y orientados a la acción.
- Etiquetas visibles en todos los campos de formulario.
- Atributo `aria-label` obligatorio en botones que muestran únicamente un icono.
