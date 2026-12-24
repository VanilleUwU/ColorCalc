# ColorCalc

A Visual Studio Code extension that provides inline color previews for HSL expressions using CSS variables and `calc()` functions.

## Features

ColorCalc enhances your CSS/SCSS/LESS development workflow by:

- **Calculating HSL expressions in real-time** - Evaluates `calc()` operations with CSS custom properties
- **Inline color previews** - Shows calculated colors directly in your code with background highlighting
- **Smart contrast** - Automatically adjusts text color (black or white) for optimal readability
- **CSS variable support** - Reads and uses CSS variable definitions from your document

### Supported Syntax

ColorCalc recognizes and evaluates two HSL syntax patterns:

1. **HSL with calc() and variables:**
   ```css
   color: hsl(calc(var(--seed) + 30), 80%, 50%);
   ```

2. **HSL with variables only:**
   ```css
   color: hsl(var(--primary-hue), 70%, 60%);
   ```

## Usage

### Basic Example

```css
:root {
  --seed: 200;
  --accent: 30;
}

.primary {
  /* Will display as hsl(200, 70%, 50%) → light blue */
  background: hsl(var(--seed), 70%, 50%);
}

.secondary {
  /* Will display as hsl(230, 70%, 50%) → blue-purple */
  background: hsl(calc(var(--seed) + 30), 70%, 50%);
}

.tertiary {
  /* Will display as hsl(170, 70%, 50%) → cyan */
  background: hsl(calc(var(--seed) - 30), 70%, 50%);
}
```

### Advanced Example - Color System

```css
:root {
  --hue-base: 210;
  --hue-accent: 340;
}

.theme {
  /* Primary colors with variations */
  --color-primary: hsl(var(--hue-base), 80%, 50%);
  --color-primary-light: hsl(var(--hue-base), 80%, 70%);
  --color-primary-dark: hsl(calc(var(--hue-base) - 10), 80%, 30%);
  
  /* Complementary color */
  --color-complement: hsl(calc(var(--hue-base) + 180), 80%, 50%);
  
  /* Accent colors */
  --color-accent: hsl(var(--hue-accent), 90%, 60%);
  --color-accent-variant: hsl(calc(var(--hue-accent) + 20), 90%, 60%);
}
```

## Installation

### From VSIX File

1. Download the [bundled ColorCalc 0.0.1 VSIX](colorcalc-0.0.1.vsix) from this repository.
2. Open Visual Studio Code 1.103.0 or later.
3. Go to Extensions (`Ctrl+Shift+X` or `Cmd+Shift+X`), open the `...` menu and choose **Install from VSIX…**.
4. Select the downloaded file and open a CSS, SCSS or LESS document.

Alternatively, from a terminal in the folder containing the VSIX:

```sh
code --install-extension colorcalc-0.0.1.vsix
```

The bundled VSIX is the 0.0.1 build; changes to source code do not automatically update that package. Marketplace installation is not documented as available yet.

## How It Works

1. **Variable Detection**: ColorCalc scans your CSS/SCSS/LESS files for CSS custom property definitions (e.g., `--seed: 200`)
2. **Expression Parsing**: Identifies HSL color expressions that use `var()` or `calc(var())`
3. **Calculation**: Evaluates mathematical operations (+, -, *, /) with the variable values
4. **Color Conversion**: Converts the calculated HSL values to RGB
5. **Visual Preview**: Applies inline background highlighting with smart contrast text color

## Supported Operations

ColorCalc supports all standard arithmetic operators within `calc()`:

- **Addition**: `calc(var(--hue) + 30)`
- **Subtraction**: `calc(var(--hue) - 15)`
- **Multiplication**: `calc(var(--hue) * 2)`
- **Division**: `calc(var(--hue) / 2)`

## Supported File Types

- CSS (`.css`)
- SCSS (`.scss`)
- LESS (`.less`)

The extension automatically activates when you open files with these extensions.

## Configuration

ColorCalc works out of the box with no configuration required. It automatically:

- Detects CSS variable definitions in your current file
- Updates color previews as you type
- Chooses black or white text based on the calculated background brightness

## Known Limitations

- Only parses numeric CSS variables defined in the current document. Scope and cascade are not evaluated; when the same variable is defined more than once, the last matching definition is used.
- Does not resolve `@import` or external stylesheets
- Variables must be numeric values (hue in degrees)
- Only supports the two comma-separated HSL patterns above, with optional single-operator arithmetic and whole-number operands, saturation and lightness. Modern space-separated HSL, nested calculations, variable fallbacks and alpha channels are not supported.
- This is a lightweight inline preview, not a complete CSS parser or browser rendering engine.

## Requirements

- Visual Studio Code version 1.103.0 or higher

## Release Notes

### 0.0.1

Initial release of ColorCalc

- HSL expression evaluation with `calc()` and CSS variables
- Inline color preview with background highlighting
- Support for CSS, SCSS, and LESS files
- Automatic contrast text color adjustment

## Contributing

Found a bug or have a feature request? Please open an issue on the project repository. For setup instructions, a manual preview check and the current test limitations, see [Contributing](CONTRIBUTING.md).

## License

[Apache License 2.0](LICENSE)

---

**Enjoy building beautiful color systems with ColorCalc!** 🎨
