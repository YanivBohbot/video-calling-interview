import { useImperativeHandle, useRef, type Ref } from 'react';
import { Tldraw, type Editor } from 'tldraw';
import 'tldraw/tldraw.css';
import { exportWhiteboard } from '../lib/whiteboardExport';

export type WhiteboardHandle = {
  // The board as a PNG data URL, or null when nothing is drawn (sent to the AI interviewer).
  exportPng(): Promise<string | null>;
};

// Each person's own board (not shared live). It is kept in the browser per interview, so a tab
// switch or a reload does not erase it; the rooms keep it mounted on every tab.
export default function Whiteboard({ interviewId, ref }: { interviewId: string; ref?: Ref<WhiteboardHandle> }) {
  const editorRef = useRef<Editor | null>(null);
  useImperativeHandle(ref, () => ({
    exportPng: async () => (editorRef.current ? exportWhiteboard(editorRef.current) : null),
  }));
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Tldraw
        inferDarkMode
        persistenceKey={`talentiq-whiteboard-${interviewId}`}
        onMount={(editor) => {
          editorRef.current = editor;
        }}
      />
    </div>
  );
}
