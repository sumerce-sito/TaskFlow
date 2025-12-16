import React, { useState, useRef, useEffect } from 'react';
import { X, Calendar, User as UserIcon, CheckSquare, Tag, AlignLeft, MessageSquare, Clock, Plus, Paperclip, FileText, Trash2, Download, CloudLightning, HardDrive, Database } from 'lucide-react';
import { Task, User, Label, ChecklistItem, Comment, Attachment } from '../types';
import { format } from 'date-fns';

interface CardModalProps {
  task: Task;
  onClose: () => void;
  onUpdate: (updatedTask: Task) => void;
  listName: string;
  availableUsers: User[];
  availableLabels: Label[];
  onAddLabel: (label: Label) => void;
}

const AVAILABLE_COLORS = [
    'bg-indigo-600', 
    'bg-cyan-600', 
    'bg-rose-600', 
    'bg-purple-600', 
    'bg-emerald-600', 
    'bg-amber-600'
];

export const CardModal: React.FC<CardModalProps> = ({ task, onClose, onUpdate, listName, availableUsers, availableLabels, onAddLabel }) => {
  const [description, setDescription] = useState(task.description || '');
  const [newComment, setNewComment] = useState('');
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [isUploading, setIsUploading] = useState(false); 
  
  // Picker States
  const [isLabelPickerOpen, setIsLabelPickerOpen] = useState(false);
  const [isMemberPickerOpen, setIsMemberPickerOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // Checklist State
  const [checklistInputStr, setChecklistInputStr] = useState('');
  const [isChecklistVisible, setIsChecklistVisible] = useState(task.checklist.length > 0);
  
  // Custom Label State
  const [newLabelText, setNewLabelText] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(AVAILABLE_COLORS[0]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const checklistInputRef = useRef<HTMLInputElement>(null);

  // Helper to calculate progress
  const completedChecks = task.checklist.filter(i => i.isChecked).length;
  const totalChecks = task.checklist.length;
  const progress = totalChecks === 0 ? 0 : Math.round((completedChecks / totalChecks) * 100);

  const handleSaveDescription = () => {
    onUpdate({ ...task, description });
    setIsEditingDesc(false);
  };

  // --- CHECKLIST LOGIC ---
  const toggleChecklist = (itemId: string) => {
    const updatedChecklist = task.checklist.map(item => 
      item.id === itemId ? { ...item, isChecked: !item.isChecked } : item
    );
    onUpdate({ ...task, checklist: updatedChecklist });
  };

  const addChecklistItem = (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!checklistInputStr.trim()) return;

      const newItem: ChecklistItem = {
          id: `cl-${Date.now()}`,
          text: checklistInputStr,
          isChecked: false
      };

      onUpdate({ ...task, checklist: [...task.checklist, newItem] });
      setChecklistInputStr('');
      
      // Keep focus
      setTimeout(() => checklistInputRef.current?.focus(), 0);
  };

  const deleteChecklistItem = (itemId: string) => {
      const updatedChecklist = task.checklist.filter(i => i.id !== itemId);
      onUpdate({ ...task, checklist: updatedChecklist });
  };

  // --- LABEL LOGIC ---
  const toggleLabel = (labelId: string) => {
    const label = availableLabels.find(l => l.id === labelId);
    if (!label) return;

    const exists = task.labels.find(l => l.id === labelId);
    let newLabels;
    if (exists) {
      newLabels = task.labels.filter(l => l.id !== labelId);
    } else {
      newLabels = [...task.labels, label];
    }
    onUpdate({ ...task, labels: newLabels });
  };

  const handleCreateLabel = () => {
      if (!newLabelText.trim()) return;
      const newLabel: Label = {
          id: `l-${Date.now()}`,
          text: newLabelText,
          color: newLabelColor
      };
      
      onAddLabel(newLabel);
      onUpdate({ ...task, labels: [...task.labels, newLabel] });
      
      setNewLabelText('');
      setNewLabelColor(AVAILABLE_COLORS[0]);
  };

  // --- MEMBERS LOGIC ---
  const toggleMember = (userId: string) => {
      const user = availableUsers.find(u => u.id === userId);
      if (!user) return;

      const exists = task.members.find(m => m.id === userId);
      let newMembers;
      if (exists) {
          newMembers = task.members.filter(m => m.id !== userId);
      } else {
          newMembers = [...task.members, user];
      }
      onUpdate({ ...task, members: newMembers });
  };

  // --- DATES LOGIC ---
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const dateVal = e.target.value; // YYYY-MM-DDThh:mm
      if (!dateVal) return;
      // Store as ISO string
      onUpdate({ ...task, dueDate: new Date(dateVal).toISOString() });
      setIsDatePickerOpen(false);
  };

  // --- COMMENTS LOGIC ---
  const addComment = () => {
    if (!newComment.trim()) return;
    const comment: Comment = {
      id: Date.now().toString(),
      userId: 'u1', // Simulating current user
      text: newComment,
      createdAt: new Date().toISOString()
    };
    onUpdate({ ...task, comments: [...task.comments, comment] });
    setNewComment('');
  };

  // --- ATTACHMENTS LOGIC ---
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    
    // Check Storage Config
    const storageConfigStr = localStorage.getItem('storage-config');
    let useGDrive = false;
    let gasConfig = null;

    if (storageConfigStr) {
        const config = JSON.parse(storageConfigStr);
        if (config.type === 'gdrive' && config.gdrive && config.gdrive.url) {
            useGDrive = true;
            gasConfig = config.gdrive;
        }
    }

    try {
        if (useGDrive && gasConfig) {
            // GOOGLE DRIVE / APPS SCRIPT UPLOAD
            const reader = new FileReader();
            
            reader.onload = async (e) => {
                const base64Data = (e.target?.result as string).split(',')[1];
                
                try {
                    const response = await fetch(gasConfig.url, {
                        method: 'POST',
                        body: JSON.stringify({
                            token: gasConfig.token, // Secret Token
                            fileName: file.name,
                            mimeType: file.type,
                            fileData: base64Data
                        })
                    });
                    
                    const result = await response.json();
                    
                    if (result.error) {
                        throw new Error(result.error);
                    }

                    const newAttachment: Attachment = {
                        id: result.id || `att-${Date.now()}`,
                        name: result.name || file.name,
                        type: file.type,
                        url: result.url,
                        size: file.size,
                        uploadedAt: new Date().toISOString(),
                    };
                    
                    onUpdate({ ...task, attachments: [...(task.attachments || []), newAttachment] });
                } catch (err) {
                    console.error("GAS Upload Error", err);
                    alert("Error subiendo a Drive. Verifica tu Token o URL.");
                } finally {
                    setIsUploading(false);
                }
            };
            
            reader.readAsDataURL(file);

        } else {
             // LOCAL (BASE64) FALLBACK
            if (file.size > 2 * 1024 * 1024) { 
                alert("⚠️ Archivo demasiado grande para almacenamiento local (Límite: 2MB). Configura Google Drive para archivos más grandes.");
                setIsUploading(false);
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                const result = e.target?.result as string;
                
                const newAttachment: Attachment = {
                    id: `att-${Date.now()}`,
                    name: file.name,
                    type: file.type,
                    url: result, 
                    size: file.size,
                    uploadedAt: new Date().toISOString(),
                };

                const currentAttachments = task.attachments || [];
                onUpdate({ ...task, attachments: [...currentAttachments, newAttachment] });
                setIsUploading(false);
            };
            reader.readAsDataURL(file);
        }
    } catch (error) {
        console.error("Error handling file", error);
        alert("Error general al procesar el archivo.");
        setIsUploading(false);
    } finally {
        event.target.value = '';
    }
  };

  const deleteAttachment = (attId: string) => {
    if (confirm('¿Estás seguro de eliminar este adjunto?')) {
      const updatedAttachments = task.attachments.filter(a => a.id !== attId);
      onUpdate({ ...task, attachments: updatedAttachments });
    }
  };

  const getFileIcon = (type: string) => {
    if (type.includes('image')) return <div className="w-10 h-10 bg-purple-900/50 rounded flex items-center justify-center text-purple-400 font-bold text-xs">IMG</div>;
    if (type.includes('pdf')) return <div className="w-10 h-10 bg-rose-900/50 rounded flex items-center justify-center text-rose-400 font-bold text-xs">PDF</div>;
    if (type.includes('spreadsheet') || type.includes('excel')) return <div className="w-10 h-10 bg-emerald-900/50 rounded flex items-center justify-center text-emerald-400 font-bold text-xs">XLS</div>;
    return <div className="w-10 h-10 bg-gray-800 rounded flex items-center justify-center text-gray-400"><FileText className="w-5 h-5" /></div>;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div 
        className="bg-background border border-border rounded-xl shadow-2xl w-full max-w-4xl min-h-[600px] flex flex-col md:flex-row overflow-hidden animate-in fade-in zoom-in duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Main Content Area */}
        <div className="flex-1 p-6 md:p-8 bg-background overflow-y-auto max-h-[90vh]">
          {/* Header */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white mb-2">{task.title}</h2>
            <div className="text-sm text-gray-400">
              en lista <span className="font-semibold text-accent underline decoration-dotted">{listName}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 mb-8">
            {/* Members Section */}
            {task.members.length > 0 && (
               <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3 tracking-wider">Miembros</h3>
                <div className="flex gap-2">
                  {task.members.map(m => (
                    <div key={m.id} className="w-9 h-9 rounded-full bg-primary flex items-center justify-center ring-2 ring-background hover:ring-accent transition cursor-pointer" title={m.name}>
                        {m.avatar ? <img src={m.avatar} className="w-full h-full rounded-full" /> : <span className="text-xs font-bold text-white">{m.initials}</span>}
                    </div>
                  ))}
                  <button 
                    onClick={() => setIsMemberPickerOpen(!isMemberPickerOpen)}
                    className="w-9 h-9 rounded-full bg-surface border border-dashed border-gray-500 flex items-center justify-center text-gray-400 hover:text-white hover:border-white transition relative"
                  >
                    <Plus className="w-5 h-5" />
                    {/* Members Picker Dropdown */}
                    {isMemberPickerOpen && (
                        <div className="absolute top-full left-0 mt-2 w-56 bg-[#0D0D12] border border-border rounded-xl shadow-2xl z-50 p-2 animate-in fade-in zoom-in duration-200">
                             <div className="flex justify-between items-center mb-2 px-1">
                                <span className="text-xs font-bold text-gray-400 uppercase">Miembros</span>
                                <button onClick={(e) => {e.stopPropagation(); setIsMemberPickerOpen(false)}}><X className="w-4 h-4 text-gray-400 hover:text-white" /></button>
                            </div>
                            <div className="space-y-1">
                                {availableUsers.map(user => {
                                    const isActive = task.members.some(m => m.id === user.id);
                                    return (
                                        <div
                                            key={user.id}
                                            onClick={(e) => {e.stopPropagation(); toggleMember(user.id);}}
                                            className={`flex items-center gap-2 p-2 rounded hover:bg-white/10 cursor-pointer ${isActive ? 'bg-primary/20' : ''}`}
                                        >
                                            <div className="w-6 h-6 rounded-full bg-surface border border-gray-600 flex items-center justify-center text-[10px] text-white font-bold">
                                                {user.initials}
                                            </div>
                                            <span className="text-sm text-gray-200 flex-1">{user.name}</span>
                                            {isActive && <CheckSquare className="w-4 h-4 text-accent" />}
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                  </button>
                </div>
               </div>
            )}

            {/* Labels Section */}
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3 tracking-wider">Etiquetas</h3>
              <div className="flex flex-wrap gap-2">
                {task.labels.length > 0 && task.labels.map(l => (
                  <span key={l.id} className={`${l.color} bg-opacity-90 text-white px-2.5 py-1 rounded text-xs font-bold hover:brightness-110 cursor-pointer transition shadow-sm`}>
                    {l.text}
                  </span>
                ))}
                <div className="relative">
                    <button 
                        onClick={() => setIsLabelPickerOpen(!isLabelPickerOpen)}
                        className="w-7 h-7 rounded bg-surface border border-dashed border-gray-500 flex items-center justify-center text-gray-400 hover:text-white hover:border-white transition"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                    
                    {/* LABEL PICKER DROPDOWN */}
                    {isLabelPickerOpen && (
                        <div className="absolute left-0 top-full mt-2 w-60 bg-[#0D0D12] border border-border rounded-xl shadow-2xl z-50 p-3 animate-in fade-in zoom-in duration-200 flex flex-col gap-2">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-xs font-bold text-gray-400 uppercase">Etiquetas</span>
                                <button onClick={(e) => {e.stopPropagation(); setIsLabelPickerOpen(false)}}><X className="w-4 h-4 text-gray-400 hover:text-white" /></button>
                            </div>
                            
                            {/* Existing Labels List */}
                            <div className="space-y-1.5 max-h-[150px] overflow-y-auto custom-scrollbar">
                                {availableLabels.map(label => {
                                    const isActive = task.labels.some(l => l.id === label.id);
                                    return (
                                        <div
                                            key={label.id}
                                            onClick={(e) => {e.stopPropagation(); toggleLabel(label.id);}}
                                            className={`w-full text-left px-3 py-1.5 rounded text-xs font-bold flex items-center justify-between transition cursor-pointer hover:opacity-90 ${label.color} ${isActive ? 'ring-2 ring-white' : ''}`}
                                        >
                                            <span className="text-white drop-shadow-sm truncate">{label.text}</span>
                                            {isActive && <CheckSquare className="w-4 h-4 text-white" />}
                                        </div>
                                    );
                                })}
                            </div>

                            <hr className="border-border my-1" />

                            {/* Create New Label */}
                            <div className="space-y-2">
                                <span className="text-[10px] font-bold text-gray-500 uppercase">Crear Nueva</span>
                                <input 
                                    type="text" 
                                    placeholder="Nombre..." 
                                    value={newLabelText}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) => setNewLabelText(e.target.value)}
                                    className="w-full bg-surface border border-border rounded px-2 py-1 text-xs text-white focus:border-primary outline-none"
                                />
                                <div className="flex gap-2 flex-wrap">
                                    {AVAILABLE_COLORS.map(color => (
                                        <div 
                                            key={color}
                                            onClick={(e) => {e.stopPropagation(); setNewLabelColor(color);}}
                                            className={`w-5 h-5 rounded-full cursor-pointer ${color} ${newLabelColor === color ? 'ring-2 ring-white ring-offset-1 ring-offset-background' : ''}`}
                                        />
                                    ))}
                                </div>
                                <button 
                                    onClick={(e) => {e.stopPropagation(); handleCreateLabel();}}
                                    disabled={!newLabelText.trim()}
                                    className="w-full bg-surface hover:bg-white/10 border border-border text-xs text-white py-1.5 rounded transition disabled:opacity-50"
                                >
                                    Crear
                                </button>
                            </div>
                        </div>
                    )}
                </div>
              </div>
            </div>
            
            {/* Due Date Display */}
            {task.dueDate && (
                 <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3 tracking-wider">Fecha</h3>
                  <div className="flex items-center gap-2 bg-surface border border-border px-3 py-1.5 rounded text-sm text-white">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span>{format(new Date(task.dueDate), 'PPP p')}</span>
                      <button onClick={() => onUpdate({ ...task, dueDate: undefined })} className="ml-2 hover:text-rose-400"><X className="w-3 h-3" /></button>
                  </div>
                 </div>
            )}
          </div>

          {/* Description */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-3 text-gray-300">
              <AlignLeft className="w-5 h-5 text-accent" />
              <h3 className="font-semibold text-lg">Descripción</h3>
            </div>
            
            {isEditingDesc ? (
              <div className="space-y-3">
                <textarea 
                  className="w-full p-4 bg-surface border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none min-h-[120px] text-gray-200 placeholder-gray-600"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Añadir una descripción más detallada..."
                  autoFocus
                />
                <div className="flex gap-2">
                  <button onClick={handleSaveDescription} className="px-4 py-2 bg-primary text-white rounded hover:bg-primary-hover transition font-medium">Guardar</button>
                  <button onClick={() => setIsEditingDesc(false)} className="px-4 py-2 text-gray-400 hover:bg-surface rounded transition">Cancelar</button>
                </div>
              </div>
            ) : (
              <div 
                onClick={() => setIsEditingDesc(true)}
                className="min-h-[60px] p-4 rounded-lg cursor-pointer hover:bg-surface transition text-gray-300 border border-transparent hover:border-border"
              >
                {task.description || <span className="text-gray-500 italic">Añadir una descripción más detallada...</span>}
              </div>
            )}
          </div>

          {/* Attachments Section */}
          <div className="mb-8">
             <div className="flex items-center justify-between mb-3">
                 <div className="flex items-center gap-3 text-gray-300">
                    <Paperclip className="w-5 h-5 text-accent" />
                    <h3 className="font-semibold text-lg">Adjuntos</h3>
                 </div>
             </div>

             <div className="space-y-3">
                 {task.attachments && task.attachments.length > 0 ? (
                    task.attachments.map(att => (
                        <div key={att.id} className="flex items-center gap-3 p-3 bg-surface hover:bg-surface/80 rounded-lg group border border-border transition">
                            {/* Preview / Icon */}
                            {att.type.startsWith('image/') ? (
                                <div className="w-16 h-12 bg-black rounded overflow-hidden flex-shrink-0">
                                    <img src={att.url} alt={att.name} className="w-full h-full object-cover" />
                                </div>
                            ) : (
                                getFileIcon(att.type)
                            )}

                            <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm text-white truncate" title={att.name}>{att.name}</h4>
                                <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                                    <span>Agregado {format(new Date(att.uploadedAt), 'MMM d, yyyy')}</span>
                                    <span>{Math.round(att.size / 1024)} KB</span>
                                    <span>•</span>
                                    <span onClick={() => deleteAttachment(att.id)} className="text-gray-400 hover:text-rose-400 hover:underline cursor-pointer">Eliminar</span>
                                    {att.url.includes('google') || att.url.includes('drive') ? (
                                        <span className="flex items-center gap-0.5 text-green-400"><HardDrive className="w-3 h-3"/> Drive</span>
                                    ) : (
                                        <span className="flex items-center gap-0.5 text-gray-400"><Database className="w-3 h-3"/> Local</span>
                                    )}
                                </div>
                            </div>
                            
                            <a href={att.url} download={att.name} target="_blank" rel="noreferrer" className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded transition">
                                <Download className="w-4 h-4" />
                            </a>
                        </div>
                    ))
                 ) : (
                     <div className="text-sm text-gray-500 italic px-2">No hay archivos adjuntos.</div>
                 )}
                 
                 <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    onChange={handleFileUpload}
                 />
                 
                 <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="mt-2 text-sm bg-surface hover:bg-border px-3 py-1.5 rounded text-gray-300 hover:text-white transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                 >
                    {isUploading ? (
                        <>
                            <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                            Subiendo...
                        </>
                    ) : (
                        <>
                            <Plus className="w-3.5 h-3.5" /> Añadir adjunto
                        </>
                    )}
                 </button>
             </div>
          </div>

          {/* Checklist */}
          {(isChecklistVisible || task.checklist.length > 0) && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                 <div className="flex items-center gap-3 text-gray-300">
                  <CheckSquare className="w-5 h-5 text-accent" />
                  <h3 className="font-semibold text-lg">Lista de tareas</h3>
                 </div>
                 {task.checklist.length > 0 && (
                     <button className="text-xs bg-surface hover:bg-border px-3 py-1.5 rounded text-gray-400 hover:text-white transition">
                         Ocultar completadas
                     </button>
                 )}
              </div>

              {/* Progress Bar */}
              {task.checklist.length > 0 && (
                <div className="flex items-center gap-3 mb-4">
                    <span className="text-xs font-medium w-8 text-right text-gray-400">{progress}%</span>
                    <div className="flex-1 bg-surface rounded-full h-1.5 overflow-hidden">
                    <div className="bg-accent h-full rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>
              )}

              <div className="space-y-1 mb-3">
                {task.checklist.map(item => (
                  <div key={item.id} className="flex items-center gap-3 group p-2 hover:bg-surface/50 rounded transition">
                    <input 
                      type="checkbox" 
                      checked={item.isChecked}
                      onChange={() => toggleChecklist(item.id)}
                      className="w-4 h-4 rounded border-gray-600 bg-transparent text-accent focus:ring-accent focus:ring-offset-background cursor-pointer" 
                    />
                    <span className={`flex-1 transition ${item.isChecked ? 'line-through text-gray-500' : 'text-gray-200'}`}>
                      {item.text}
                    </span>
                    <button onClick={() => deleteChecklistItem(item.id)} className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-rose-400 transition">
                        <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add Checklist Item Input */}
              <form onSubmit={addChecklistItem} className="pl-9">
                  <input 
                    ref={checklistInputRef}
                    type="text" 
                    placeholder="Añadir un elemento..." 
                    className="w-full bg-transparent border border-transparent hover:border-border focus:border-primary rounded px-3 py-1.5 text-sm text-white focus:bg-surface outline-none transition"
                    value={checklistInputStr}
                    onChange={(e) => setChecklistInputStr(e.target.value)}
                  />
              </form>
            </div>
          )}

          {/* Activity / Comments */}
          <div>
            <div className="flex items-center gap-3 mb-4 text-gray-300">
              <MessageSquare className="w-5 h-5 text-accent" />
              <h3 className="font-semibold text-lg">Actividad</h3>
            </div>
            
            <div className="flex gap-4 mb-6">
               <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-xs ring-2 ring-background">
                 <UserIcon className="w-4 h-4" />
               </div>
               <div className="flex-1">
                 <div className="bg-surface border border-border rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-primary transition">
                   <textarea 
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="w-full p-3 bg-transparent outline-none resize-none text-sm text-gray-200 placeholder-gray-600"
                    rows={2}
                    placeholder="Escribe un comentario..."
                   />
                   <div className="bg-black/20 p-2 flex justify-between items-center border-t border-border">
                      <span className="text-xs text-gray-500">Tip: presiona M para comentar</span>
                      <button 
                        onClick={addComment}
                        disabled={!newComment.trim()}
                        className="px-4 py-1.5 bg-primary text-white text-sm rounded hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition font-medium"
                      >
                        Comentar
                      </button>
                   </div>
                 </div>
               </div>
            </div>

            <div className="space-y-6">
              {task.comments.map(comment => (
                <div key={comment.id} className="flex gap-4 group">
                  <div className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center text-gray-400">
                     <UserIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="font-semibold text-sm text-white">{availableUsers.find(u => u.id === comment.userId)?.name || 'Usuario'}</span>
                      <span className="text-xs text-gray-500">{new Date(comment.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="text-sm text-gray-300 p-3 rounded-lg bg-surface border border-border inline-block">
                      {comment.text}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Actions */}
        <div className="w-full md:w-64 bg-[#0B0B0E] p-6 border-l border-border flex flex-col gap-3">
          <div className="flex justify-between items-center md:hidden mb-4">
             <h3 className="font-bold text-gray-400">Acciones</h3>
             <button onClick={onClose}><X className="w-6 h-6 text-gray-400" /></button>
          </div>
          <button onClick={onClose} className="hidden md:flex absolute top-4 right-4 p-2 hover:bg-surface rounded-full transition text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>

          <h3 className="text-xs font-bold text-gray-500 uppercase mt-4 tracking-wider">Añadir a tarjeta</h3>
          
          <div className="relative">
            <button 
                onClick={() => setIsMemberPickerOpen(!isMemberPickerOpen)}
                className="w-full flex items-center gap-2 p-2.5 bg-surface hover:bg-surface/80 rounded transition text-sm text-gray-300 hover:text-white text-left"
            >
                <UserIcon className="w-4 h-4 text-accent" /> Miembros
            </button>
             {/* SIDEBAR MEMBERS PICKER */}
             {isMemberPickerOpen && (
                <div className="absolute left-0 top-full mt-2 w-64 bg-[#0D0D12] border border-border rounded-xl shadow-2xl z-50 p-2 animate-in fade-in zoom-in duration-200">
                     <div className="flex justify-between items-center mb-2 px-1">
                        <span className="text-xs font-bold text-gray-400 uppercase">Miembros</span>
                        <button onClick={() => setIsMemberPickerOpen(false)}><X className="w-4 h-4 text-gray-400 hover:text-white" /></button>
                    </div>
                    <div className="space-y-1 max-h-[200px] overflow-y-auto custom-scrollbar">
                        {availableUsers.map(user => {
                            const isActive = task.members.some(m => m.id === user.id);
                            return (
                                <div
                                    key={user.id}
                                    onClick={() => toggleMember(user.id)}
                                    className={`flex items-center gap-2 p-2 rounded hover:bg-white/10 cursor-pointer ${isActive ? 'bg-primary/20 ring-1 ring-primary/50' : ''}`}
                                >
                                    <div className="w-6 h-6 rounded-full bg-surface border border-gray-600 flex items-center justify-center text-[10px] text-white font-bold">
                                        {user.initials}
                                    </div>
                                    <span className="text-sm text-gray-200 flex-1">{user.name}</span>
                                    {isActive && <CheckSquare className="w-4 h-4 text-accent" />}
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
          </div>
          
          <div className="relative">
            <button 
                onClick={() => setIsLabelPickerOpen(!isLabelPickerOpen)}
                className="w-full flex items-center gap-2 p-2.5 bg-surface hover:bg-surface/80 rounded transition text-sm text-gray-300 hover:text-white text-left"
            >
                <Tag className="w-4 h-4 text-accent" /> Etiquetas
            </button>
             {/* SIDEBAR LABEL PICKER (Re-implemented here for sidebar click) */}
             {isLabelPickerOpen && (
                <div className="absolute left-0 top-full mt-2 w-64 bg-[#0D0D12] border border-border rounded-xl shadow-2xl z-50 p-3 animate-in fade-in zoom-in duration-200 flex flex-col gap-2">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-gray-400 uppercase">Etiquetas</span>
                        <button onClick={() => setIsLabelPickerOpen(false)}><X className="w-4 h-4 text-gray-400 hover:text-white" /></button>
                    </div>
                    <div className="space-y-1.5 max-h-[150px] overflow-y-auto custom-scrollbar">
                        {availableLabels.map(label => {
                            const isActive = task.labels.some(l => l.id === label.id);
                            return (
                                <div
                                    key={label.id}
                                    onClick={() => toggleLabel(label.id)}
                                    className={`w-full text-left px-3 py-1.5 rounded text-xs font-bold flex items-center justify-between transition cursor-pointer hover:opacity-90 ${label.color} ${isActive ? 'ring-2 ring-white' : ''}`}
                                >
                                    <span className="text-white drop-shadow-sm truncate">{label.text}</span>
                                    {isActive && <CheckSquare className="w-4 h-4 text-white" />}
                                </div>
                            );
                        })}
                    </div>
                    <hr className="border-border my-1" />
                    <div className="space-y-2">
                         <span className="text-[10px] font-bold text-gray-500 uppercase">Crear Nueva</span>
                        <input 
                            type="text" 
                            placeholder="Nombre..." 
                            value={newLabelText}
                            onChange={(e) => setNewLabelText(e.target.value)}
                            className="w-full bg-surface border border-border rounded px-2 py-1 text-xs text-white focus:border-primary outline-none"
                        />
                        <div className="flex gap-2 flex-wrap">
                            {AVAILABLE_COLORS.map(color => (
                                <div 
                                    key={color}
                                    onClick={() => setNewLabelColor(color)}
                                    className={`w-5 h-5 rounded-full cursor-pointer ${color} ${newLabelColor === color ? 'ring-2 ring-white ring-offset-1 ring-offset-background' : ''}`}
                                />
                            ))}
                        </div>
                        <button 
                            onClick={handleCreateLabel}
                            disabled={!newLabelText.trim()}
                            className="w-full bg-surface hover:bg-white/10 border border-border text-xs text-white py-1.5 rounded transition disabled:opacity-50"
                        >
                            Crear
                        </button>
                    </div>
                </div>
            )}
          </div>

          <button 
            onClick={() => {
                setIsChecklistVisible(true);
                setTimeout(() => checklistInputRef.current?.focus(), 100);
            }}
            className="flex items-center gap-2 p-2.5 bg-surface hover:bg-surface/80 rounded transition text-sm text-gray-300 hover:text-white text-left"
          >
            <CheckSquare className="w-4 h-4 text-accent" /> Checklist
          </button>
          
          <div className="relative">
            <button 
                onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                className="w-full flex items-center gap-2 p-2.5 bg-surface hover:bg-surface/80 rounded transition text-sm text-gray-300 hover:text-white text-left"
            >
                <Calendar className="w-4 h-4 text-accent" /> Fechas
            </button>
            {isDatePickerOpen && (
                <div className="absolute left-0 top-full mt-2 w-64 bg-[#0D0D12] border border-border rounded-xl shadow-2xl z-50 p-4 animate-in fade-in zoom-in duration-200">
                    <h4 className="text-xs font-bold text-gray-400 uppercase mb-3">Fecha de Vencimiento</h4>
                    <input 
                        type="datetime-local" 
                        onChange={handleDateChange}
                        className="w-full bg-surface border border-border rounded p-2 text-white text-sm focus:border-primary outline-none [color-scheme:dark]"
                    />
                </div>
            )}
          </div>
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 p-2.5 bg-surface hover:bg-surface/80 rounded transition text-sm text-gray-300 hover:text-white text-left"
          >
            <Paperclip className="w-4 h-4 text-accent" /> Adjuntos
          </button>

          <h3 className="text-xs font-bold text-gray-500 uppercase mt-6 tracking-wider">Acciones</h3>
          <button className="flex items-center gap-2 p-2.5 bg-surface hover:bg-surface/80 rounded transition text-sm text-gray-300 hover:text-white text-left">
             Mover
          </button>
          <button className="flex items-center gap-2 p-2.5 bg-surface hover:bg-surface/80 rounded transition text-sm text-gray-300 hover:text-white text-left">
             Copiar
          </button>
           <button className="flex items-center gap-2 p-2.5 bg-rose-950/30 text-rose-400 hover:bg-rose-950/50 rounded transition text-sm mt-auto border border-rose-900/50">
             Archivar
          </button>
        </div>
      </div>
    </div>
  );
};