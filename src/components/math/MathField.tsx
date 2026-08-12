import { useEffect, useRef, createElement } from 'react';
import 'mathlive';

// React 19 moved JSX.IntrinsicElements under the react namespace; augment that
// instead of the old global JSX namespace so the custom element type-checks.
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'math-field': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}

interface MathFieldProps {
  value: string;
  onChange: (latex: string) => void;
  onEvaluate: (latex: string) => void;
  placeholder?: string;
}

export function MathField({ value, onChange, onEvaluate, placeholder }: MathFieldProps) {
  const ref = useRef<HTMLElement & { value: string }>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.value !== value) el.value = value;
  }, [value]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handleInput = () => onChange((el as unknown as { value: string }).value);
    const handleKeydown = (e: Event) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Enter') {
        e.preventDefault();
        onEvaluate((el as unknown as { value: string }).value);
      }
    };

    el.addEventListener('input', handleInput);
    el.addEventListener('keydown', handleKeydown);
    return () => {
      el.removeEventListener('input', handleInput);
      el.removeEventListener('keydown', handleKeydown);
    };
  }, [onChange, onEvaluate]);

  return createElement('math-field', {
    ref,
    style: {
      display: 'inline-block',
      minWidth: '120px',
      border: '1px solid #3a3a3a',
      borderRadius: '4px',
      padding: '4px 6px',
      background: '#1e1e1e',
      color: '#e8e8e8',
    },
    placeholder: placeholder ?? 'expr',
  });
}
