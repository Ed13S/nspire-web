import { useRef, useState } from 'react';
import { DockLayout } from './components/workspace/DockLayout';
import { useDocumentStore } from './store/documentStore';
import { unpackTNS } from './tns/tnsUnpacker';
import { packTNS, downloadTNS } from './tns/tnsPacker';

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string>('');
  const fileName = useDocumentStore((s) => s.fileName);
  const setFileName = useDocumentStore((s) => s.setFileName);
  const settings = useDocumentStore((s) => s.settings);
  const problems = useDocumentStore((s) => s.problems);
  const loadDocument = useDocumentStore((s) => s.loadDocument);
  const addProblem = useDocumentStore((s) => s.addProblem);
  const importWarnings = useDocumentStore((s) => s.importWarnings);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus('Importing...');
    try {
      const buffer = await file.arrayBuffer();
      const parsed = await unpackTNS(buffer);
      loadDocument(
        parsed.settings,
        parsed.problems.map((p) => ({ index: p.index, clay: p.clay, notes: p.notes })),
        parsed.warnings
      );
      setFileName(file.name);
      setStatus(
        parsed.warnings.length
          ? `Imported with ${parsed.warnings.length} warning(s) - see below.`
          : 'Imported successfully.'
      );
    } catch (err) {
      setStatus(`Import failed: ${(err as Error).message}`);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleExport = async () => {
    setStatus('Packing...');
    try {
      const result = await packTNS({
        settings,
        problems: problems.map((p) => ({ index: p.index, clay: p.clay, notes: p.notes })),
      });
      downloadTNS(result.buffer, fileName);
      setStatus(result.warnings.join(' '));
    } catch (err) {
      setStatus(`Export failed: ${(err as Error).message}`);
    }
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#161616' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 12px',
          borderBottom: '1px solid #2a2a2a',
          color: '#e8e8e8',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <strong style={{ marginRight: '12px' }}>Nspire Web CAS</strong>
        <input
          ref={fileInputRef}
          type="file"
          accept=".tns"
          onChange={handleImport}
          style={{ display: 'none' }}
          id="tns-import"
        />
        <button style={toolbarBtn} onClick={() => fileInputRef.current?.click()}>
          Import .tns
        </button>
        <button style={toolbarBtn} onClick={handleExport}>
          Export .tns
        </button>
        <button style={toolbarBtn} onClick={addProblem}>
          + Problem
        </button>
        <input
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          style={{
            background: '#1e1e1e',
            border: '1px solid #333',
            color: '#ccc',
            borderRadius: '4px',
            padding: '4px 8px',
            marginLeft: 'auto',
            width: '220px',
          }}
        />
      </div>
      {status && (
        <div style={{ padding: '6px 12px', color: '#d9c07f', fontSize: '12px', fontFamily: 'system-ui' }}>
          {status}
        </div>
      )}
      {importWarnings.length > 0 && (
        <div style={{ padding: '4px 12px', color: '#e0a05a', fontSize: '11px' }}>
          {importWarnings.map((w, i) => (
            <div key={i}>⚠ {w}</div>
          ))}
        </div>
      )}
      <div style={{ flex: 1 }}>
        <DockLayout />
      </div>
    </div>
  );
}

const toolbarBtn: React.CSSProperties = {
  background: '#2a2a2a',
  color: '#ccc',
  border: '1px solid #3a3a3a',
  borderRadius: '4px',
  padding: '6px 12px',
  cursor: 'pointer',
  fontSize: '13px',
};

export default App;
