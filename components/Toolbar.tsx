
import React, { useState } from 'react';
import { 
  Pencil, 
  Eraser, 
  Square, 
  Circle, 
  ArrowUpRight, 
  Type, 
  Undo2, 
  Redo2, 
  Trash2, 
  Download, 
  MousePointer2,
  Highlighter,
  Zap,
  Minus,
  Plus,
  Focus,
  Palette,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { ToolType } from '../types';

interface ToolbarProps {
  currentTool: ToolType;
  setTool: (tool: ToolType) => void;
  color: string;
  setColor: (color: string) => void;
  width: number;
  setWidth: (width: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onSave: () => void;
  onAIAnalyze: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const COLORS = [
  '#ff4757', // Red
  '#2ed573', // Green
  '#1e90ff', // Blue
  '#ffa502', // Orange
  '#ffffff', // White
  '#000000', // Black
  '#f59e0b', // UmmulQuran Gold
];

const Toolbar: React.FC<ToolbarProps> = ({
  currentTool,
  setTool,
  color,
  setColor,
  width,
  setWidth,
  onUndo,
  onRedo,
  onClear,
  onSave,
  onAIAnalyze,
  canUndo,
  canRedo
}) => {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 sm:gap-3 w-full max-w-[98vw] sm:max-w-max px-2 pointer-events-none">
      
      {/* Settings / Color Bar (Conditionally Visible) */}
      {showSettings && (
        <div className="pointer-events-auto bg-gray-800/95 backdrop-blur-md border border-gray-700 p-1.5 sm:p-2 rounded-2xl flex items-center gap-2 sm:gap-4 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-300 w-full sm:w-auto overflow-x-auto no-scrollbar touch-pan-x flex-nowrap">
          <div className="flex gap-2 border-r border-gray-700 pr-3 sm:pr-4 flex-nowrap flex-shrink-0">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 transition-transform hover:scale-110 flex-shrink-0 ${color === c ? 'border-white scale-110 shadow-lg' : 'border-transparent'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          
          <div className="flex items-center gap-1 sm:gap-2 pr-3 sm:pr-4 border-r border-gray-700 flex-shrink-0">
            <button onClick={() => setWidth(Math.max(1, width - 2))} className="p-2 hover:bg-gray-700 rounded text-gray-400 flex-shrink-0"><Minus size={16} /></button>
            <div className="w-8 sm:w-10 text-center text-xs sm:text-sm font-mono flex-shrink-0 text-white">{width}px</div>
            <button onClick={() => setWidth(Math.min(20, width + 2))} className="p-2 hover:bg-gray-700 rounded text-gray-400 flex-shrink-0"><Plus size={16} /></button>
          </div>

          <button 
            onClick={onAIAnalyze}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-500 hover:to-yellow-500 rounded-xl text-[10px] sm:text-xs font-bold transition-all shadow-lg active:scale-95 flex-shrink-0 mr-2 text-white"
          >
            <Zap size={14} fill="currentColor" />
            <span className="whitespace-nowrap uppercase tracking-tighter">AI Insight</span>
          </button>
        </div>
      )}

      {/* Main Tool Bar */}
      <div className="pointer-events-auto bg-gray-900/98 backdrop-blur-xl border border-gray-800 p-1.5 sm:p-2 rounded-2xl flex items-center gap-1 sm:gap-1.5 shadow-2xl w-full sm:w-auto overflow-x-auto no-scrollbar touch-pan-x flex-nowrap scroll-smooth">
        <ToolButton 
          active={currentTool === 'select'} 
          onClick={() => setTool('select')} 
          icon={<MousePointer2 size={20} />} 
          label="Mouse" 
        />
        <ToolButton 
          active={currentTool === 'spotlight'} 
          onClick={() => setTool('spotlight')} 
          icon={<Focus size={20} />} 
          label="Spotlight" 
        />
        
        <div className="w-px h-6 sm:h-8 bg-gray-800 mx-1 flex-shrink-0" />
        
        <ToolButton 
          active={showSettings} 
          onClick={() => setShowSettings(!showSettings)} 
          icon={showSettings ? <ChevronDown size={20} /> : <Palette size={20} />} 
          label="Format" 
          className={showSettings ? 'text-amber-400' : ''}
        />

        <div className="w-px h-6 sm:h-8 bg-gray-800 mx-1 flex-shrink-0" />

        <ToolButton 
          active={currentTool === 'pencil'} 
          onClick={() => setTool('pencil')} 
          icon={<Pencil size={20} />} 
          label="Draw" 
        />
        <ToolButton 
          active={currentTool === 'highlighter'} 
          onClick={() => setTool('highlighter')} 
          icon={<Highlighter size={20} />} 
          label="Highlight" 
        />
        <ToolButton 
          active={currentTool === 'rect'} 
          onClick={() => setTool('rect')} 
          icon={<Square size={20} />} 
          label="Square" 
        />
        <ToolButton 
          active={currentTool === 'circle'} 
          onClick={() => setTool('circle')} 
          icon={<Circle size={20} />} 
          label="Circle" 
        />
        <ToolButton 
          active={currentTool === 'arrow'} 
          onClick={() => setTool('arrow')} 
          icon={<ArrowUpRight size={20} />} 
          label="Arrow" 
        />
        <ToolButton 
          active={currentTool === 'text'} 
          onClick={() => setTool('text')} 
          icon={<Type size={20} />} 
          label="Text" 
        />
        <ToolButton 
          active={currentTool === 'eraser'} 
          onClick={() => setTool('eraser')} 
          icon={<Eraser size={20} />} 
          label="Eraser" 
        />
        
        <div className="w-px h-6 sm:h-8 bg-gray-800 mx-1 flex-shrink-0" />
        
        <ToolButton 
          onClick={onUndo} 
          disabled={!canUndo}
          icon={<Undo2 size={20} />} 
          label="Undo" 
        />
        <ToolButton 
          onClick={onRedo} 
          disabled={!canRedo}
          icon={<Redo2 size={20} />} 
          label="Redo" 
        />
        <ToolButton 
          onClick={onClear} 
          icon={<Trash2 size={20} />} 
          label="Clear" 
          className="text-red-400 hover:text-red-300"
        />
        
        <div className="w-px h-6 sm:h-8 bg-gray-800 mx-1 flex-shrink-0" />
        
        <ToolButton 
          onClick={onSave} 
          icon={<Download size={20} />} 
          label="Save" 
          className="text-blue-400 hover:text-blue-300"
        />
      </div>
    </div>
  );
};

interface ToolButtonProps {
  active?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
  className?: string;
}

const ToolButton: React.FC<ToolButtonProps> = ({ active, onClick, icon, label, disabled, className }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={label}
    className={`
      flex flex-col items-center justify-center p-2.5 sm:p-3 rounded-2xl transition-all duration-200 flex-shrink-0 min-w-[54px] sm:min-w-[64px]
      ${active ? 'bg-amber-600 text-white shadow-lg scale-105' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}
      ${disabled ? 'opacity-30 cursor-not-allowed' : 'active:scale-90'}
      ${className || ''}
    `}
  >
    {icon}
    <span className="text-[10px] sm:text-[11px] mt-1 font-semibold whitespace-nowrap">{label}</span>
  </button>
);

export default Toolbar;
