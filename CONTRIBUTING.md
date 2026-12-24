# Contributing to ColorCalc

This extension uses TypeScript and the VS Code API. Use Node.js 22 (matching the project's Node.js type definitions), npm and Visual Studio Code 1.103.0 or later.

## Local development

Clone the repository, open its root in VS Code and run:

```sh
npm ci
npm run compile
npm run lint
```

Press F5 to launch the **Run Extension** debug configuration, which starts an Extension Development Host with the local source build. In that window, open a CSS document. Edit the source and reload the development host after rebuilding; `npm run watch` can keep the JavaScript build up to date.

## Test and review

```sh
npm run test:unit
```

These headless tests compile and exercise the HSL parser and production extension activation using a mocked VS Code editor API. They check decoration colors and ranges, editor changes and cleanup; they do not render VS Code.

```sh
npm test
```

The test script compiles and lints the project before running the VS Code Electron harness. On first run, it needs network access to download VS Code; Linux also needs a working desktop display or virtual X11 display. A standard headless shell alone is insufficient. The current integration suite is a scaffold smoke test, not coverage of the rendered editor. A build or lint pass is not equivalent to a VS Code extension test pass.

For a real manual preview check, create a local CSS file containing:

```css
:root {
  --seed: 120;
}
.test {
  color: hsl(var(--seed), 100%, 50%);
  background: hsl(calc(var(--seed) + 120), 100%, 50%);
}
```

The first expression should be highlighted green and the second blue. Change `--seed` to `0`; the highlights should change to red and green respectively. Remove the second expression and check that its highlight disappears. Repeat in SCSS or LESS if the change affects language detection.

## Project map

| Path | Purpose |
| --- | --- |
| `src/extension.ts` | Extension activation and inline decorations |
| `src/hsl.ts` | HSL expression evaluation |
| `tests/` | Headless parser and mocked editor API regression tests |
| `src/test/extension.test.ts` | VS Code test suite |
| `package.json`, `package-lock.json` | Extension metadata, build scripts and locked dependencies |
| `tsconfig.json`, `eslint.config.mjs` | Compiler and lint configuration |
| `.vscode-test.mjs` | VS Code test configuration |
| `.vscode/launch.json` | Extension Development Host launch configuration |
| `out/` | Generated JavaScript; do not edit or commit |
| `colorcalc-0.0.1.vsix` | Bundled installable package |

Keep changes focused. Add regression tests for bug fixes, record the commands you actually ran and identify any manual checks you could not perform. When reporting a preview bug, include the smallest relevant CSS snippet, the expected color, the actual color and the VS Code version; avoid sharing private stylesheets.
