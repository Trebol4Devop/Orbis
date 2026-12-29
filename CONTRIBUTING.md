# Guía de Contribución

Esta guía define el flujo de trabajo y los estándares obligatorios para contribuir a **Orbis**.

---

## Requisitos

- Node.js 18 o superior.
- Git.
- Navegador basado en Chromium para pruebas de la extensión.

## Flujo de ramas

- `main`: rama estable.
- `develop`: rama de integración.
- Ramas creadas desde `develop`:
  - `feat/<nombre>`: nuevas funciones.
  - `fix/<nombre>`: correcciones.
  - `docs/<nombre>`: documentación.
  - `style/<nombre>`: ajustes de interfaz o formato.
  - `refactor/<nombre>`: mejoras internas.
  - `chore/<nombre>`: mantenimiento y configuración.

## Convención de commits

Se utiliza [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/):

```text
<tipo>(<alcance opcional>): <descripción en imperativo>
```

Ejemplos:
- `feat(pomodoro): agrega aviso visual al finalizar el descanso`
- `fix(server): bloquea acceso a archivos ocultos`
- `docs(design): actualiza escala mínima de controles`

## Estándares de archivos y nombres

- **Documentos de gobernanza en raíz:** `MAYUSCULAS.md`, como `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `DESIGN.md` y `CHANGELOG.md`.
- **Guías, scripts, módulos, estilos y ejemplos:** `kebab-case`, como `extension-guide.md`, `start.sh`, `verify.js` y `schedule.example.json`.
- **Flujos y plantillas en `.github/`:** `snake_case` para plantillas de issues y `kebab-case` para workflows.
- **Idioma:** documentación, comentarios y textos de interfaz en español; nombres de archivos técnicos y scripts en inglés o español consistente dentro de cada carpeta.

## Estándares de código y documentación

- **Cliente web:** módulos ES en `app/`.
- **Servidor y scripts:** CommonJS en Node.js.
- **Comentarios:** breves, formales y orientados a explicar el propósito o una restricción técnica.
- **Formato:** definido en `.editorconfig` con UTF-8, LF y sangría de 4 espacios; 2 espacios en JSON y YAML.
- **Tono:** directo y formal; evitar texto redundante, explicaciones innecesarias entre paréntesis y emojis en código, comentarios, documentación y plantillas.
- **Seguridad:** escapar contenido dinámico antes de insertarlo en HTML y no incluir credenciales, rutas personales ni datos reales.
- **Interfaz:** respetar los tokens y dimensiones definidos en [DESIGN.md](DESIGN.md).

## Verificación previa a un PR

```bash
npm run verify
```

Confirma además que:
1. No se agregan archivos privados, respaldos locales ni claves.
2. No se incorporan assets pesados redundantes.
3. Los cambios visuales cumplen [DESIGN.md](DESIGN.md).

## Código de conducta y seguridad

Al participar aceptas el [Código de Conducta](CODE_OF_CONDUCT.md). Para vulnerabilidades consulta [SECURITY.md](SECURITY.md).
