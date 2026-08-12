// Lightweight bidirectional syntax mapping. This is regex/rule based rather
// than a full AST (a true AST layer is a larger project); it covers the
// operations in the spec's syntax mapping table.

const LATEX_TO_ALGEBRITE_RULES: Array<[RegExp, string]> = [
  [/\\int\s*(.+?)\s*\\,?\s*d([a-zA-Z])/g, 'integral($1, $2)'],
  [/\\frac\{d\}\{d([a-zA-Z])\}\((.+?)\)/g, 'd($2, $1)'],
  [/\\lim_\{([a-zA-Z])\s*\\to\s*(.+?)\}\s*(.+)/g, 'limit($3, $1, $2)'],
  [/\\frac\{(.+?)\}\{(.+?)\}/g, '($1)/($2)'],
  [/\\sqrt\{(.+?)\}/g, 'sqrt($1)'],
  [/\\cdot/g, '*'],
  [/\\times/g, '*'],
  [/\^\{(.+?)\}/g, '^($1)'],
];

export function latexToAlgebrite(latex: string): string {
  let expr = latex;
  for (const [pattern, replacement] of LATEX_TO_ALGEBRITE_RULES) {
    expr = expr.replace(pattern, replacement);
  }
  return expr.trim();
}

const ALGEBRITE_TO_TIBASIC_RULES: Array<[RegExp, string]> = [
  [/\bintegral\(/g, 'integral('],
  [/\bd\(([^,]+),\s*([a-zA-Z])\)/g, 'derivative($1, $2)'],
];

export function algebriteToTIBasic(expr: string): string {
  let out = expr;
  for (const [pattern, replacement] of ALGEBRITE_TO_TIBASIC_RULES) {
    out = out.replace(pattern, replacement);
  }
  // TI uses := for assignment, Algebrite also accepts :=, so usually passthrough
  return out.trim();
}

export function tiBasicToAlgebrite(expr: string): string {
  // TI: "5 -> a" style assignment -> Algebrite "a := 5"
  const arrowAssign = expr.match(/^(.+?)\s*->\s*([a-zA-Z_]\w*)$/);
  if (arrowAssign) {
    return `${arrowAssign[2]} := ${arrowAssign[1].trim()}`;
  }
  return expr.trim();
}
