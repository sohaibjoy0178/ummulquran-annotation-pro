
export type ToolType = 'pencil' | 'highlighter' | 'eraser' | 'rect' | 'circle' | 'arrow' | 'text' | 'select' | 'spotlight';

export interface Point {
  x: number;
  y: number;
}

export interface DrawingAction {
  id: string;
  type: ToolType;
  points: Point[];
  color: string;
  width: number;
  text?: string;
  opacity?: number;
}

export interface CanvasState {
  history: DrawingAction[];
  redoStack: DrawingAction[];
}
