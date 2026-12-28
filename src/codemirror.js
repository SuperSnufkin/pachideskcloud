import { basicSetup, EditorView } from 'codemirror';
import { keymap } from '@codemirror/view';
import { Compartment } from '@codemirror/state';
import { indentWithTab } from '@codemirror/commands';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { css } from '@codemirror/lang-css';
import { python } from '@codemirror/lang-python';
import { markdown } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';
const L = n => /\.html?$/i.test(n) ? html() : /\.(m?js|json|ts)$/i.test(n) ? javascript() : /\.css$/i.test(n) ? css() : /\.py$/i.test(n) ? python() : /\.md$/i.test(n) ? markdown() : [];
export function create(parent, doc, name, dark, onchange, onsave) {
  const lang = new Compartment(), v = new EditorView({ parent, doc, extensions: [basicSetup, lang.of(L(name)), keymap.of([indentWithTab, { key: 'Mod-s', run: () => (onsave(), true) }]), EditorView.lineWrapping, dark ? oneDark : [], EditorView.updateListener.of(u => { if (u.docChanged) onchange(); }), EditorView.theme({ '&': { height: '100%', fontSize: '14.5px' }, '.cm-scroller': { fontFamily: '"DejaVu Sans Mono","Noto Sans Mono","Roboto Mono",ui-monospace,monospace' } })] });
  return { get: () => v.state.doc.toString(), set: t => v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: t } }), rename: n => v.dispatch({ effects: lang.reconfigure(L(n)) }), focus: () => v.focus(), destroy: () => v.destroy() };
}
