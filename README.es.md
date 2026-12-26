# daVinci UI

[English](README.md) | [简体中文](README.zh.md) | [日本語](README.ja.md) | [Français](README.fr.md) | **Español**

daVinci es un agente que crea interfaces y también las revisa. Elige para tu producto uno de cuatro sistemas de diseño públicos (Apple HIG, Material 3, Fluent 2 o IBM Carbon), lo deja escrito en el archivo `DESIGN.md` de tu proyecto y desarrolla a partir de él. Después muestra la página en un navegador real con anchos de escritorio, tableta y teléfono, detecta desbordamientos, solapamientos, desalineaciones, contraste insuficiente y problemas similares, y los corrige.

![Una página de ejemplo de seguimiento de camiones con anchos de escritorio, tableta y teléfono](docs/three-widths.png)

## Instalación

**Claude Code**

```
/plugin install davinci-ui --marketplace Leo1968/daVinci-ui
```

En versiones anteriores, hazlo en dos pasos: `/plugin marketplace add Leo1968/daVinci-ui` y luego `/plugin install davinci-ui@leo1968`.

**Codex, Muse Code, Antigravity, Kimi Code, Qwen Code**

```bash
npx github:Leo1968/daVinci-ui
```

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

- Node.js 18 o posterior.
- Playwright, para las revisiones con capturas de pantalla. Si no está, el script muestra el comando para instalarlo en tu proyecto.
- Un modelo que admita imágenes, para el paso en que daVinci mira las capturas de pantalla. Con un modelo solo de texto, las revisiones automáticas siguen funcionando.
- Las revisiones automáticas solo funcionan con páginas web. Una aplicación nativa puede usar las reglas de diseño, pero tendrás que aportar las capturas.

**Idioma:** daVinci responde en tu idioma. Los mensajes de los scripts y `DESIGN.md` están en inglés (por defecto) y en chino (`--lang zh`). Para otros idiomas, el agente tiene la instrucción de traducir el texto de `DESIGN.md`.

## Qué lee, escribe y ejecuta

- **Al instalar:** copia los archivos del skill y del agente en las carpetas de configuración de las herramientas elegidas. También elimina sus propios archivos de agente de la versión 1.3.0 y anteriores, llamados `daVinci`. No cambia ningún otro archivo y omite una herramienta que ya tenga otro agente con el mismo nombre.
- **Al usarlo:** crea `DESIGN.md` y `design/` en tu proyecto, añade un bloque de reglas marcado a `AGENTS.md` y `CLAUDE.md`, y una línea a `.gitignore`. No sobrescribe un `DESIGN.md` existente.
- **Ejecución:** abre las páginas que indiques en un navegador de tu equipo y hace capturas de pantalla, que los scripts guardan solo en tu equipo.
- **Red:** los scripts no recopilan datos ni envían nada a ningún servidor. Solo abren las páginas que pidas.

## Desinstalación

Ejecuta `npx github:Leo1968/daVinci-ui --uninstall`. En Claude Code, usa `/plugin uninstall davinci-ui@leo1968`. Los archivos `DESIGN.md` y `design/` de tus proyectos se conservan.

## Mantenimiento

- Para cambiar el comportamiento del agente, edita `templates/davinci.md` y ejecuta `node build.mjs`.
- Para cambiar los valores de diseño, edita `skills/frontend-ui-design-system/assets/presets/` y luego ejecuta `node skills/frontend-ui-design-system/scripts/selftest.mjs`.
- Para publicar una versión nueva, sube `version` tanto en `plugin.json` como en `package.json`. Si no, los usuarios actuales no recibirán la actualización.

## Licencia

MIT. Consulta en [NOTICE.md](NOTICE.md) las fuentes y licencias de los valores de terceros. Este proyecto no está afiliado a Apple, Google, Microsoft ni IBM.
