/** Ubah rumus dari editor persamaan Word (OMML) menjadi LaTeX. */
import { attr, isOn, kid, kids } from './xml';

const ACCENTS: Record<string, string> = {
  '\u0302': 'hat', '\u0303': 'tilde', '\u0304': 'bar', '\u0305': 'overline', '\u0307': 'dot', '\u0308': 'ddot',
  '\u20d7': 'vec', '\u2192': 'vec', '\u00af': 'bar', '^': 'hat', '~': 'tilde',
};
const LARGE: Record<string, string> = {
  '∑': '\\sum', '∏': '\\prod', '∫': '\\int', '∬': '\\iint', '∭': '\\iiint', '∮': '\\oint', '⋃': '\\bigcup', '⋂': '\\bigcap',
};
const FENCES: Record<string, string> = { '{': '\\{', '}': '\\}', '': '.', '‖': '\\|', '⟨': '\\langle', '⟩': '\\rangle' };
const FUNCTIONS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'log', 'ln', 'lim', 'max', 'min', 'exp', 'det', 'gcd']);
const SYMBOLS: Record<string, string> = {
  '×': '\\times ', '÷': '\\div ', '·': '\\cdot ', '∙': '\\cdot ', '−': '-', '±': '\\pm ', '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne ',
  '≈': '\\approx ', '∞': '\\infty ', '→': '\\to ', '°': '^{\\circ}', '√': '\\surd ', '∈': '\\in ', '∠': '\\angle ', '∆': '\\Delta ', '…': '\\ldots ',
};

const escape = (text: string) =>
  Array.from(text, (c) => SYMBOLS[c] ?? (c === '\\' ? '\\backslash ' : /[%#&{}_$]/.test(c) ? `\\${c}` : c === '\u00a0' ? ' ' : c)).join('');

function run(node: Element): string {
  const text = kids(node).filter((c) => c.localName === 't').map((c) => c.textContent ?? '').join('');
  const props = kid(node, 'rPr');
  const upright = attr(kid(props, 'sty'), 'val') === 'p' || isOn(kid(props, 'nor'));
  if (FUNCTIONS.has(text.trim())) return `\\${text.trim()} `;
  return upright && /[A-Za-z]{2,}|\s/.test(text) ? `\\text{${text.replace(/[\\{}$%#&_^~]/g, '')}}` : escape(text);
}

export function toLatex(node: Element): string {
  const part = (name: string) => {
    const child = kid(node, name);
    return child ? toLatex(child) : '';
  };
  const props = kid(node, `${node.localName}Pr`);
  const option = (name: string, fallback: string) => attr(kid(props, name), 'val') ?? (kid(props, name) ? '' : fallback);

  switch (node.localName) {
    case 'r':
      return run(node);
    case 'f':
      return option('type', 'bar') === 'noBar' ? `{${part('num')} \\atop ${part('den')}}` : `\\frac{${part('num')}}{${part('den')}}`;
    case 'sSup':
      return `{${part('e')}}^{${part('sup')}}`;
    case 'sSub':
      return `{${part('e')}}_{${part('sub')}}`;
    case 'sSubSup':
      return `{${part('e')}}_{${part('sub')}}^{${part('sup')}}`;
    case 'sPre':
      return `{}_{${part('sub')}}^{${part('sup')}}{${part('e')}}`;
    case 'rad':
      return part('deg') ? `\\sqrt[${part('deg')}]{${part('e')}}` : `\\sqrt{${part('e')}}`;
    case 'nary': {
      const sub = part('sub');
      const sup = part('sup');
      const sign = option('chr', '∫');
      return `${LARGE[sign] ?? escape(sign)}${sub && `_{${sub}}`}${sup && `^{${sup}}`}{${part('e')}}`;
    }
    case 'd': {
      const fence = (name: string, fallback: string) => {
        const sign = option(name, fallback);
        return FENCES[sign] ?? sign;
      };
      const inside = kids(node).filter((c) => c.localName === 'e').map(toLatex).join(escape(option('sepChr', '|')));
      return `\\left${fence('begChr', '(')}${inside}\\right${fence('endChr', ')')}`;
    }
    case 'func':
      return `${part('fName')}{${part('e')}}`;
    case 'limLow': {
      const base = part('e');
      return /^\\(lim|max|min) $/.test(base) ? `${base.trim()}\\limits_{${part('lim')}}` : `\\underset{${part('lim')}}{${base}}`;
    }
    case 'limUpp':
      return `\\overset{${part('lim')}}{${part('e')}}`;
    case 'bar':
      return `\\${option('pos', 'bot') === 'top' ? 'overline' : 'underline'}{${part('e')}}`;
    case 'acc':
      return `\\${ACCENTS[option('chr', '\u0302')] ?? 'hat'}{${part('e')}}`;
    case 'm':
      return `\\begin{matrix}${kids(node).filter((c) => c.localName === 'mr').map((row) => kids(row).map(toLatex).join(' & ')).join(' \\\\ ')}\\end{matrix}`;
    case 'eqArr':
      return `\\begin{aligned}${kids(node).filter((c) => c.localName === 'e').map(toLatex).join(' \\\\ ')}\\end{aligned}`;
    default:
      return kids(node).filter((c) => !c.localName.endsWith('Pr')).map(toLatex).join('');
  }
}
