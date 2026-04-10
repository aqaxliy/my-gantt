import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Plus, Trash2, Calendar, ZoomIn, ZoomOut, Clock, Target, Sparkles, RefreshCw, AlertCircle, CheckCircle2, ArrowDownWideNarrow } from 'lucide-react';

const App = () => {
  const [tasks, setTasks] = useState([
    { id: '1', name: '調査分析', start: 1, duration: 3, originalEnd: 4, color: 'bg-blue-600' },
    { id: '2', name: 'プロトタイプ', start: 2, duration: 4, originalEnd: 15, color: 'bg-indigo-600' },
    { id: '3', name: 'デザインFix', start: 5, duration: 2, originalEnd: 7, color: 'bg-violet-600' },
    { id: '4', name: 'バックエンド', start: 4, duration: 6, originalEnd: 20, color: 'bg-emerald-600' },
    { id: '5', name: 'フロントエンド', start: 8, duration: 5, originalEnd: 13, color: 'bg-cyan-600' },
    { id: '6', name: 'デプロイ', start: 10, duration: 2, originalEnd: 22, color: 'bg-rose-600' },
  ]);

  const [cellWidth, setCellWidth] = useState(40);
  const [dragging, setDragging] = useState(null); 
  const containerRef = useRef(null);
  
  const days = Array.from({ length: 50 }, (_, i) => i);

  // --- 自動リスケ機能 (納期優先ロジック) ---
  const autoReschedule = () => {
    // 1. 納期の早い順 (originalEnd) にソートする
    const sortedByDeadline = [...tasks].sort((a, b) => a.originalEnd - b.originalEnd);
    
    const rescheduled = [];
    const nextAvailableDayInRow = []; // 各段(行)ごとの次に空く日

    sortedByDeadline.forEach(task => {
      let placed = false;
      // 既存の段をチェックして、重ならない最短の開始日を探す
      // 納期が早い順に処理するため、重要なタスクから順に詰まっていく
      for (let i = 0; i < nextAvailableDayInRow.length; i++) {
        // 現在の段の末尾に配置
        rescheduled.push({
          ...task,
          start: nextAvailableDayInRow[i]
        });
        nextAvailableDayInRow[i] = nextAvailableDayInRow[i] + task.duration;
        placed = true;
        break;
      }

      // 最初のタスク、または段がまだない場合
      if (!placed) {
        // 最初は0日から開始するようにリセット（または現状維持なら task.start）
        const newStart = 0; 
        rescheduled.push({ ...task, start: newStart });
        nextAvailableDayInRow.push(newStart + task.duration);
      }
    });

    setTasks(rescheduled);
  };

  const handleMove = useCallback((clientX) => {
    if (!dragging) return;
    const deltaX = clientX - dragging.initialX;
    const deltaCells = Math.round(deltaX / cellWidth);

    setTasks(prevTasks => prevTasks.map(t => {
      if (t.id !== dragging.id) return t;
      if (dragging.type === 'move') {
        const newStart = Math.max(0, dragging.initialStart + deltaCells);
        return { ...t, start: newStart };
      } 
      if (dragging.type === 'resize-right') {
        const newDuration = Math.max(1, dragging.initialDuration + deltaCells);
        return { ...t, duration: newDuration };
      }
      if (dragging.type === 'resize-left') {
        const newStart = Math.max(0, dragging.initialStart + deltaCells);
        const newDuration = Math.max(1, dragging.initialDuration - deltaCells);
        if (newStart >= 0 && newDuration >= 1) return { ...t, start: newStart, duration: newDuration };
      }
      return t;
    }));
  }, [dragging, cellWidth]);

  useEffect(() => {
    const onMouseMove = (e) => handleMove(e.clientX);
    const onTouchMove = (e) => { if (dragging) { e.preventDefault(); handleMove(e.touches[0].clientX); } };
    const onEnd = () => setDragging(null);

    if (dragging) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onEnd);
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', onEnd);
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [dragging, handleMove]);

  const startDrag = (e, task, type) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    setDragging({
      id: task.id,
      type,
      initialX: clientX,
      initialStart: task.start,
      initialDuration: task.duration
    });
  };

  const addTask = () => {
    const newTask = {
      id: Date.now().toString(),
      name: `新規タスク ${tasks.length + 1}`,
      start: 0,
      duration: 3,
      originalEnd: 10,
      color: 'bg-slate-600'
    };
    setTasks([...tasks, newTask]);
  };

  return (
    <div className="fixed inset-0 bg-white flex flex-col font-sans select-none overflow-hidden text-slate-900 text-[11px]">
      <header className="bg-slate-900 text-white px-3 py-2 flex items-center justify-between z-50 shadow-md">
        <div className="flex items-center gap-3">
          <div className="bg-amber-500 p-1 rounded shadow-lg">
            <ArrowDownWideNarrow size={14} className="text-slate-900" />
          </div>
          <div>
            <h1 className="font-bold text-xs uppercase tracking-tighter text-white">Deadline-First Engine</h1>
            <p className="text-[7px] text-amber-400 font-bold tracking-widest leading-none">STRATEGY: EARLIEST DEADLINE FIRST</p>
          </div>
          <button 
            onClick={autoReschedule} 
            className="ml-4 px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-900 rounded text-[10px] flex items-center gap-1.5 font-black transition-all shadow-inner active:scale-95"
          >
            <Sparkles size={12} /> 納期優先リスケ
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-800 px-2 py-1 rounded">
            <ZoomOut size={12} className="text-slate-500" />
            <input 
              type="range" min="20" max="100" value={cellWidth} 
              onChange={(e) => setCellWidth(Number(e.target.value))} 
              className="w-20 h-1 accent-amber-400 appearance-none bg-slate-700 rounded-full cursor-pointer" 
            />
            <ZoomIn size={12} className="text-slate-500" />
          </div>
          <button onClick={addTask} className="bg-amber-500 hover:bg-amber-400 p-1.5 rounded-md transition-all active:scale-90 shadow-lg">
            <Plus size={14} className="text-slate-900" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-auto bg-white" ref={containerRef}>
        <div className="inline-flex min-h-full">
          {/* サイドバー */}
          <div className="sticky left-0 z-40 bg-white border-r border-slate-200 shadow-sm">
            <div className="h-6 border-b border-slate-200 bg-slate-50 flex items-center px-2 font-black text-slate-400 text-[8px] tracking-widest uppercase">Task (Sorted by Deadline)</div>
            {tasks.map(task => (
              <div key={task.id} className="h-7 border-b border-slate-100 px-1 flex items-center gap-1 hover:bg-amber-50 group transition-colors">
                <button 
                  onClick={() => setTasks(tasks.filter(t => t.id !== task.id))} 
                  className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 p-0.5"
                >
                  <Trash2 size={10} />
                </button>
                <div className="flex flex-col flex-1 min-w-0">
                  <input 
                    className="w-full text-[10px] font-bold text-slate-700 bg-transparent border-none focus:ring-0 p-0 truncate leading-none"
                    value={task.name}
                    onChange={(e) => setTasks(tasks.map(t => t.id === task.id ? {...t, name: e.target.value} : t))}
                  />
                  <span className="text-[7px] text-slate-400 font-medium">DL: Day {task.originalEnd}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="relative">
            {/* タイムライン */}
            <div className="h-6 flex border-b border-slate-200 bg-slate-50 sticky top-0 z-30">
              {days.map(day => (
                <div key={day} className="flex-shrink-0 border-r border-slate-100 flex items-center justify-center text-[8px] font-bold text-slate-400" style={{ width: cellWidth }}>{day}</div>
              ))}
            </div>

            <div className="relative">
              {tasks.map(task => {
                const currentEnd = task.start + task.duration;
                const diff = currentEnd - task.originalEnd;
                const isDelayed = diff > 0;
                const isEarly = diff < 0;

                return (
                  <div key={task.id} className="h-7 flex border-b border-slate-50 relative items-center">
                    {days.map(day => (
                      <div key={day} className="h-full flex-shrink-0 border-r border-slate-50/50" style={{ width: cellWidth }} />
                    ))}

                    {/* 納期線 (背景) */}
                    <div 
                      className="absolute h-full w-px bg-slate-400/30 z-0 border-l border-slate-500/20"
                      style={{ left: task.originalEnd * cellWidth }}
                    />

                    {/* タスクバー */}
                    <div 
                      className={`absolute h-4 rounded-sm shadow-sm flex items-center touch-none transition-all ${task.color} ${dragging?.id === task.id ? 'z-30 ring-1 ring-white scale-y-110 brightness-110 shadow-lg' : 'z-10'}`}
                      style={{ 
                        left: task.start * cellWidth + 0.5, 
                        width: task.duration * cellWidth - 1,
                      }}
                      onMouseDown={(e) => startDrag(e, task, 'move')}
                      onTouchStart={(e) => startDrag(e, task, 'move')}
                    >
                      <div className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize opacity-0 hover:opacity-100 bg-white/20" onMouseDown={(e) => { e.stopPropagation(); startDrag(e, task, 'resize-left'); }} onTouchStart={(e) => { e.stopPropagation(); startDrag(e, task, 'resize-left'); }} />
                      <div className="flex-1 flex items-center px-1 overflow-hidden pointer-events-none">
                        <span className="text-white text-[7px] font-black truncate tracking-tighter uppercase leading-none">
                          {task.duration * cellWidth > 20 ? task.name : ''}
                        </span>
                      </div>
                      <div className="absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize opacity-0 hover:opacity-100 bg-white/20" onMouseDown={(e) => { e.stopPropagation(); startDrag(e, task, 'resize-right'); }} onTouchStart={(e) => { e.stopPropagation(); startDrag(e, task, 'resize-right'); }} />
                    </div>

                    {/* 最前面・アンダーライン型インジケーター */}
                    {(isDelayed || isEarly) && (
                      <div 
                        className="absolute z-40 pointer-events-none flex flex-col items-center"
                        style={{ 
                          left: Math.min(task.originalEnd, currentEnd) * cellWidth, 
                          width: Math.abs(diff) * cellWidth,
                          top: '19px'
                        }}
                      >
                        <div className={`w-full h-[1.5px] border-b border-dashed ${isDelayed ? 'border-red-500' : 'border-emerald-500'} relative`}>
                          <div className={`absolute top-[-1.5px] ${isDelayed ? 'right-0' : 'left-0'} flex`}>
                             <div className={`w-1 h-1 rotate-45 border-t border-r ${isDelayed ? 'border-red-500' : 'border-emerald-500 rotate-[225deg]'}`}></div>
                          </div>
                        </div>
                        <span className={`text-[7px] font-black px-0.5 rounded-sm bg-white/95 leading-none mt-0.5 shadow-sm border border-slate-100 whitespace-nowrap ${isDelayed ? 'text-red-600' : 'text-emerald-600'}`}>
                          {isDelayed ? `+${diff}d DELAY` : `${diff}d EARLY`}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <footer className="bg-slate-900 text-slate-500 px-3 py-1 flex justify-between items-center text-[8px] font-bold uppercase tracking-widest z-50">
        <div className="flex gap-4">
          <span className="text-amber-500 flex items-center gap-1">Priority: Deadline First</span>
          <span className="text-slate-400">Layer: High-Visibility Arrows Active</span>
        </div>
        <div className="italic text-slate-600">Auto-Reschedule sorts by Deadline before optimizing start dates.</div>
      </footer>
    </div>
  );
};

export default App;
