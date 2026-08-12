import type { DockviewReadyEvent, IDockviewPanelProps } from 'dockview';
import { DockviewReact } from 'dockview-react';
import 'dockview/dist/styles/dockview.css';
import { NotesWidget } from '../widgets/NotesWidget';
import { CASConsoleWidget } from '../widgets/CASConsoleWidget';
import { useDocumentStore } from '../../store/documentStore';

function NotesPanel(props: IDockviewPanelProps<{ problemIndex: number }>) {
  return <NotesWidget problemIndex={props.params.problemIndex} />;
}

function ConsolePanel() {
  return <CASConsoleWidget />;
}

const components = {
  notes: NotesPanel,
  console: ConsolePanel,
};

export function DockLayout() {
  const activeProblem = useDocumentStore((s) => s.activeProblem);

  const onReady = (event: DockviewReadyEvent) => {
    const api = event.api;
    api.addPanel({
      id: 'notes',
      component: 'notes',
      title: 'Notes',
      params: { problemIndex: activeProblem },
    });
    api.addPanel({
      id: 'console',
      component: 'console',
      title: 'CAS Console',
      position: { referencePanel: 'notes', direction: 'right' },
    });
  };

  return (
    <div style={{ height: '100%', width: '100%' }}>
      <DockviewReact components={components} onReady={onReady} className="dockview-theme-dark" />
    </div>
  );
}
