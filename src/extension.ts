// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

// Hilfsfunktion: HSL-String parsen und berechnen
function parseAndEvalHSL(expr: string, variables: Record<string, number> = {}): {r: number, g: number, b: number} | null {
	console.log('[ColorCalc] parseAndEvalHSL input:', expr);
	// Zwei Regex: mit calc(var(--seed) + X) und mit var(--seed)
	const hslCalcRegex = /hsl\(calc\(var\((--[\w-]+)\)\s*([+\-*/])\s*(\d+)\),\s*(\d+)%?,\s*(\d+)%?\)/i;
	const hslVarRegex = /hsl\(var\((--[\w-]+)\),\s*(\d+)%?,\s*(\d+)%?\)/i;
	let match = hslCalcRegex.exec(expr);
	if (match) {
		const varName = match[1];
		const op = match[2];
		const opValue = parseFloat(match[3]);
		const h = variables[varName] !== undefined ? variables[varName] : 0;
		let hue = h;
		switch (op) {
			case '+': hue = h + opValue; break;
			case '-': hue = h - opValue; break;
			case '*': hue = h * opValue; break;
			case '/': hue = h / opValue; break;
		}
		const s = parseFloat(match[4]);
		const l = parseFloat(match[5]);
		const rgb = hslToRgb(hue, s, l);
		console.log(`[ColorCalc] Ergebnis für ${expr}:`, rgb);
		return rgb;
	}
	match = hslVarRegex.exec(expr);
	if (match) {
		const varName = match[1];
		const h = variables[varName] !== undefined ? variables[varName] : 0;
		const s = parseFloat(match[2]);
		const l = parseFloat(match[3]);
		const rgb = hslToRgb(h, s, l);
		console.log(`[ColorCalc] Ergebnis für ${expr}:`, rgb);
		return rgb;
	}
	console.log('[ColorCalc] Kein Match für HSL-Ausdruck:', expr);
	return null;
	// HSL zu RGB
	function hslToRgb(h: number, s: number, l: number) {
		s /= 100; l /= 100;
		const k = (n: number) => (n + h / 30) % 12;
		const a = s * Math.min(l, 1 - l);
		const f = (n: number) => l - a * Math.max(-1, Math.min(Math.min(k(n) - 3, 9 - k(n)), 1));
		return { r: Math.round(255 * f(0)), g: Math.round(255 * f(8)), b: Math.round(255 * f(4)) };
	}
}

// DocumentColorProvider für HSL mit calc/var
class HSLCalcColorProvider implements vscode.DocumentColorProvider {
	provideDocumentColors(document: vscode.TextDocument): vscode.ProviderResult<vscode.ColorInformation[]> {
		const text = document.getText();
		// Suche alle CSS-Variablen-Definitionen wie --seed: 123;
		const varRegex = /(--[\w-]+)\s*:\s*([\d.]+)/g;
		const variables: Record<string, number> = {};
		let varMatch: RegExpExecArray | null;
		while ((varMatch = varRegex.exec(text))) {
			variables[varMatch[1]] = parseFloat(varMatch[2]);
		}
		console.log('[ColorCalc] Gefundene Variablen:', variables);

		// Erkenne auch --test: hsl(...)
		// Erkenne beide Varianten
		const regex = /hsl\(calc\(var\((--[\w-]+)\)\s*([+\-*/])\s*(\d+)\),\s*(\d+)%?,\s*(\d+)%?\)|hsl\(var\((--[\w-]+)\),\s*(\d+)%?,\s*(\d+)%?\)/gi;
		const result: vscode.ColorInformation[] = [];
		let match: RegExpExecArray | null;
		let count = 0;
		while ((match = regex.exec(text))) {
			// Range nur auf den hsl-Ausdruck, nicht auf die ganze Zeile
			const start = match.index;
			const end = start + match[0].length;
			const startPos = document.positionAt(start);
			const endPos = document.positionAt(end);
			const rgb = parseAndEvalHSL(match[0], variables);
			if (rgb) {
				result.push(new vscode.ColorInformation(
					new vscode.Range(startPos, endPos),
					new vscode.Color(rgb.r / 255, rgb.g / 255, rgb.b / 255, 1)
				));
				console.log(`[ColorCalc] Color gefunden: ${match[0]} → rgb(${rgb.r},${rgb.g},${rgb.b}) @ ${start}-${end}`);
				count++;
			} else {
				console.log(`[ColorCalc] Kein gültiges RGB für: ${match[0]}`);
			}
		}
		console.log(`[ColorCalc] Insgesamt ${count} HSL-Farben im Dokument gefunden.`);
		return result;
	}
	provideColorPresentations(color: vscode.Color, context: { document: vscode.TextDocument, range: vscode.Range }): vscode.ProviderResult<vscode.ColorPresentation[]> {
		// Zeige als rgb()
		const r = Math.round(color.red * 255);
		const g = Math.round(color.green * 255);
		const b = Math.round(color.blue * 255);
		const label = `rgb(${r}, ${g}, ${b})`;
		const presentation = new vscode.ColorPresentation(label);
		return [presentation];
	}
}

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
	console.log('Congratulations, your extension "colorcalc" is now active!');

	// Command bleibt erhalten
	const disposable = vscode.commands.registerCommand('colorcalc.helloWorld', () => {
		vscode.window.showInformationMessage('Hello World from ColorCalc!');
	});
	context.subscriptions.push(disposable);

	// Kein ColorProvider mehr registrieren, damit keine Standard-Farbvorschau erscheint

	// Inline-Background-Highlight für erkannte HSL-Ausdrücke
	const decorationTypeMap: Map<string, vscode.TextEditorDecorationType> = new Map();

	function updateDecorations(editor: vscode.TextEditor) {
		if (!editor) return;
		const text = editor.document.getText();
		// Variablen extrahieren
		const varRegex = /(--[\w-]+)\s*:\s*([\d.]+)/g;
		const variables: Record<string, number> = {};
		let varMatch: RegExpExecArray | null;
		while ((varMatch = varRegex.exec(text))) {
			variables[varMatch[1]] = parseFloat(varMatch[2]);
		}
		// Alle HSL-Ausdrücke finden
		const regex = /hsl\(calc\(var\((--[\w-]+)\)\s*([+\-*/])\s*(\d+)\),\s*(\d+)%?,\s*(\d+)%?\)|hsl\(var\((--[\w-]+)\),\s*(\d+)%?,\s*(\d+)%?\)/gi;
		let match: RegExpExecArray | null;
		const decos: { [key: string]: vscode.DecorationOptions[] } = {};
		while ((match = regex.exec(text))) {
			const start = match.index;
			const end = start + match[0].length;
			const range = new vscode.Range(editor.document.positionAt(start), editor.document.positionAt(end));
			const rgb = parseAndEvalHSL(match[0], variables);
			if (rgb) {
				const bgColor = `rgba(${rgb.r},${rgb.g},${rgb.b},1)`;
				// Textfarbe bestimmen (schwarz oder weiß, je nach Helligkeit)
				const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
				const fgColor = brightness > 128 ? '#000' : '#fff';
				const key = `${bgColor}|${fgColor}`;
				if (!decos[key]) decos[key] = [];
				decos[key].push({ range });
			}
		}
		// Decorations setzen
		for (const [key, options] of Object.entries(decos)) {
			const [bgColor, fgColor] = key.split('|');
			let decoType = decorationTypeMap.get(key);
			if (!decoType) {
				decoType = vscode.window.createTextEditorDecorationType({
					backgroundColor: bgColor,
					color: fgColor,
					borderRadius: '2px',
					isWholeLine: false
				});
				decorationTypeMap.set(key, decoType);
			}
			editor.setDecorations(decoType, options);
		}
		// Nicht mehr genutzte Decorations entfernen
		for (const [key, decoType] of decorationTypeMap.entries()) {
			if (!decos[key]) {
				decoType.dispose();
				decorationTypeMap.delete(key);
			}
		}
	}

	// Bei Editor- und Dokument-Änderungen aktualisieren
	vscode.window.onDidChangeActiveTextEditor(editor => {
		if (editor && ['css', 'scss', 'less'].includes(editor.document.languageId)) {
			updateDecorations(editor);
		}
	}, null, context.subscriptions);
	vscode.workspace.onDidChangeTextDocument(event => {
		const editor = vscode.window.activeTextEditor;
		if (editor && event.document === editor.document && ['css', 'scss', 'less'].includes(editor.document.languageId)) {
			updateDecorations(editor);
		}
	}, null, context.subscriptions);
	// Initial
	if (vscode.window.activeTextEditor && ['css', 'scss', 'less'].includes(vscode.window.activeTextEditor.document.languageId)) {
		updateDecorations(vscode.window.activeTextEditor);
	}
}

// This method is called when your extension is deactivated
export function deactivate() {}
