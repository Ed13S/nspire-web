import JSZip from 'jszip';
import { patchZIPHeaderToTNS } from './tnsHeaderPatch';
import {
  buildDocumentXml,
  buildProblemXml,
  serializeNotesDoc,
  type DocumentSettings,
  type NotesDoc,
} from './xmlTemplates';

export interface PackProblem {
  index: number;
  clay: number;
  notes: NotesDoc;
}

export interface PackOptions {
  settings: DocumentSettings;
  problems: PackProblem[];
}

export interface PackResult {
  buffer: ArrayBuffer;
  warnings: string[];
}

/**
 * Builds a .tns archive from document state.
 *
 * IMPORTANT LIMITATION: This does not perform the DES encryption / binary XML
 * compression that TI-Nspire OS 3.x+ requires (that step normally runs through
 * the proprietary "Luna" compiler, which we could not compile to WASM in this
 * build). The output here is plain XML wrapped in a header-patched ZIP. It is
 * expected to work with older/plain-XML-compatible readers and re-import into
 * this app, but is not guaranteed to be accepted by physical OS 3.x+ hardware.
 */
export async function packTNS(options: PackOptions): Promise<PackResult> {
  const warnings: string[] = [
    'Export does not include TI OS 3.x+ DES encryption (Luna compiler unavailable in this build). ' +
      'Hardware compatibility with physical calculators running OS 3.x+ is not guaranteed.',
  ];

  const zip = new JSZip();
  zip.file('Document.xml', buildDocumentXml(options.settings));

  for (const problem of options.problems) {
    const notesXml = serializeNotesDoc(problem.notes);
    zip.file(`Problem${problem.index}.xml`, buildProblemXml(problem.index, notesXml, problem.clay));
  }

  const zipBuffer = await zip.generateAsync({ type: 'arraybuffer' });
  const tnsBuffer = patchZIPHeaderToTNS(zipBuffer);

  return { buffer: tnsBuffer, warnings };
}

export function downloadTNS(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.tns') ? filename : `${filename}.tns`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
