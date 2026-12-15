# Guía de LaTeX en Windows: mi entorno

Esta guía describe lo que tengo instalado y cómo trabajo con LaTeX en mi equipo (Windows 11). Los datos salen de revisar la máquina el 03/12/2026. Al final hay una lista de problemas que me he encontrado, con su solución.

## 1. Resumen rápido

| Pieza | Qué uso | Versión / ubicación |
|---|---|---|
| Distribución de TeX | **MiKTeX** (instalación de usuario, sin administrador) | 25.12, instalada el 01/12/2026, en `C:\Users\<usuario>\AppData\Local\Programs\MiKTeX` |
| Motor de compilación | **pdfLaTeX** (`pdflatex`) | pdfTeX 4.23 |
| Otros motores disponibles | `xelatex`, `lualatex` | vienen con MiKTeX, no los uso |
| Automatizador | `latexmk -pdf` | MiKTeX lo trae, pero necesita Perl (ver sección 6) |
| Editor | **VS Code** | solo con la extensión `tomoki1207.pdf` (visor de PDF) |
| Editor alternativo | **TeXworks** | viene con MiKTeX |
| Python (figuras y generación de `.tex`) | Python 3.11 | matplotlib, numpy, pandas, scipy, openpyxl, nbconvert, jupyter |
| Control de versiones | Git | |

También tengo un **TinyTeX** antiguo (TeX Live 2025) en `%APPDATA%\TinyTeX` (579 MB). Con él compilé hasta el 30/11/2026. Ya no está en el PATH, pero sigue en disco.

## 2. Instalar MiKTeX

1. Descargar el instalador desde <https://miktex.org/download> (la versión "Basic MiKTeX Installer" es suficiente).
2. Elegir **"Install MiKTeX only for me"**. Así no hacen falta permisos de administrador.
3. En la opción de instalar paquetes que faltan, elegir **"Ask me first"** o **"Yes"**. Recomiendo **"Yes"**: así MiKTeX descarga solo los paquetes que le faltan al compilar y no se detiene a preguntar. Yo tengo "preguntar" y me da problemas desde la terminal (sección 6).
4. Comprobar que el PATH incluye `...\MiKTeX\miktex\bin\x64\`. En una terminal nueva:

```powershell
pdflatex --version
miktex --version
```

5. Hacer el primer chequeo de actualizaciones. Sin él, MiKTeX avisa de un "major issue":

```powershell
mpm --update-db
mpm --update
```

### Configuración de MiKTeX que tengo ahora

| Ajuste | Valor |
|---|---|
| Tipo de instalación | Usuario (`SharedSetup: no`, `AdminMode: no`) |
| Instalación automática de paquetes (`[MPM]AutoInstall`) | `2` = preguntar antes de instalar |
| Actualizaciones | Nunca comprobadas |
| Tamaño en disco | unos 960 MB |

Para cambiar la instalación automática a "siempre":

```powershell
initexmf --set-config-value=[MPM]AutoInstall=1
```

## 3. Documentos que compilo

- **Clase:** siempre `article`, en A4. Uso 10, 11 o 12 pt; la mayoría va en 12 pt.
- **Idioma:** español (`babel` con `spanish`).
- **Figuras:** PDF generados con matplotlib e incluidos con `graphicx`.
- **Bibliografía:** no uso BibTeX ni biblatex en este repositorio, porque no hay ningún `.bib`.
- **Estructura habitual:** tengo unos 27 `.tex` entre trabajos, guías de repaso, debates y un par de diagramas TikZ (`work\logirail`).

### Preámbulo base

Este preámbulo se repite en casi todos mis documentos. Es el de `trabajo1.tex` de Renta Fija:

```latex
\documentclass[a4paper,12pt]{article}
\usepackage[utf8]{inputenc}
\usepackage[T1]{fontenc}
\usepackage{lmodern}
\usepackage{geometry}
\usepackage{setspace}
\usepackage{fancyhdr}
\usepackage{hyperref}
\usepackage{amsmath}
\usepackage{amsfonts}
\usepackage{amssymb}
\usepackage{mathtools}
\usepackage{float}
\usepackage{tabularx}
\usepackage{enumitem}
\usepackage{graphicx}
\usepackage{ragged2e}
\usepackage[spanish]{babel}
\usepackage{booktabs}
\usepackage{longtable}
\usepackage{multirow}
\usepackage{xcolor}
\usepackage{microtype}
\usepackage{caption}
\usepackage{listings}
\addto\captionsspanish{\renewcommand{\tablename}{Tabla}}
\addto\captionsspanish{\renewcommand{\figurename}{Figura}}
\captionsetup{font=small,labelfont=bf}

% Márgenes
\geometry{left=2.5cm,right=2.5cm,top=3cm,bottom=3cm}

% Encabezados y pies de página
\pagestyle{fancy}
\fancyhf{}
\renewcommand{\headrulewidth}{0pt}
\fancyfoot[C]{\thepage}

% Interlineado y justificado
\onehalfspacing
\justifying

% Hipervínculos sin recuadros de color
\hypersetup{hidelinks}
```

## 4. Paquetes de LaTeX que uso

La tabla muestra cuántos de mis documentos cargan cada paquete.

| Paquete | Para qué | Documentos |
|---|---|---|
| `inputenc` (utf8), `fontenc` (T1) | Tildes y eñes en el PDF | 25 |
| `lmodern` | Fuente Latin Modern (Computer Modern con tildes) | 23 |
| `babel` (`spanish`) | Idioma, guionado, "Índice", "Cuadro" | 23 |
| `amsmath`, `amssymb`, `amsfonts`, `mathtools` | Matemáticas | 19 |
| `xcolor` | Colores | 24 |
| `booktabs` | Tablas con `\toprule`, `\midrule`, `\bottomrule` | 24 |
| `tabularx`, `array` | Tablas con columnas de ancho ajustable | 21 |
| `longtable` | Tablas que cruzan varias páginas | 16 |
| `multirow` | Celdas combinadas en filas | 19 |
| `graphicx` | Insertar figuras PDF/PNG | 20 |
| `float` | Fijar figuras con `[H]` | 19 |
| `caption` | Estilo de los pies de figura y tabla | 19 |
| `enumitem` | Control de listas | 20 |
| `setspace` | Interlineado (`\onehalfspacing`) | 19 |
| `ragged2e` | Texto justificado (`\justifying`) | 19 |
| `geometry` | Márgenes | 19 |
| `fancyhdr` | Encabezados y pies | 19 |
| `hyperref` | Enlaces e índice clicable | 19 |
| `microtype` | Mejoras tipográficas finas | 20 |
| `textcomp` | Símbolos de texto (€, ©…) | 13 |
| `listings` | Código fuente (Python, VBA) | 7 |
| `tikz` | Diagramas (`arrows.meta`, `decorations.pathreplacing`, `calc`) | 6 |
| `tcolorbox` | Recuadros de colores | 3 |
| `todonotes` | Notas al margen y pendientes | 3 |
| `adjustbox`, `pgfcalendar` | Casos puntuales (calendario del proyecto logirail) | 1 cada uno |

### Paquetes de MiKTeX que conviene instalar de una vez

MiKTeX instala por demanda, pero así evitas interrupciones al compilar por primera vez. Si uno de los nombres da error, déjalo para la instalación automática:

```powershell
mpm --install=caption
mpm --install=enumitem
mpm --install=fancyhdr
mpm --install=setspace
mpm --install=microtype
mpm --install=mathtools
mpm --install=multirow
mpm --install=todonotes
mpm --install=adjustbox
mpm --install=ltxcmds
```

Con MiKTeX ya vienen, entre otros, `amsmath`, `babel-spanish`, `booktabs`, `geometry`, `graphics`, `hyperref`, `lm`, `listings`, `pgf` (TikZ), `ragged2e`, `tcolorbox`, `xcolor`, `latexmk` y `biber`.

## 5. Cómo compilo

### Compilación directa

Un documento con índice o referencias cruzadas necesita **dos pasadas**:

```powershell
pdflatex -interaction=nonstopmode -halt-on-error trabajo1.tex
pdflatex -interaction=nonstopmode -halt-on-error trabajo1.tex
```

### Con latexmk

Es lo que usan mis scripts de construcción. Repite pasadas y ejecuta las herramientas auxiliares por sí solo:

```powershell
latexmk -pdf trabajo1.tex
```

Para borrar los ficheros intermedios (`.aux`, `.log`…) conservando el PDF:

```powershell
latexmk -c
```

### Flujo completo de un trabajo de Renta Fija

Está documentado al inicio de `build_t1_tex.py`:

1. Ejecutar el cuaderno `t1.ipynb`. Genera las figuras (`fig_*.pdf`) y `t1_resultados.json`.
2. `python build_t1_tex.py` genera el `.tex` a partir de los resultados.
3. `latexmk -pdf trabajo1.tex` produce el PDF.

## 6. Problemas que me he encontrado

### `latexmk` no funciona con MiKTeX

Mensaje:

> MiKTeX could not find the script engine 'perl' which is required to execute 'latexmk'.

MiKTeX trae `latexmk`, pero no incluye Perl. Con TinyTeX funcionaba porque este lleva su propio Perl. Hay tres soluciones:

1. Instalar **Strawberry Perl** (<https://strawberryperl.com>). Es la más cómoda y deja `latexmk` funcionando.
2. Usar `texify`, que viene con MiKTeX y no necesita Perl:

   ```powershell
   texify --pdf --run-viewer trabajo1.tex
   ```

3. Compilar con `pdflatex` dos veces (sección 5).

### Falta un archivo `.sty` al compilar desde terminal

Ejemplo real: `File 'ltxcmds.sty' not found`. Con `AutoInstall=2`, MiKTeX necesita preguntar. En una ventana puede hacerlo, pero en una terminal sin interacción o con `-interaction=nonstopmode` se detiene. Soluciones:

- Cambiar a instalación automática (sección 2).
- Instalar el paquete a mano, por ejemplo `mpm --install=ltxcmds`.
- Añadir el flag `--enable-installer` a la compilación.

### Aviso "you have not checked for MiKTeX updates"

Es solo un aviso, pero aparece al final de cada ejecución. Se quita con `mpm --update-db` y `mpm --update`.

### Dos distribuciones a la vez

Si tienes MiKTeX y TinyTeX, el PATH decide cuál se usa. Para saber cuál responde:

```powershell
Get-Command pdflatex | Select-Object Source
```

El log de compilación lo indica en la primera línea (`MiKTeX` o `TeX Live`). Conviene dejar solo una.

## 7. Recomendaciones para quien empieza

Estas son sugerencias mías; no las tengo configuradas ahora mismo.

- **Editor:** en VS Code, instalar la extensión **LaTeX Workshop** (`James-Yu.latex-workshop`). Compila al guardar y muestra el PDF al lado. Hoy en mi VS Code solo tengo un visor de PDF.
- **Perl:** instalarlo desde el principio si se va a usar `latexmk`.
- **Instalación de paquetes:** activar "siempre" en MiKTeX para no tener errores de paquetes ausentes.
- **Archivos temporales:** añadir al `.gitignore` los generados al compilar: `*.aux`, `*.log`, `*.out`, `*.toc`, `*.fls`, `*.fdb_latexmk`.
- **Plantilla:** partir del preámbulo de la sección 3, que ya resuelve el idioma, las tildes, los márgenes y el estilo de tablas y figuras.
