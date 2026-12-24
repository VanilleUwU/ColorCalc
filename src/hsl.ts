// Hilfsfunktion: HSL-String parsen und berechnen
export function parseAndEvalHSL(expr: string, variables: Record<string, number> = {}): {r: number, g: number, b: number} | null {
	// Zwei Regex: mit calc(var(--seed) + X) und mit var(--seed)
	const hslCalcRegex = /hsl\(calc\(var\((--[\w-]+)\)\s*([+\-*/])\s*(\d+)\),\s*(\d+)%?,\s*(\d+)%?\)/i;
	const hslVarRegex = /hsl\(var\((--[\w-]+)\),\s*(\d+)%?,\s*(\d+)%?\)/i;
	let match = hslCalcRegex.exec(expr);
	if (match) {
		const varName = match[1];
		const op = match[2];
		const opValue = parseFloat(match[3]);
		const h = variables[varName];
		if (!Number.isFinite(h)) { return null; }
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
		return rgb;
	}
	match = hslVarRegex.exec(expr);
	if (match) {
		const varName = match[1];
		const h = variables[varName];
		if (!Number.isFinite(h)) { return null; }
		const s = parseFloat(match[2]);
		const l = parseFloat(match[3]);
		const rgb = hslToRgb(h, s, l);
		return rgb;
	}
	return null;
	// HSL zu RGB
	function hslToRgb(h: number, s: number, l: number) {
		if (!Number.isFinite(h)) { return null; }
		h = ((h % 360) + 360) % 360;
		s = Math.max(0, Math.min(100, s)) / 100;
		l = Math.max(0, Math.min(100, l)) / 100;
		const k = (n: number) => (n + h / 30) % 12;
		const a = s * Math.min(l, 1 - l);
		const f = (n: number) => l - a * Math.max(-1, Math.min(Math.min(k(n) - 3, 9 - k(n)), 1));
		return { r: Math.round(255 * f(0)), g: Math.round(255 * f(8)), b: Math.round(255 * f(4)) };
	}
}
