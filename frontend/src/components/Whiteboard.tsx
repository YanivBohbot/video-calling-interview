import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { Tldraw, type Editor } from 'tldraw';
import 'tldraw/tldraw.css';
import { exportWhiteboard } from '../lib/whiteboardExport';

export type WhiteboardHandle = {
  // The board as a PNG data URL, or null when nothing is drawn (sent to the AI interviewer).
  exportPng(): Promise<string | null>;
};

// Each person's own board (not shared live). It is kept in the browser per interview, so a tab
// switch or a reload does not erase it; the rooms keep it mounted on every tab.
// `active`: its tab is shown. A hidden board must not hold the keyboard focus, or its
// shortcuts (v, e, h, a, t, r, d…) eat the letters typed in the code editor.
export default function Whiteboard({
  interviewId,
  active,
  ref,
}: {
  interviewId: string;
  active: boolean;
  ref?: Ref<WhiteboardHandle>;
}) {
  const editorRef = useRef<Editor | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  useImperativeHandle(ref, () => ({
    exportPng: async () => (editorRef.current ? exportWhiteboard(editorRef.current) : null),
  }));
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (active) editor.focus();
    else editor.blur();
  }, [active]);
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <Tldraw
        inferDarkMode
        autoFocus={false}
        persistenceKey={`talentiq-whiteboard-${interviewId}`}
        onMount={(editor) => {
          editorRef.current = editor;
          if (activeRef.current) editor.focus();
        }}
      />
    </div>
  );
}
