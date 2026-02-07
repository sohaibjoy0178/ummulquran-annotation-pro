
import React, { useState, useRef, useEffect } from 'react';
import Toolbar from './components/Toolbar';
import { ToolType, Point, DrawingAction } from './types';
import { analyzeAnnotation } from './services/geminiService';
import { BookOpen, Loader2, X } from 'lucide-react';

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<ToolType>('pencil');
  const [color, setColor] = useState('#f59e0b'); // Default to gold/yellow
  const [width, setWidth] = useState(4);
  const [history, setHistory] = useState<DrawingAction[]>([]);
  const [redoStack, setRedoStack] = useState<DrawingAction[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentAction, setCurrentAction] = useState<DrawingAction | null>(null);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // High-performance mouse tracking for spotlight
  const mousePosRef = useRef<Point | null>(null);

  // Setup canvas size
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.width = window.innerWidth + 'px';
        canvas.style.height = window.innerHeight + 'px';
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getPoint = (e: any): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if (e.clientX !== undefined) {
      clientX = e.clientX;
      clientY = e.clientY;
    } else if (e.nativeEvent && e.nativeEvent.touches && e.nativeEvent.touches.length > 0) {
      clientX = e.nativeEvent.touches[0].clientX;
      clientY = e.nativeEvent.touches[0].clientY;
    } else if (e.nativeEvent && e.nativeEvent.clientX !== undefined) {
      clientX = e.nativeEvent.clientX;
      clientY = e.nativeEvent.clientY;
    }
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const drawAction = (ctx: CanvasRenderingContext2D, action: DrawingAction) => {
    if (action.points.length < 1) return;

    ctx.strokeStyle = action.color;
    ctx.lineWidth = action.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = action.type === 'highlighter' ? 0.4 : 1.0;

    const start = action.points[0];
    const end = action.points[action.points.length - 1];

    switch (action.type) {
      case 'pencil':
      case 'highlighter':
      case 'eraser':
        if (action.type === 'eraser') ctx.globalCompositeOperation = 'destination-out';
        else ctx.globalCompositeOperation = 'source-over';
        
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        action.points.forEach((p) => ctx.lineTo(p.x, p.y));
        ctx.stroke();
        break;

      case 'rect':
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
        break;

      case 'circle':
        ctx.globalCompositeOperation = 'source-over';
        const radius = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2));
        ctx.beginPath();
        ctx.arc(start.x, start.y, radius, 0, 2 * Math.PI);
        ctx.stroke();
        break;

      case 'arrow':
        ctx.globalCompositeOperation = 'source-over';
        const headlen = 15;
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const angle = Math.atan2(dy, dx);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.lineTo(end.x - headlen * Math.cos(angle - Math.PI / 6), end.y - headlen * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(end.x - headlen * Math.cos(angle + Math.PI / 6), end.y - headlen * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
        break;

      case 'text':
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = `${action.width * 5}px sans-serif`;
        ctx.fillStyle = action.color;
        ctx.fillText(action.text || 'Text', start.x, start.y);
        break;
    }
    
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1.0;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      history.forEach(action => drawAction(ctx, action));
      if (currentAction) drawAction(ctx, currentAction);
      
      if (tool === 'spotlight' && mousePosRef.current) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        const spotSize = width * 18;
        ctx.arc(mousePosRef.current.x, mousePosRef.current.y, spotSize, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)'; 
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [history, currentAction, tool, width]);

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (tool === 'select') return; // Allow event to pass through
    
    const p = getPoint(e);
    if (tool !== 'spotlight') {
      setIsDrawing(true);
      let textPrompt = '';
      if (tool === 'text') {
        textPrompt = window.prompt("Enter text:") || '';
        if (!textPrompt) {
          setIsDrawing(false);
          return;
        }
      }

      const newAction: DrawingAction = {
        id: Math.random().toString(36).substr(2, 9),
        type: tool,
        points: [p],
        color: tool === 'eraser' ? 'rgba(0,0,0,1)' : color,
        width: width,
        text: textPrompt
      };
      setCurrentAction(newAction);
    }
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    const p = getPoint(e);
    mousePosRef.current = p;

    if (!isDrawing || !currentAction) return;
    
    setCurrentAction(prev => {
      if (!prev) return null;
      if (['pencil', 'highlighter', 'eraser'].includes(prev.type)) {
        return { ...prev, points: [...prev.points, p] };
      } else {
        return { ...prev, points: [prev.points[0], p] };
      }
    });
  };

  const handleEnd = () => {
    if (!isDrawing || !currentAction) {
      setIsDrawing(false);
      setCurrentAction(null);
      return;
    }
    setHistory(prev => [...prev, currentAction]);
    setRedoStack([]);
    setCurrentAction(null);
    setIsDrawing(false);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setRedoStack(prev => [...prev, last]);
    setHistory(prev => prev.slice(0, -1));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const last = redoStack[redoStack.length - 1];
    setHistory(prev => [...prev, last]);
    setRedoStack(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (window.confirm("Clear all annotations?")) {
      setHistory([]);
      setRedoStack([]);
    }
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const saveCanvas = document.createElement('canvas');
    saveCanvas.width = canvas.width;
    saveCanvas.height = canvas.height;
    const sctx = saveCanvas.getContext('2d');
    if (!sctx) return;
    history.forEach(action => drawAction(sctx, action));
    const link = document.createElement('a');
    link.download = `ummulquran-annotation-${Date.now()}.png`;
    link.href = saveCanvas.toDataURL('image/png');
    link.click();
  };

  const handleAIAnalyze = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsAnalyzing(true);
    const dataUrl = canvas.toDataURL('image/png');
    const result = await analyzeAnnotation(dataUrl, "Explain the visual data present in these annotations.");
    setAiResult(result);
    setIsAnalyzing(false);
  };

  // Determine if canvas should allow pointer events
  // "select" (Mouse) tool should let clicks through to the background
  const pointerEvents = tool === 'select' ? 'none' : 'auto';

  return (
    <div className="relative w-screen h-screen bg-gray-900 select-none overflow-hidden">
      {/* Background Info Layer (Branded Watermark) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
        <div className="text-center">
          <BookOpen size={120} className="mx-auto mb-4 text-amber-500" />
          <h1 className="text-4xl font-bold tracking-widest uppercase text-white">UmmulQuran</h1>
          <p className="mt-2 text-amber-200 font-medium">Disseminating Quranic Wisdom</p>
        </div>
      </div>

      {/* Main Drawing Layer - Click Through enabled when tool is 'select' */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleStart}
        onMouseMove={handleMove}
        onMouseUp={handleEnd}
        onMouseLeave={() => {
          mousePosRef.current = null;
          handleEnd();
        }}
        onTouchStart={handleStart}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
        style={{ pointerEvents }}
        className="absolute inset-0 z-10 touch-none cursor-crosshair"
      />

      {/* Invisible Overlay for Mouse tracking in Spotlight mode if needed, or simply let canvas handle it since it's 'auto' */}
      
      {/* Toolbar - Stays always accessible */}
      <Toolbar
        currentTool={tool}
        setTool={setTool}
        color={color}
        setColor={setColor}
        width={width}
        setWidth={setWidth}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClear={handleClear}
        onSave={handleSave}
        onAIAnalyze={handleAIAnalyze}
        canUndo={history.length > 0}
        canRedo={redoStack.length > 0}
      />

      {/* AI Panel Overlay */}
      {isAnalyzing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-md transition-all pointer-events-auto">
          <div className="bg-gray-800 p-10 rounded-3xl border border-amber-500/30 shadow-2xl flex flex-col items-center gap-6 max-w-sm text-center">
            <div className="relative">
              <div className="absolute inset-0 animate-ping rounded-full bg-amber-500/20"></div>
              <Loader2 className="animate-spin text-amber-400 relative" size={56} />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-white">AI Vision Scanning</h3>
              <p className="text-gray-400 text-sm italic">Interpreting your annotations...</p>
            </div>
          </div>
        </div>
      )}

      {aiResult && (
        <div className="fixed top-6 right-6 z-[60] w-[90vw] sm:w-80 bg-gray-800/95 backdrop-blur-xl border border-gray-700 rounded-3xl shadow-2xl animate-in fade-in slide-in-from-right-10 duration-500 overflow-hidden pointer-events-auto">
          <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-amber-600/10">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></div>
              <span className="font-bold text-xs tracking-widest text-amber-400 uppercase">AI Intelligence</span>
            </div>
            <button onClick={() => setAiResult(null)} className="p-1.5 hover:bg-gray-700 rounded-full transition-colors">
              <X size={16} className="text-gray-400" />
            </button>
          </div>
          <div className="p-6 max-h-[50vh] overflow-y-auto text-sm leading-relaxed text-gray-100 font-medium">
            {aiResult}
          </div>
          <div className="p-3 bg-gray-900/50 flex justify-center">
            <span className="text-[9px] text-gray-500 uppercase font-bold tracking-tighter">Powered by Google Gemini</span>
          </div>
        </div>
      )}

      {/* Live Indicator */}
      <div className="fixed top-4 left-4 z-50 flex items-center gap-2 bg-gray-800/90 px-4 py-2 rounded-2xl border border-gray-700 backdrop-blur-md shadow-lg pointer-events-none">
        <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.5)]"></div>
        <span className="text-[10px] font-black text-white uppercase tracking-widest">Live Annotate</span>
      </div>
    </div>
  );
};

export default App;
