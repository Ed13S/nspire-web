import { useState } from 'react';
import { casBridge } from '../../engine/casBridge';
import { useDocumentStore } from '../../store/documentStore';

interface HistoryEntry {
  input: string;
  output: string;
  isError: boolean;
}

export function CASConsoleWidget() {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const symbolTable = useDocumentStore((s) => s.symbolTable);

  const run = async () => {
    if (!input.trim()) return;
    try {
      const output = await casBridge.evaluateSymbolic(input);
      setHistory((h) => [...h, { input, output, isError: false }]);
    } catch (err) {
      setHistory((h) => [...h, { input, output: (err as Error).message, isError: true }]);
    }
    setInput('');
  };

  return (
    <div
      style={{
        padding: '12px',
        color: '#e8e8e8',
        fontFamily: 'ui-monospace, monospace',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}
    >
      <div style={{ flex: 1, overflowY: 'auto', marginBottom: '8px' }}>
        {history.map((h, i) => (
          <div key={i} style={{ marginBottom: '6px' }}>
            <div style={{ color: '#7fa8d9' }}>&gt; {h.input}</div>
            <div style={{ color: h.isError ? '#e88' : '#7fd97f' }}>{h.output}</div>
          </div>
        ))}
        {Object.keys(symbolTable).length > 0 && (
          <div style={{ marginTop: '12px', fontSize: '11px', color: '#888', borderTop: '1px solid #333', paddingTop: '6px' }}>
            <div>Symbol table:</div>
            {Object.entries(symbolTable).map(([name, entry]) => (
              <div key={name}>
                {name} = {entry.value} (Problem {entry.definedIn})
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: '6px' }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && run()}
          placeholder="factor(x^3 - 8)"
          style={{
            flex: 1,
            background: '#1e1e1e',
            border: '1px solid #3a3a3a',
            borderRadius: '4px',
            padding: '6px 8px',
            color: '#e8e8e8',
          }}
        />
        <button
          onClick={run}
          style={{
            background: '#2a5a2a',
            color: '#cfc',
            border: '1px solid #3a7a3a',
            borderRadius: '4px',
            padding: '6px 14px',
            cursor: 'pointer',
          }}
        >
          Run
        </button>
      </div>
    </div>
  );
}
