const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseAndEvalHSL: parse } = require('../out/hsl.js');
test('subtraction across 0 wraps hue to the equivalent positive angle', () => {
  assert.deepEqual(parse('hsl(calc(var(--base) - 120), 100%, 50%)', {'--base': 0}), {r: 0, g: 0, b: 255});
});
test('unresolved variables and non-finite arithmetic are not colors', () => {
  assert.equal(parse('hsl(var(--missing), 100%, 50%)'), null);
  assert.equal(parse('hsl(calc(var(--missing) + 1), 100%, 50%)'), null);
  assert.equal(parse('hsl(calc(var(--base) / 0), 100%, 50%)', {'--base': 120}), null);
});
test('zero is a valid seed; saturation and lightness use CSS limits', () => {
  assert.deepEqual(parse('hsl(var(--base), 100%, 50%)', {'--base': 0}), {r: 255, g: 0, b: 0});
  assert.deepEqual(parse('hsl(var(--base), 120%, 150%)', {'--base': 120}), {r: 255, g: 255, b: 255});
});
