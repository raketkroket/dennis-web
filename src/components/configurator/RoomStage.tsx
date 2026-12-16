import { useEffect, useRef, useState } from 'react';
import { RoomStage, type StageState } from './stage';

interface RoomStageProps extends StageState {
  onResize: (length: number, width: number) => void;
  label: (metres: number) => string;
  handleLabel: string;
  handleHint: string;
  description: string;
}

// The room in 3D. Loaded lazily with three.js and only rendered in the browser.
export default function RoomStageView({ onResize, label, handleLabel, handleHint, description, ...state }: RoomStageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dims = useRef<SVGSVGElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const stage = useRef<RoomStage | null>(null);
  const callbacks = useRef({ onResize, label });
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    callbacks.current = { onResize, label };
  }, [onResize, label]);

  useEffect(() => {
    if (!canvas.current || !dims.current || !handle.current) return;
    let created: RoomStage;
    try {
      created = new RoomStage(
        { canvas: canvas.current, dims: dims.current, handle: handle.current },
        { onResize: (l, w) => { setTouched(true); callbacks.current.onResize(l, w); }, label: (m) => callbacks.current.label(m) },
      );
    } catch {
      // No WebGL: the calculator still works, only without the drawing.
      return;
    }
    stage.current = created;
    return () => { created.dispose(); stage.current = null; };
  }, []);

  const { roomType, length, width, view, showDims, showHandle } = state;
  const optionKey = state.optionIds.join();
  useEffect(() => {
    stage.current?.update({ roomType, length, width, optionIds: optionKey ? optionKey.split(',') : [], view, showDims, showHandle });
  }, [roomType, length, width, optionKey, view, showDims, showHandle]);

  return (
    <>
      <canvas ref={canvas} role="img" aria-label={description} />
      <svg ref={dims} className="cfg-dims-lines" data-shown={showDims || view === 'plan'} aria-hidden="true" />
      <button ref={handle} type="button" className="cfg-handle" data-touched={touched} hidden={!showHandle} aria-label={handleLabel}>
        <span className="pulse" />
        <span className="ring" />
        <span className="hint">{handleHint}</span>
      </button>
    </>
  );
}
