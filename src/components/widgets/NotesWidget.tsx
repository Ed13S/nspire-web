import { useState } from 'react';
import { MathField } from '../math/MathField';
import { casBridge } from '../../engine/casBridge';
import { latexToAlgebrite } from '../../engine/astParser';
import { useDocumentStore } from '../../store/documentStore';
import type { NoteLeaf, NotesDoc } from '../../tns/xmlTemplates';

interface NotesWidgetProps {
  problemIndex: number;
}

export function NotesWidget({ problemIndex }: NotesWidgetProps) {
  const problem = useDocumentStore((s) => s.problems.find((p) => p.index === problemIndex));
  const updateNotes = useDocumentStore((s) => s.updateProblemNotes);
  const setSymbol = useDocumentStore((s) => s.setSymbol);
  const [results, setResults] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!problem) return null;
  const notes = problem.notes;

  const setNotes = (next: NotesDoc) => updateNotes(problemIndex, next);

  const updateWord = (pIdx: number, lIdx: number, wIdx: number, patch: Partial<NoteLeaf>) => {
    const next: NotesDoc = structuredClone(notes);
    Object.assign(next.paragraphs[pIdx].lines[lIdx].words[wIdx], patch);
    setNotes(next);
  };

  const addTextLine = (pIdx: number) => {
    const next: NotesDoc = structuredClone(notes);
    next.paragraphs[pIdx].lines.push({ words: [{ text: '' }] });
    setNotes(next);
  };

  const addMathBox = (pIdx: number) => {
    const next: NotesDoc = structuredClone(notes);
    next.paragraphs[pIdx].lines.push({ words: [{ text: '', isMathBox: true, mathExpr: '' }] });
    setNotes(next);
  };

  const evaluate = async (pIdx: number, lIdx: number, wIdx: number, latex: string) => {
    const key = `${pIdx}-${lIdx}-${wIdx}`;
    try {
      const algebriteExpr = latexToAlgebrite(latex);
      const result = await casBridge.evaluateSymbolic(algebriteExpr);
      setResults((r) => ({ ...r, [key]: result }));
      setErrors((e) => ({ ...e, [key]: '' }));

      // Track variable assignments like "a := 5" or "f(x) := x^2"
      const assignMatch = algebriteExpr.match(/^([a-zA-Z_]\w*)\s*(\([^)]*\))?\s*:=/);
      if (assignMatch) {
        setSymbol(assignMatch[1], result, problemIndex);
      }
      updateWord(pIdx, lIdx, wIdx, { mathExpr: latex });
    } catch (err) {
      setErrors((e) => ({ ...e, [key]: (err as Error).message }));
    }
  };

  return (
    <div style={{ padding: '12px', color: '#e8e8e8', fontFamily: 'system-ui, sans-serif' }}>
      {notes.paragraphs.map((para, pIdx) => (
        <div key={pIdx} style={{ marginBottom: '8px' }}>
          {para.lines.map((line, lIdx) => (
            <div key={lIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              {line.words.map((word, wIdx) => {
                const key = `${pIdx}-${lIdx}-${wIdx}`;
                if (word.isMathBox) {
                  return (
                    <div key={wIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MathField
                        value={word.mathExpr ?? ''}
                        onChange={(latex) => updateWord(pIdx, lIdx, wIdx, { mathExpr: latex })}
                        onEvaluate={(latex) => evaluate(pIdx, lIdx, wIdx, latex)}
                      />
                      {results[key] && <span style={{ color: '#7fd97f' }}>= {results[key]}</span>}
                      {errors[key] && <span style={{ color: '#e88' }}>{errors[key]}</span>}
                    </div>
                  );
                }
                return (
                  <input
                    key={wIdx}
                    value={word.text}
                    onChange={(e) => updateWord(pIdx, lIdx, wIdx, { text: e.target.value })}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      borderBottom: '1px solid #333',
                      color: '#e8e8e8',
                      fontStyle: word.italic ? 'italic' : 'normal',
                      fontWeight: word.bold ? 'bold' : 'normal',
                      textDecoration: word.underline ? 'underline' : 'none',
                      flex: 1,
                      padding: '2px 4px',
                    }}
                    placeholder="Type notes..."
                  />
                );
              })}
            </div>
          ))}
          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button onClick={() => addTextLine(pIdx)} style={btnStyle}>
              + Text line
            </button>
            <button onClick={() => addMathBox(pIdx)} style={btnStyle}>
              + Math box
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  background: '#2a2a2a',
  color: '#ccc',
  border: '1px solid #3a3a3a',
  borderRadius: '4px',
  padding: '4px 10px',
  fontSize: '12px',
  cursor: 'pointer',
};
