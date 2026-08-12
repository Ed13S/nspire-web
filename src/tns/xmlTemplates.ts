export interface NoteLeaf {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  isMathBox?: boolean;
  mathExpr?: string; // TI-Basic syntax, only used when isMathBox
}

export interface NoteLine {
  words: NoteLeaf[];
}

export interface NoteParagraph {
  lines: NoteLine[];
}

export interface NotesDoc {
  paragraphs: NoteParagraph[];
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function leafName(leaf: NoteLeaf): string {
  const prefixes: string[] = [];
  if (leaf.bold) prefixes.push('b');
  if (leaf.italic) prefixes.push('i');
  if (leaf.underline) prefixes.push('u');
  const type = leaf.isMathBox ? 'mathbox' : 'text';
  return prefixes.length ? `${prefixes.join('')}-${type}` : type;
}

export function serializeNotesDoc(doc: NotesDoc): string {
  const paragraphsXml = doc.paragraphs
    .map((p) => {
      const linesXml = p.lines
        .map((line) => {
          const wordsXml = line.words
            .map((w) => {
              if (w.isMathBox) {
                return `<word><mathbox expr="${escapeXml(w.mathExpr ?? '')}"/><leaf name="${leafName(
                  w
                )}">${escapeXml(w.text)}</leaf></word>`;
              }
              return `<word><leaf name="${leafName(w)}">${escapeXml(w.text)}</leaf></word>`;
            })
            .join('');
          return `<line>${wordsXml}</line>`;
        })
        .join('');
      return `<paragraph><lines>${linesXml}</lines></paragraph>`;
    })
    .join('');
  return `<Doc><paragraphs>${paragraphsXml}</paragraphs></Doc>`;
}

export function parseNotesDoc(xml: string): NotesDoc {
  const parser = new DOMParser();
  const dom = parser.parseFromString(xml, 'application/xml');
  const paragraphs: NoteParagraph[] = [];

  const perr = dom.getElementsByTagName('parsererror');
  if (perr.length > 0) {
    return { paragraphs: [] };
  }

  const paragraphEls = Array.from(dom.getElementsByTagName('paragraph'));
  for (const pEl of paragraphEls) {
    const lines: NoteLine[] = [];
    const lineEls = Array.from(pEl.getElementsByTagName('line'));
    for (const lineEl of lineEls) {
      const words: NoteLeaf[] = [];
      const wordEls = Array.from(lineEl.getElementsByTagName('word'));
      for (const wordEl of wordEls) {
        const leafEl = wordEl.getElementsByTagName('leaf')[0];
        const mathboxEl = wordEl.getElementsByTagName('mathbox')[0];
        const name = leafEl?.getAttribute('name') ?? 'text';
        words.push({
          text: leafEl?.textContent ?? '',
          bold: name.includes('b-'),
          italic: name.includes('i-'),
          underline: name.includes('u-'),
          isMathBox: !!mathboxEl,
          mathExpr: mathboxEl?.getAttribute('expr') ?? undefined,
        });
      }
      lines.push({ words });
    }
    paragraphs.push({ lines });
  }
  return { paragraphs };
}

export interface DocumentSettings {
  angleMode: 'radian' | 'degree';
  displayDigits: number;
}

export function buildDocumentXml(settings: DocumentSettings): string {
  return `<?xml version='1.0' encoding='UTF-8'?>
<Document xmlns="urn:TI.Nspire" version="OS5.0" angleMode="${settings.angleMode}" displayDigits="${settings.displayDigits}">
</Document>`;
}

export function buildProblemXml(problemIndex: number, notesXml: string, clay: number = 0): string {
  return `<?xml version='1.0' encoding='UTF-8'?>
<Problem xmlns="urn:TI.Nspire" name="Problem${problemIndex}">
  <Layout clay="${clay}">
    <Widget type="TI.Notepad">
      ${notesXml}
    </Widget>
  </Layout>
</Problem>`;
}
