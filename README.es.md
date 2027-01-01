<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/banner-dark.png">
  <img src="docs/banner-light.png" width="100%" alt="daVinci: páginas web según las guías de diseño de Apple, Google, Microsoft e IBM, revisadas hasta llegar a cero errores">
</picture>

<h1 align="center">daVinci UI</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/davinci-ui-agent"><img src="https://img.shields.io/npm/v/davinci-ui-agent" alt="versión en npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/davinci-ui-agent" alt="licencia MIT"></a>
</p>

<p align="center">
  <a href="README.md">English</a> |
  <a href="README.zh.md">简体中文</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.fr.md">Français</a> |
  <b>Español</b>
</p>

<p align="center"><b>Tu agente de programación crea interfaces que cumplen las normas de diseño: se basa en las guías publicadas por Apple, Google, Microsoft e IBM, revisa el resultado en un navegador real y corrige hasta que la revisión no detecta ningún error.</b></p>

<img src="docs/four-systems.png" width="100%" alt="La misma página de reserva de vuelos en cuatro versiones, según Apple Human Interface Guidelines, Google Material Design 3, Microsoft Fluent 2 e IBM Carbon. Los vuelos y los precios son iguales; cambian la navegación, la densidad, las esquinas y los estados seleccionados">

Una misma página de reservas ficticia, hecha cuatro veces con las guías incluidas en daVinci. Ninguna versión tiene errores en la revisión de daVinci, en tres anchos y con tema claro y oscuro. Las capturas se hicieron en un Mac, así que la página de Fluent usa una fuente del sistema en lugar de Segoe UI. [Mira las páginas o revísalas tú mismo](docs/four-systems/README.md).

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/before-after.png">
  <img src="docs/check.gif" width="100%" alt="daVinci revisa dos veces la misma página de pedidos. Antes: 26 sobre 100 y 40 errores, con la navegación, las tarjetas y la tabla fuera de la pantalla del teléfono. Después: 100 sobre 100 y 0 errores, con todos los pedidos legibles">
</picture>

Primero, una página de ejemplo con fallos comunes puestos a propósito; después, la misma página rehecha con IBM Carbon. Es la salida real de daVinci, abreviada. Las cifras abarcan tres anchos, con tema claro y oscuro, y los recuadros rojos son errores que encontró en el teléfono. [Pruébalo tú mismo](docs/example/README.md).

## Revisar cualquier página

```bash
npx davinci-ui-agent check your-site.com
```

Abre la página con anchos de escritorio, tableta y teléfono, y da una puntuación sobre 100, qué corregir y capturas con los fallos marcados en rojo. No hace falta `DESIGN.md`, cuenta ni modelo de IA. De forma predeterminada, un tamaño de letra, un espaciado o un radio solo cuenta como fallo si ninguno de los cuatro sistemas lo usa. Añade `--system apple`, `material`, `fluent` o `carbon` para comparar con uno solo.

También admite `localhost:3000` y archivos HTML, y sigue el `DESIGN.md` de tu proyecto si existe. El informe y las capturas se guardan en `davinci-check/`. La puntuación abarca lo que un script puede medir, no si el diseño es bueno. Todas las opciones: `npx davinci-ui-agent check --help`. Este comando necesita Node.js 20 o posterior, y Chrome, Edge o el Chromium de Playwright.

## Instalación

**Claude Code**

```
/plugin install davinci-ui --marketplace Leo1968/daVinci-ui
```

**Codex, Muse Code, Antigravity, Kimi Code, Qwen Code**

```bash
npx davinci-ui-agent
```

Después, pide una página:

```
Pide a davinci que cree una página de lista de pedidos. El equipo de soporte consulta cientos de pedidos al día
```

Para versiones anteriores, un solo proyecto, claude.ai o solo el skill, consulta [Otras formas de instalarlo](#otras-formas-de-instalarlo).

## Revisión automática en Claude Code

Está desactivada de forma predeterminada. Para activarla, ejecuta esto en la carpeta de tu proyecto:

```bash
npx davinci-ui-agent auto on
```

Cuando Claude Code cambia una página, incluso mediante un comando Bash, daVinci la abre antes de que Claude termine y le devuelve los errores para que los corrija, tres veces como máximo por petición. Los errores que se dejaron a propósito no se vuelven a señalar. Revisa los archivos HTML editados y los que cargan un estilo o script editado. Si tus páginas las genera un servidor de desarrollo, indica la dirección: `npx davinci-ui-agent auto on --url localhost:3000`.

Cada revisión tarda unos segundos, y corregir errores consume tokens adicionales. Para desactivarla: `npx davinci-ui-agent auto off`. Después de actualizar daVinci, vuelve a ejecutar `auto on` para usar la versión nueva.

## Qué hace

- **Elige un sistema de diseño y lo deja por escrito.** Apple HIG, Material 3, Fluent 2 o IBM Carbon, el que mejor encaje con tu producto. Las reglas van en el archivo `DESIGN.md` de tu proyecto, así que las páginas siguientes también las cumplen. El movimiento sigue las mismas reglas: cada sistema define tres duraciones, y daVinci incluye guías para las animaciones de entrada, los efectos de desplazamiento y la reducción del movimiento. Para las necesidades de marca que van más allá de los cuatro sistemas, hay opciones documentadas que cubren las fuentes de marca, la paleta de tinta de Flexoki y Fluent Emoji.
- **Revisa la página ya mostrada.** La abre con anchos de escritorio, tableta y teléfono y busca desbordamientos, solapamientos, desalineaciones, contraste insuficiente, zonas táctiles demasiado pequeñas, textos que nunca aparecen, botones que crecen al pasar el ratón y desplazan lo demás, transiciones que animan la maquetación y fallos similares. También señala hábitos de las páginas generadas, como el texto con degradado, sin bajar la puntuación.
- **Corrige y vuelve a revisar.** Sigue hasta que no quedan errores. Si se atasca, se detiene y te dice qué falta.

![Una página de ejemplo de seguimiento de camiones con anchos de escritorio, tableta y teléfono](docs/three-widths.png)

## Otras formas de instalarlo

**Claude Code**

En versiones anteriores, hazlo en dos pasos: `/plugin marketplace add Leo1968/daVinci-ui` y luego `/plugin install davinci-ui@leo1968`.

**Codex, Muse Code, Antigravity, Kimi Code, Qwen Code**

También puedes descargarlo primero: `git clone https://github.com/Leo1968/daVinci-ui` y luego `node daVinci-ui/install.mjs`. El instalador detecta qué herramientas tienes y configura cada una. Usa `--dry-run` para ver qué archivos escribiría, `--project .` para instalarlo en un solo proyecto y `--tool codex,muse` para elegir las herramientas.

El agente se llama `davinci` en todas las herramientas. En Kimi Code, también puedes iniciarlo con `kimi --agent davinci`.

**Solo el skill, con skills.sh**

```bash
npx skills add Leo1968/daVinci-ui
```

Funciona con todas las herramientas compatibles con el comando `skills`. Instala el skill de diseño y revisión, pero no el agente davinci.

**DeepSeek, GLM y otros modelos**

Son modelos, no herramientas. Conecta uno a alguna de las herramientas anteriores, como Claude Code, siguiendo las instrucciones del proveedor del modelo, y luego instala daVinci en esa herramienta.

**claude.ai**

En la página de plugins, elige «Add» y luego «Add marketplace», escribe `Leo1968/daVinci-ui` y añade daVinci UI. El chat web solo carga el skill, no el agente. Cowork y Claude Code cargan ambos.

## Uso

```
Pide a davinci que cree una página de lista de pedidos. El equipo de soporte consulta cientos de pedidos al día
Pide a davinci que revise todas las páginas de http://localhost:3000. Enumera los problemas sin cambiar el código
Pide a davinci que defina un sistema de diseño para este proyecto, color de marca #0b6e4f
```

## Requisitos

- Node.js 18 o posterior. Para revisar páginas hace falta Node.js 20 o posterior.
- Playwright, para las revisiones con capturas de pantalla. Si no está, el script muestra el comando para instalarlo en tu proyecto.
- Un modelo que admita imágenes, para el paso en que daVinci mira las capturas de pantalla. Con un modelo solo de texto, las revisiones automáticas siguen funcionando.
- Las revisiones automáticas solo funcionan con páginas web. Una aplicación nativa puede usar las reglas de diseño, pero tendrás que aportar las capturas.

**Idioma:** daVinci responde en tu idioma. Los mensajes de los scripts y `DESIGN.md` están en inglés (por defecto) y en chino (`--lang zh`). Para otros idiomas, el agente tiene la instrucción de traducir el texto de `DESIGN.md`.

## Qué lee, escribe y ejecuta

- **Al instalar:** copia los archivos del skill y del agente en las carpetas de configuración de las herramientas elegidas. También elimina sus propios archivos de agente de la versión 1.3.0 y anteriores, llamados `daVinci`. No cambia ningún otro archivo y omite una herramienta que ya tenga otro agente con el mismo nombre.
- **Al usarlo:** crea `DESIGN.md` y `design/` en tu proyecto, añade un bloque de reglas marcado a `AGENTS.md` y `CLAUDE.md`, y una línea a `.gitignore`. No sobrescribe un `DESIGN.md` existente.
- **Con la revisión automática activada:** añade hooks a `.claude/settings.local.json` en ese proyecto y guarda una copia del programa de revisión (unos 14 MB) en `~/.claude/davinci-ui/`. En un proyecto de Git, también añade ese archivo de ajustes a `.git/info/exclude`, para que no se confirme por error. `auto off` elimina los hooks y esa línea, y también la copia si ningún otro proyecto la usa.
- **Ejecución:** abre las páginas que indiques en un navegador de tu equipo y hace capturas de pantalla, que los scripts guardan solo en tu equipo.
- **Red:** los scripts no recopilan datos ni envían nada a ningún servidor. Solo abren las páginas que pidas.

## Desinstalación

Ejecuta `npx davinci-ui-agent --uninstall`. En Claude Code, usa `/plugin uninstall davinci-ui@leo1968`. Si activaste la revisión automática, ejecuta antes `npx davinci-ui-agent auto off` en cada uno de esos proyectos. Los archivos `DESIGN.md` y `design/` de tus proyectos se conservan.

## Mantenimiento

Para avisar de un problema o proponer un cambio, consulta [CONTRIBUTING.md](CONTRIBUTING.md) (en inglés).

- Para cambiar el comportamiento del agente, edita `templates/davinci.md` y ejecuta `node build.mjs`.
- Para cambiar los valores de diseño, edita `skills/frontend-ui-design-system/assets/presets/` y luego ejecuta `node skills/frontend-ui-design-system/scripts/selftest.mjs`.
- Para publicar una versión nueva, sube `version` tanto en `plugin.json` como en `package.json`. Si no, los usuarios actuales no recibirán la actualización. Después, ejecuta `npm publish`, porque `npx davinci-ui-agent` instala la versión publicada en npm.

## Licencia

MIT. Consulta en [NOTICE.md](NOTICE.md) las fuentes y licencias de los valores de terceros. Este proyecto no está afiliado a Apple, Google, Microsoft ni IBM.
