import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '../types';
import { Clock, MessageSquare, CheckSquare, AlignLeft, User, MoreHorizontal, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  task: Task;
  onClick: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

export const SortableTask: React.FC<Props> = ({ task, onClick, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);
  
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: 'TASK',
      task,
    },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    touchAction: 'none', // Critical for mobile drag and drop
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="opacity-40 bg-surface border-2 border-dashed border-primary/50 rounded-lg h-[100px] mb-3"
      />
    );
  }

  // Calculate badge stats
  const commentsCount = task.comments.length;
  const checklistTotal = task.checklist.length;
  const checklistDone = task.checklist.filter(c => c.isChecked).length;
  const showChecklist = checklistTotal > 0;
  
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if(confirm('¿Eliminar esta tarea?')) {
        onDelete(task.id);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick(task)}
      onMouseEnter={() => setShowMenu(true)}
      onMouseLeave={() => setShowMenu(false)}
      className="group bg-surface hover:bg-surface/80 p-4 rounded-lg shadow-lg border border-border hover:border-primary/50 cursor-grab active:cursor-grabbing mb-3 transition-all duration-200 select-none relative"
    >
      {/* Three dots menu */}
      <div 
        className={`absolute top-2 right-2 p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white transition opacity-0 group-hover:opacity-100 ${showMenu ? 'opacity-100' : ''}`}
        onClick={handleDelete}
        title="Eliminar Tarea"
      >
         <MoreHorizontal className="w-4 h-4" />
      </div>

      {/* Labels */}
      <div className="flex flex-wrap gap-1.5 mb-3 pr-6">
        {task.labels.map((label) => (
          <div
            key={label.id}
            className={`h-5 px-2.5 flex items-center rounded text-[10px] font-bold text-white tracking-wide ${label.color} shadow-sm`}
            title={label.text}
          >
            {label.text}
          </div>
        ))}
      </div>

      <div className="text-gray-100 font-medium mb-3 leading-snug">
        {task.title}
      </div>

      {/* Footer Metas */}
      <div className="flex items-center justify-between mt-3 text-gray-400">
        <div className="flex items-center gap-3 text-xs font-medium">
          {task.dueDate && (
             <div className={`flex items-center gap-1.5 px-2 py-1 rounded bg-background/50 border border-border ${new Date(task.dueDate) < new Date() ? 'text-rose-400 border-rose-900/50' : ''}`}>
               <Clock className="w-3.5 h-3.5" />
               <span>{format(new Date(task.dueDate), 'MMM d')}</span>
             </div>
          )}
          
          {task.description && <AlignLeft className="w-4 h-4 text-gray-500" />}
          
          {commentsCount > 0 && (
            <div className="flex items-center gap-1 hover:text-gray-300 transition-colors">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{commentsCount}</span>
            </div>
          )}

          {showChecklist && (
            <div className={`flex items-center gap-1 ${checklistDone === checklistTotal ? 'text-accent' : ''}`}>
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{checklistDone}/{checklistTotal}</span>
            </div>
          )}
        </div>

        {/* Member Icons */}
        <div className="flex -space-x-2">
          {task.members.map((member) => (
            <div
              key={member.id}
              className="w-7 h-7 rounded-full bg-primary flex items-center justify-center ring-2 ring-background text-[10px] font-bold text-white shadow-sm"
              title={member.name}
            >
                {member.avatar ? <img src={member.avatar} className="w-full h-full rounded-full" /> : <User className="w-4 h-4" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};