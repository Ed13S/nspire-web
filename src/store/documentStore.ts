import { create } from 'zustand';
import type { NotesDoc } from '../tns/xmlTemplates';
import type { DocumentSettings } from '../tns/xmlTemplates';

export interface SymbolEntry {
  value: string;
  definedIn: number; // problem index
}

export interface ProblemState {
  index: number;
  clay: number;
  notes: NotesDoc;
}

interface DocumentState {
  fileName: string;
  settings: DocumentSettings;
  problems: ProblemState[];
  activeProblem: number;
  symbolTable: Record<string, SymbolEntry>;
  importWarnings: string[];

  setFileName: (name: string) => void;
  setSettings: (s: DocumentSettings) => void;
  loadDocument: (settings: DocumentSettings, problems: ProblemState[], warnings: string[]) => void;
  updateProblemNotes: (index: number, notes: NotesDoc) => void;
  setActiveProblem: (index: number) => void;
  addProblem: () => void;
  setSymbol: (name: string, value: string, problemIndex: number) => void;
  clearSymbolTable: () => void;
}

const emptyDoc = (): NotesDoc => ({ paragraphs: [{ lines: [{ words: [{ text: '' }] }] }] });

export const useDocumentStore = create<DocumentState>((set) => ({
  fileName: 'untitled.tns',
  settings: { angleMode: 'radian', displayDigits: 6 },
  problems: [{ index: 1, clay: 0, notes: emptyDoc() }],
  activeProblem: 1,
  symbolTable: {},
  importWarnings: [],

  setFileName: (name) => set({ fileName: name }),
  setSettings: (s) => set({ settings: s }),
  loadDocument: (settings, problems, warnings) =>
    set({
      settings,
      problems: problems.length ? problems : [{ index: 1, clay: 0, notes: emptyDoc() }],
      activeProblem: problems[0]?.index ?? 1,
      importWarnings: warnings,
      symbolTable: {},
    }),
  updateProblemNotes: (index, notes) =>
    set((state) => ({
      problems: state.problems.map((p) => (p.index === index ? { ...p, notes } : p)),
    })),
  setActiveProblem: (index) => set({ activeProblem: index }),
  addProblem: () =>
    set((state) => {
      const nextIndex = Math.max(0, ...state.problems.map((p) => p.index)) + 1;
      return {
        problems: [...state.problems, { index: nextIndex, clay: 0, notes: emptyDoc() }],
        activeProblem: nextIndex,
      };
    }),
  setSymbol: (name, value, problemIndex) =>
    set((state) => ({
      symbolTable: { ...state.symbolTable, [name]: { value, definedIn: problemIndex } },
    })),
  clearSymbolTable: () => set({ symbolTable: {} }),
}));
