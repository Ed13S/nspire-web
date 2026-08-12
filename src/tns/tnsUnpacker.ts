import JSZip from 'jszip';
import { patchTNSHeaderToZIP, isTNSFormat, isStandardZip } from './tnsHeaderPatch';
import { parseNotesDoc, type NotesDoc, type DocumentSettings } from './xmlTemplates';

export interface ParsedProblem {
  index: number;
  clay: number;
  notes: NotesDoc;
  raw: string;
}

export interface ParsedTNSDocument {
  settings: DocumentSettings;
  problems: ParsedProblem[];
  warnings: string[];
}

function parseDocumentXml(xml: string): { settings: DocumentSettings; warnings: string[] } {
  const warnings: string[] = [];
  const parser = new DOMParser();
  const dom = parser.parseFromString(xml, 'application/xml');
  const root = dom.getElementsByTagName('Document')[0];
  if (!root) {
    warnings.push('Document.xml missing <Document> root; using defaults.');
    return { settings: { angleMode: 'radian', displayDigits: 6 }, warnings };
  }
  const angleMode = (root.getAttribute('angleMode') as 'radian' | 'degree') ?? 'radian';
  const displayDigits = Number(root.getAttribute('displayDigits') ?? '6');
  return { settings: { angleMode, displayDigits }, warnings };
}

export async function unpackTNS(fileBuffer: ArrayBuffer): Promise<ParsedTNSDocument> {
  const warnings: string[] = [];
  let zipBuffer = fileBuffer;

  if (isTNSFormat(fileBuffer)) {
    zipBuffer = patchTNSHeaderToZIP(fileBuffer);
  } else if (!isStandardZip(fileBuffer)) {
    warnings.push(
      'File does not match known .tns or ZIP signatures. It may use OS 3.x+ DES-encrypted binary XML, which this importer cannot decode (see README). Attempting best-effort parse.'
    );
  }

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(zipBuffer);
  } catch (err) {
    throw new Error(
      `Could not open archive after header patching: ${(err as Error).message}. This file is likely OS 3.x+ binary/DES-encrypted content that this importer cannot decode.`
    );
  }

  let settings: DocumentSettings = { angleMode: 'radian', displayDigits: 6 };
  const docFile = zip.file('Document.xml');
  if (docFile) {
    const docXml = await docFile.async('string');
    const parsed = parseDocumentXml(docXml);
    settings = parsed.settings;
    warnings.push(...parsed.warnings);
  } else {
    warnings.push('No Document.xml found in archive; using default settings.');
  }

  const problems: ParsedProblem[] = [];
  const problemFiles = Object.keys(zip.files)
    .filter((name) => /^Problem\d+\.xml$/.test(name))
    .sort((a, b) => {
      const na = Number(a.match(/\d+/)?.[0] ?? 0);
      const nb = Number(b.match(/\d+/)?.[0] ?? 0);
      return na - nb;
    });

  if (problemFiles.length === 0) {
    warnings.push('No ProblemX.xml files found; document will open empty.');
  }

  for (const name of problemFiles) {
    const raw = await zip.file(name)!.async('string');
    const index = Number(name.match(/\d+/)?.[0] ?? 1);
    const clayMatch = raw.match(/clay="(\d+)"/);
    const clay = clayMatch ? Number(clayMatch[1]) : 0;

    // Extract inner <Doc>...</Doc> notes tree if present
    const docMatch = raw.match(/<Doc>[\s\S]*?<\/Doc>/);
    const notes = docMatch ? parseNotesDoc(docMatch[0]) : { paragraphs: [] };
    if (!docMatch) {
      warnings.push(`Problem${index}.xml has no recognizable Notes <Doc> tree; treated as empty.`);
    }

    problems.push({ index, clay, notes, raw });
  }

  return { settings, problems, warnings };
}
