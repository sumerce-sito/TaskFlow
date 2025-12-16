import React, { useState, useEffect } from 'react';
import { X, Cloud, Github, Database, Save, CheckCircle, AlertTriangle, Globe, Clock, Calendar, Users, UserPlus, Trash2, Key, RotateCw, Copy, Check, Pencil, Shield, HardDrive, Link } from 'lucide-react';
import { User } from '../types';

interface AuthData {
    name: string;
    key: string;
}

interface SettingsModalProps {
  onClose: () => void;
  currentDate?: string;
  onUpdateDate: (date: string) => void;
  members: User[];
  currentUser: User & { isAdmin?: boolean };
  authUsers: { name: string; accessKey: string }[];
  onAddMember: (name: string, key?: string) => void;
  onRemoveMember: (userId: string) => void;
  onUpdateMember: (userId: string, name: string, key?: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
    onClose, 
    currentDate, 
    onUpdateDate, 
    members, 
    currentUser, 
    authUsers,
    onAddMember,
    onRemoveMember,
    onUpdateMember
}) => {
  const [activeTab, setActiveTab] = useState<'timer' | 'members' | 'storage' | 'github'>('timer');
  const [storageType, setStorageType] = useState<'local' | 'gdrive'>('local');
  const [isSaved, setIsSaved] = useState(false);
  
  // Timer state
  const [selectedDate, setSelectedDate] = useState('');

  // Members state
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberKey, setNewMemberKey] = useState('');
  
  // Edit Member State
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editKey, setEditKey] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Google Drive (Apps Script) Config State
  const [gasUrl, setGasUrl] = useState('');
  const [gasToken, setGasToken] = useState('');

  useEffect(() => {
      if (currentDate) {
          const d = new Date(currentDate);
          const localIso = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
          setSelectedDate(localIso);
      }
      
      // Load Storage Config
      const savedStorage = localStorage.getItem('storage-config');
      if (savedStorage) {
          const config = JSON.parse(savedStorage);
          setStorageType(config.type);
          if (config.gdrive) {
              setGasUrl(config.gdrive.url || '');
              setGasToken(config.gdrive.token || '');
          }
      }
  }, [currentDate]);

  const handleSave = () => {
    setIsSaved(true);
    
    // Save Date
    if (selectedDate) {
        const dateObj = new Date(selectedDate);
        onUpdateDate(dateObj.toISOString());
    }

    // Save Storage Config
    const storageConfig = {
        type: storageType,
        gdrive: {
            url: gasUrl,
            token: gasToken
        }
    };
    localStorage.setItem('storage-config', JSON.stringify(storageConfig));

    setTimeout(() => {
        setIsSaved(false);
    }, 1500);
  };

  // --- MEMBER ACTIONS ---

  const generateKey = (setter: React.Dispatch<React.SetStateAction<string>>) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setter(result);
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newMemberName.trim()) return;
      
      onAddMember(newMemberName, newMemberKey);
      setNewMemberName('');
      setNewMemberKey('');
  };

  const startEditing = (member: User) => {
      setEditingMemberId(member.id);
      setEditName(member.name);
      // Find auth key if exists
      const auth = authUsers.find(u => u.name === member.name);
      setEditKey(auth ? auth.accessKey : '');
  };

  const saveEditing = () => {
      if(editingMemberId && editName.trim()) {
          onUpdateMember(editingMemberId, editName, editKey);
          setEditingMemberId(null);
      }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const getMemberKey = (name: string) => {
      return authUsers.find(u => u.name === name)?.accessKey;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div 
        className="bg-[#0D0D12] border border-border rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border bg-surface/50">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            Configuración & Gestión
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex h-[550px] flex-col md:flex-row">
          {/* Sidebar */}
          <div className="w-full md:w-56 border-b md:border-b-0 md:border-r border-border bg-surface/30 p-4 flex md:flex-col gap-2 overflow-x-auto shrink-0">
             <button 
              onClick={() => setActiveTab('timer')}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${activeTab === 'timer' ? 'bg-primary/20 text-primary-light border border-primary/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <Clock className="w-4 h-4" /> Temporizador
            </button>
             <button 
              onClick={() => setActiveTab('members')}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${activeTab === 'members' ? 'bg-primary/20 text-primary-light border border-primary/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <Users className="w-4 h-4" /> Miembros y Accesos
            </button>
            <button 
              onClick={() => setActiveTab('storage')}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${activeTab === 'storage' ? 'bg-primary/20 text-primary-light border border-primary/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <Database className="w-4 h-4" /> Almacenamiento
            </button>
            <button 
              onClick={() => setActiveTab('github')}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${activeTab === 'github' ? 'bg-primary/20 text-primary-light border border-primary/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <Github className="w-4 h-4" /> GitHub Pages
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 overflow-y-auto custom-scrollbar relative bg-background">
            
            {activeTab === 'timer' && (
                <div className="space-y-6 max-w-lg">
                    <div>
                        <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-accent" /> Fecha Límite del Evento
                        </h3>
                        <p className="text-sm text-gray-400 mb-6">
                            Configura la fecha y hora de finalización para el contador regresivo.
                        </p>

                        <div className="bg-surface p-6 rounded-xl border border-border">
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Seleccionar Fecha y Hora
                            </label>
                            <input 
                                type="datetime-local" 
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="w-full bg-[#0D0D12] border border-border rounded-lg p-3 text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none text-lg [color-scheme:dark]"
                            />
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'members' && (
                <div className="space-y-6 h-full flex flex-col">
                     <div className="shrink-0">
                         <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
                            <Users className="w-5 h-5 text-accent" /> Gestión de Equipo
                        </h3>
                        <p className="text-sm text-gray-400 mb-6">
                            {currentUser.isAdmin 
                                ? "Como administrador, puedes gestionar miembros y sus claves de acceso." 
                                : "Lista de miembros del tablero."}
                        </p>

                        {/* ADD MEMBER FORM (Admin Only) */}
                        {currentUser.isAdmin && (
                            <form onSubmit={handleAddMemberSubmit} className="bg-surface/30 p-4 rounded-xl border border-border mb-6">
                                <div className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-2">
                                    <UserPlus className="w-3 h-3" /> Añadir Nuevo Miembro
                                </div>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <input 
                                        type="text" 
                                        placeholder="Nombre completo..."
                                        value={newMemberName}
                                        onChange={(e) => setNewMemberName(e.target.value)}
                                        className="flex-[2] bg-background border border-border rounded px-3 py-2 text-sm text-white focus:border-primary outline-none"
                                    />
                                    <div className="flex-1 flex gap-2">
                                        <div className="relative w-full">
                                            <Key className="w-4 h-4 text-gray-500 absolute left-2.5 top-2.5" />
                                            <input 
                                                type="text" 
                                                placeholder="Clave (Opcional)"
                                                value={newMemberKey}
                                                onChange={(e) => setNewMemberKey(e.target.value)}
                                                className="w-full bg-background border border-border rounded pl-9 pr-2 py-2 text-sm text-white font-mono focus:border-accent outline-none"
                                            />
                                        </div>
                                        <button 
                                            type="button"
                                            onClick={() => generateKey(setNewMemberKey)}
                                            className="bg-surface border border-border px-3 rounded hover:bg-white/5 text-gray-400 hover:text-white transition"
                                            title="Generar clave"
                                        >
                                            <RotateCw className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <button 
                                        type="submit" 
                                        disabled={!newMemberName.trim()} 
                                        className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded font-medium transition disabled:opacity-50 text-sm whitespace-nowrap"
                                    >
                                        Añadir
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 pb-2">
                        <div className="space-y-2">
                            {/* Header Row */}
                            <div className="flex items-center px-4 py-2 text-xs font-bold text-gray-500 uppercase">
                                <div className="w-10"></div>
                                <div className="flex-1">Nombre</div>
                                {currentUser.isAdmin && <div className="w-40">Clave de Acceso</div>}
                                {currentUser.isAdmin && <div className="w-24 text-right">Acciones</div>}
                            </div>

                            {/* Member Rows */}
                            {members.map(member => {
                                const isEditing = editingMemberId === member.id;
                                const accessKey = getMemberKey(member.name);
                                const isMe = member.id === currentUser.id;

                                return (
                                    <div key={member.id} className={`flex items-center px-4 py-3 bg-surface rounded-lg border transition ${isEditing ? 'border-primary bg-primary/5' : 'border-border'}`}>
                                        
                                        {/* Avatar */}
                                        <div className="w-10 shrink-0 mr-4">
                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center text-xs font-bold text-white border border-gray-600">
                                                {member.avatar ? <img src={member.avatar} className="w-full h-full rounded-full" /> : member.initials}
                                            </div>
                                        </div>

                                        {/* Name */}
                                        <div className="flex-1 min-w-0 mr-4">
                                            {isEditing ? (
                                                <input 
                                                    autoFocus
                                                    type="text" 
                                                    value={editName}
                                                    onChange={(e) => setEditName(e.target.value)}
                                                    className="w-full bg-background border border-primary rounded px-2 py-1 text-sm text-white outline-none"
                                                />
                                            ) : (
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-medium text-white truncate flex items-center gap-2">
                                                        {member.name}
                                                        {getMemberKey(member.name) && <Shield className="w-3 h-3 text-accent" />}
                                                        {isMe && <span className="text-[10px] bg-primary/20 text-primary px-1.5 rounded">Tú</span>}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Key (Admin Only) */}
                                        {currentUser.isAdmin && (
                                            <div className="w-40 shrink-0 mr-4">
                                                {isEditing ? (
                                                    <div className="flex gap-1">
                                                        <input 
                                                            type="text" 
                                                            value={editKey}
                                                            onChange={(e) => setEditKey(e.target.value)}
                                                            className="w-full bg-background border border-primary rounded px-2 py-1 text-xs font-mono text-white outline-none"
                                                            placeholder="Sin clave"
                                                        />
                                                        <button onClick={() => generateKey(setEditKey)} className="p-1 text-gray-400 hover:text-white"><RotateCw className="w-3 h-3" /></button>
                                                    </div>
                                                ) : (
                                                    accessKey ? (
                                                        <div className="flex items-center gap-2 group/key">
                                                            <code className="bg-black/30 px-1.5 py-0.5 rounded text-xs text-gray-300 font-mono border border-white/5">
                                                                {accessKey}
                                                            </code>
                                                            <button onClick={() => copyToClipboard(accessKey)} className="opacity-0 group-hover/key:opacity-100 text-gray-500 hover:text-white transition">
                                                                {copiedKey === accessKey ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-gray-600 italic">Sin acceso</span>
                                                    )
                                                )}
                                            </div>
                                        )}

                                        {/* Actions (Admin Only) */}
                                        {currentUser.isAdmin && (
                                            <div className="w-24 shrink-0 flex items-center justify-end gap-1">
                                                {isEditing ? (
                                                    <>
                                                        <button onClick={saveEditing} className="p-1.5 bg-green-600/20 text-green-400 hover:bg-green-600 hover:text-white rounded transition"><Save className="w-4 h-4" /></button>
                                                        <button onClick={() => setEditingMemberId(null)} className="p-1.5 hover:bg-white/10 text-gray-400 hover:text-white rounded transition"><X className="w-4 h-4" /></button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <button onClick={() => startEditing(member)} className="p-1.5 hover:bg-white/10 text-gray-400 hover:text-white rounded transition" title="Editar"><Pencil className="w-4 h-4" /></button>
                                                        {!isMe && (
                                                            <button 
                                                                onClick={() => {
                                                                    if(confirm(`¿Eliminar a ${member.name} permanentemente?`)) {
                                                                        onRemoveMember(member.id);
                                                                    }
                                                                }} 
                                                                className="p-1.5 hover:bg-rose-900/20 text-gray-400 hover:text-rose-400 rounded transition" 
                                                                title="Eliminar"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'storage' && (
              <div className="space-y-6 max-w-lg">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">Proveedor de Archivos</h3>
                  <p className="text-sm text-gray-400 mb-4">Selecciona dónde se guardarán los archivos adjuntos de las tareas.</p>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div 
                        onClick={() => setStorageType('local')}
                        className={`cursor-pointer p-4 rounded-xl border-2 transition relative ${storageType === 'local' ? 'border-primary bg-primary/10' : 'border-border bg-surface hover:border-gray-500'}`}
                    >
                        <div className="font-bold text-white mb-1 flex items-center gap-2"><Database className="w-4 h-4" /> Local</div>
                        <div className="text-xs text-gray-400">Navegador (Base64). Límite bajo.</div>
                        {storageType === 'local' && <CheckCircle className="absolute top-2 right-2 w-4 h-4 text-primary" />}
                    </div>
                    
                    <div 
                        onClick={() => setStorageType('gdrive')}
                        className={`cursor-pointer p-4 rounded-xl border-2 transition relative ${storageType === 'gdrive' ? 'border-green-500 bg-green-900/20' : 'border-border bg-surface hover:border-gray-500'}`}
                    >
                        <div className="font-bold text-white mb-1 flex items-center gap-2"><HardDrive className="w-4 h-4 text-green-500" /> Google Drive</div>
                        <div className="text-xs text-gray-400">Apps Script Web App</div>
                        {storageType === 'gdrive' && <CheckCircle className="absolute top-2 right-2 w-4 h-4 text-green-500" />}
                    </div>
                  </div>

                  {storageType === 'gdrive' && (
                      <div className="bg-surface p-5 rounded-xl border border-border space-y-3 animate-in fade-in zoom-in duration-200">
                          <h4 className="text-sm font-bold text-green-400 uppercase mb-2 flex items-center gap-2">
                             <Cloud className="w-4 h-4" /> Configuración Apps Script
                          </h4>
                          <div className="space-y-3">
                              <div className="space-y-1">
                                <label className="text-xs text-gray-400">URL del Web App (Ej. script.google.com/macros/s/.../exec)</label>
                                <div className="relative">
                                    <Link className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
                                    <input 
                                        type="text" 
                                        placeholder="https://script.google.com/..." 
                                        value={gasUrl} 
                                        onChange={e => setGasUrl(e.target.value)}
                                        className="w-full bg-background border border-border rounded pl-9 pr-3 py-2 text-sm text-white focus:border-green-500 outline-none"
                                    />
                                </div>
                              </div>
                              <div className="space-y-1">
                                <label className="text-xs text-gray-400">Token Secreto (X-APP-TOKEN)</label>
                                <div className="relative">
                                    <Key className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
                                    <input 
                                        type="password" 
                                        placeholder="Tu token secreto..." 
                                        value={gasToken} 
                                        onChange={e => setGasToken(e.target.value)}
                                        className="w-full bg-background border border-border rounded pl-9 pr-3 py-2 text-sm text-white focus:border-green-500 outline-none"
                                    />
                                </div>
                              </div>
                              <p className="text-[10px] text-gray-500 mt-2">
                                  El script debe aceptar POST con JSON body: <code>{`{ token, fileName, mimeType, fileData }`}</code>
                              </p>
                          </div>
                      </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'github' && (
              <div className="space-y-6 max-w-2xl">
                 <div>
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <Globe className="w-5 h-5 text-accent" />
                        Guía de Despliegue
                    </h3>
                    <div className="p-4 bg-surface border border-border rounded-lg text-sm text-gray-300">
                        Para desplegar esta aplicación en GitHub Pages, usa el comando <code>npm run deploy</code>.
                        Asegúrate de configurar tu repositorio correctamente.
                    </div>
                 </div>
              </div>
            )}

            {/* Save Button Floating */}
            {activeTab !== 'members' && (
                <div className="absolute bottom-6 right-6">
                    <button 
                        onClick={handleSave}
                        className="flex items-center gap-2 bg-white text-black px-6 py-3 rounded-full font-bold hover:bg-gray-200 transition shadow-lg shadow-white/10"
                    >
                        {isSaved ? <CheckCircle className="w-5 h-5" /> : <Save className="w-5 h-5" />}
                        {isSaved ? 'Guardado' : 'Guardar Cambios'}
                    </button>
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};