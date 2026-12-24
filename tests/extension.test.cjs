const assert = require('node:assert/strict');
const { test } = require('node:test');
const Module = require('node:module');

// Exercise the compiled production entry point with only the VS Code API mocked.
// These tests inspect editor decorations; they do not render the VS Code UI.
const expression = 'hsl(calc(var(--base) - 120), 100%, 50%)';
function editor(text, languageId = 'css') {
  return {
    document: {
      text, languageId,
      getText() { return this.text; },
      positionAt(offset) {
        const lines = this.text.slice(0, offset).split('\n');
        return { line: lines.length - 1, character: lines.at(-1).length };
      }
    },
    decorations: new Map(),
    setDecorations(type, options) {
      assert.equal(type.disposed, false);
      this.decorations.set(type, options.map(option => option.range));
    },
  };
}

function harness(initial) {
  const created = [];
  const context = { subscriptions: [] };
  const editorEvents = new Set();
  const documentEvents = new Set();
  function subscribe(set, fn, _, subscriptions) {
    set.add(fn);
    const disposable = { dispose() { set.delete(fn); } };
    subscriptions.push(disposable);
    return disposable;
  }
  const api = {
    Range: class { constructor(start, end) { this.start = start; this.end = end; } },
    commands: { registerCommand() { return { dispose() {} }; } },
    window: {
      activeTextEditor: initial,
      onDidChangeActiveTextEditor: (...args) => subscribe(editorEvents, ...args),
      createTextEditorDecorationType(options) {
        const type = {
          options, disposed: false,
          dispose() { this.disposed = true; }
        };
        created.push(type);
        return type;
      }
    },
    workspace: { onDidChangeTextDocument: (...args) => subscribe(documentEvents, ...args) }
  };
  const entry = require.resolve('../out/extension.js');
  delete require.cache[entry];
  const oldLoad = Module._load;
  let extension;
  try {
    Module._load = function (id, ...args) {
      return id === 'vscode' ? api : oldLoad.call(this, id, ...args);
    };
    extension = require(entry);
  } finally { Module._load = oldLoad; }
  extension.activate(context);
  return {
    visible(e) {
      return [...e.decorations.entries()].filter(([type]) => !type.disposed);
    },
    edit(e, text) {
      e.document.text = text;
      for (const fn of documentEvents) { fn({ document: e.document }); }
    },
    switch(e) {
      api.window.activeTextEditor = e;
      for (const fn of editorEvents) { fn(e); }
    },
    unload() {
      extension.deactivate();
      for (const item of context.subscriptions) { item.dispose(); }
      assert.equal(editorEvents.size, 0);
      assert.equal(documentEvents.size, 0);
    },
    created
  };
}

test('extension activation applies blue to the exact negative-hue expression', () => {
  const e = editor(':root { --base: 0; }\n.card { color: ' + expression + '; }');
  const h = harness(e);
  const [[type, ranges]] = h.visible(e);
  assert.equal(type.options.backgroundColor, 'rgba(0,0,255,1)');
  assert.equal(type.options.color, '#fff');
  assert.equal(ranges.length, 1);
  assert.deepEqual(ranges[0].start, { line: 1, character: 15 });
  assert.deepEqual(ranges[0].end, { line: 1, character: 15 + expression.length });
  h.unload();
});

test('extension reacts to edits, skips unresolved expressions and removes stale decorations', () => {
  const e = editor(':root { --base: 0; } ' + expression + '\nhsl(var(--missing), 100%, 50%)');
  const h = harness(e);
  assert.equal(h.visible(e).length, 1);
  h.edit(e, ':root { --base: 240; } ' + expression);
  const [[type]] = h.visible(e);
  assert.equal(type.options.backgroundColor, 'rgba(0,255,0,1)');
  assert.equal(type.options.color, '#000');
  assert.equal(h.created[0].disposed, true);
  h.edit(e, expression);
  assert.equal(h.visible(e).length, 0);
  h.unload();
});

test('editor switches update supported languages and ignore unrelated text or edits', () => {
  const e = editor(':root { --base: 0; } ' + expression, 'plaintext');
  const h = harness(e);
  assert.equal(h.created.length, 0);
  const scss = editor(':root { --base: 0; } ' + expression, 'scss');
  h.switch(scss);
  assert.equal(h.visible(scss).length, 1);
  const less = editor(':root { --base: 240; } ' + expression, 'less');
  h.edit(less, less.document.text);
  assert.equal(h.created.length, 1);
  h.switch(less);
  assert.equal(h.visible(less)[0][0].options.backgroundColor, 'rgba(0,255,0,1)');
  h.switch(e);
  assert.equal(h.visible(e).length, 0);
  h.unload();
});

test('extension unload disposes any live decoration types with its subscriptions', () => {
  const e = editor(':root { --base: 0; } ' + expression);
  const h = harness(e);
  assert.equal(h.visible(e).length, 1);
  h.unload();
  assert.ok(h.created.every(type => type.disposed));
  assert.equal(h.visible(e).length, 0);
});
