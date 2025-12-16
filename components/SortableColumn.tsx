import React, { useMemo, useState } from 'react';
import { SortableContext, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Column, Task } from '../types';
import { SortableTask } from './SortableTask';
import { MoreHorizontal, Plus, X, Trash2, Edit2 } from 'lucide-react';

interface Props {
  column: Column;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (columnId: string, title: string) => void;
  onDeleteTask: (taskId: string) => void;
  onDeleteList: () => void;
  onUpdateTitle: (newTitle: string) => void;
}

export const SortableColumn: React.FC<Props> = ({ column, tasks, onTaskClick, onAddTask, onDeleteTask, onDeleteList, onUpdateTitle }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState(column.title);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: {
      type: 'COLUMN',
      column,
    },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    touchAction: 'none',
  };

  const tasksIds = useMemo(() => tasks.map(t => t.id), [tasks]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) {
        setIsAdding(false);
        return;
    }
    onAddTask(column.id, newTaskTitle);
    setNewTaskTitle('');
    setIsAdding(false);
  }
  
  const handleTitleSubmit = (e?: React.FormEvent) => {
      if(e) e.preventDefault();
      if(editTitle.trim()) {
          onUpdateTitle(editTitle);
      } else {
          setEditTitle(column.title); // Revert if empty
      }
      setIsEditingTitle(false);
  };

  if (isDragging) {
    return (
      <div 
        ref={setNodeRef} 
        style={style}
        className="w-[280px] shrink-0 h-full max-h-full opacity-40 bg-gray-200 border-2 border-dashed border-gray-400 rounded-xl"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="w-[280px] shrink-0 h-full max-h-full flex flex-col"
    >
      <div className="bg-surface/50 backdrop-blur-sm rounded-xl h-full flex flex-col shadow-lg border border-border">
        {/* Header */}
        <div 
            {...attributes} 
            {...listeners}
            className="p-3 flex items-center justify-between cursor-grab active:cursor-grabbing border-b border-border/50 relative"
        >
          <div className="flex items-center gap-2 flex-1">
             {isEditingTitle ? (
                 <form onSubmit={handleTitleSubmit} className="flex-1">
                     <input 
                        autoFocus
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onBlur={() => handleTitleSubmit()}
                        className="w-full bg-background border border-primary rounded px-2 py-0.5 text-sm font-semibold text-white focus:outline-none"
                        onMouseDown={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                            if(e.key === 'Enter') handleTitleSubmit();
                        }}
                     />
                 </form>
             ) : (
                 <h2 
                    onDoubleClick={() => setIsEditingTitle(true)}
                    className="font-semibold text-gray-200 px-2 text-sm uppercase tracking-wide truncate cursor-text"
                    title="Doble clic para editar"
                 >
                    {column.title}
                 </h2>
             )}
             <span className="bg-border text-gray-400 text-xs px-2 py-0.5 rounded-full font-medium border border-gray-700">{tasks.length}</span>
          </div>
          
          <button 
            onClick={() => setShowMenu(!showMenu)}
            onMouseDown={(e) => e.stopPropagation()} // Prevent drag start
            className="p-1 hover:bg-white/10 rounded text-gray-400 relative"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {/* Column Menu */}
          {showMenu && (
              <div 
                className="absolute right-2 top-full mt-1 w-40 bg-[#0D0D12] border border-border rounded-lg shadow-xl z-20 animate-in fade-in zoom-in duration-100"
                onMouseDown={(e) => e.stopPropagation()}
              >
                  <button 
                    onClick={() => { setIsEditingTitle(true); setShowMenu(false); }}
                    className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-white/10 hover:text-white flex items-center gap-2"
                  >
                      <Edit2 className="w-3 h-3" /> Renombrar
                  </button>
                  <div className="h-px bg-border"></div>
                  <button 
                    onClick={() => { onDeleteList(); setShowMenu(false); }}
                    className="w-full text-left px-3 py-2 text-sm text-rose-400 hover:bg-rose-900/20 hover:text-rose-300 flex items-center gap-2"
                  >
                      <Trash2 className="w-3 h-3" /> Eliminar lista
                  </button>
              </div>
          )}
          
          {/* Backdrop for menu */}
          {showMenu && (
             <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} onMouseDown={(e) => e.stopPropagation()}></div>
          )}
        </div>

        {/* Task List Area */}
        <div className="flex-1 overflow-y-auto px-2 py-2 custom-scrollbar min-h-[150px]">
          <SortableContext items={tasksIds}>
            {tasks.map(task => (
              <SortableTask key={task.id} task={task} onClick={onTaskClick} onDelete={onDeleteTask} />
            ))}
          </SortableContext>

          {isAdding && (
             <form onSubmit={handleSubmit} className="mb-2">
                 <textarea 
                    autoFocus
                    placeholder="Título de la tarjeta..."
                    className="w-full bg-surface border border-primary p-3 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none resize-none shadow-lg"
                    rows={3}
                    value={newTaskTitle}
                    onChange={e => setNewTaskTitle(e.target.value)}
                    onKeyDown={e => {
                        if(e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSubmit(e);
                        }
                    }}
                 />
                 <div className="flex items-center gap-2 mt-2">
                     <button type="submit" className="bg-primary hover:bg-primary-hover text-white px-3 py-1.5 rounded text-sm font-medium transition">Añadir Tarjeta</button>
                     <button type="button" onClick={() => setIsAdding(false)} className="p-1.5 hover:bg-white/10 rounded text-gray-400">
                         <X className="w-5 h-5" />
                     </button>
                 </div>
             </form>
          )}
        </div>

        {/* Footer */}
        {!isAdding && (
            <div className="p-3 pt-1">
            <button 
                onClick={() => setIsAdding(true)}
                className="w-full flex items-center gap-2 text-gray-400 hover:text-white hover:bg-white/5 p-2 rounded-lg transition text-sm group"
            >
                <Plus className="w-4 h-4 group-hover:text-accent transition-colors" /> Añadir una tarjeta
            </button>
            </div>
        )}
      </div>
    </div>
  );
};