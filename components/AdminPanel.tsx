import React, { useState } from 'react';
import { X, Shield, Key, UserPlus, Trash2, Copy, Check, Pencil, RotateCw, Save } from 'lucide-react';

interface AuthUser {
  name: string;
  accessKey: string;
}

interface AdminPanelProps {
  onClose: () => void;
  authorizedUsers: AuthUser[];
  onAddUser: (name: string, key: string) => void;
  onRemoveUser: (name: string) => void;
  onUpdateUser: (originalName: string, newName: string, newKey: string) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onClose, authorizedUsers, onAddUser, onRemoveUser, onUpdateUser }) => {
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [editingUser, setEditingUser] = useState<string | null>(null); // Stores the original name of user being edited
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const generateKey = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setKey(result);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name && key) {
      if (editingUser) {
        // Update existing
        onUpdateUser(editingUser, name, key);
        setEditingUser(null);
      } else {
        // Add new
        onAddUser(name, key);
      }
      resetForm();
    }
  };

  const handleEditClick = (user: AuthUser) => {
    setName(user.name);
    setKey(user.accessKey);
    setEditingUser(user.name);
  };

  const resetForm = () => {
    setName('');
    setKey('');
    setEditingUser(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div 
        className="bg-[#0D0D12] border border-border rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-border bg-surface/50">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-accent" /> Panel de Administrador
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-gray-400 mb-6">
            Gestiona los miembros autorizados. Aquí puedes asignar, cambiar o eliminar las claves de acceso.
          </p>

          {/* Form (Add or Edit) */}
          <div className={`p-4 rounded-xl border mb-6 transition-colors ${editingUser ? 'bg-primary/10 border-primary/50' : 'bg-surface/30 border-border'}`}>
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-bold text-white uppercase flex items-center gap-2">
                    {editingUser ? <><Pencil className="w-4 h-4" /> Editando Usuario</> : <><UserPlus className="w-4 h-4" /> Añadir Miembro</>}
                </h3>
                {editingUser && (
                    <button onClick={resetForm} className="text-xs text-gray-400 hover:text-white underline">Cancelar</button>
                )}
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                    <input 
                        type="text" 
                        placeholder="Nombre del usuario..."
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-background border border-border rounded px-3 py-2 text-sm text-white focus:border-accent outline-none"
                    />
                </div>
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <input 
                            type="text" 
                            placeholder="Clave de acceso"
                            value={key}
                            onChange={(e) => setKey(e.target.value)}
                            className="w-full bg-background border border-border rounded px-3 py-2 text-sm text-white font-mono"
                        />
                    </div>
                    <button 
                        type="button" 
                        onClick={generateKey} 
                        className="bg-surface hover:bg-white/10 text-gray-300 px-3 rounded border border-border text-xs font-medium flex items-center gap-1"
                        title="Generar nueva clave"
                    >
                        <RotateCw className="w-3.5 h-3.5" /> Generar
                    </button>
                </div>
                <button 
                    type="submit" 
                    disabled={!name || !key}
                    className={`w-full text-white py-2 rounded text-sm font-bold transition disabled:opacity-50 flex items-center justify-center gap-2 ${editingUser ? 'bg-green-600 hover:bg-green-700' : 'bg-primary hover:bg-primary-hover'}`}
                >
                    {editingUser ? <><Save className="w-4 h-4" /> Guardar Cambios</> : 'Autorizar Acceso'}
                </button>
            </form>
          </div>

          {/* User List */}
          <h3 className="text-xs font-bold text-gray-500 uppercase mb-3">Usuarios Autorizados ({authorizedUsers.length})</h3>
          <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar">
            {authorizedUsers.length === 0 ? (
                <div className="text-center py-4 text-gray-500 text-sm italic">
                    No hay usuarios registrados. Solo tú tienes acceso.
                </div>
            ) : (
                authorizedUsers.map((user, idx) => (
                    <div key={idx} className={`flex items-center justify-between p-3 rounded-lg border transition ${editingUser === user.name ? 'bg-primary/10 border-primary/50' : 'bg-surface border-border'}`}>
                        <div className="flex flex-col">
                            <span className="text-sm font-medium text-white">{user.name}</span>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs font-mono text-accent bg-accent/10 px-1.5 py-0.5 rounded flex items-center gap-1">
                                    <Key className="w-3 h-3" /> {user.accessKey}
                                </span>
                                <button onClick={() => copyToClipboard(user.accessKey)} className="text-gray-500 hover:text-white" title="Copiar clave">
                                    {copiedKey === user.accessKey ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                                </button>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <button 
                                onClick={() => handleEditClick(user)}
                                className="p-2 text-gray-500 hover:text-white hover:bg-white/10 rounded transition"
                                title="Editar clave/nombre"
                            >
                                <Pencil className="w-4 h-4" />
                            </button>
                            <button 
                                onClick={() => onRemoveUser(user.name)}
                                className="p-2 text-gray-500 hover:text-rose-400 hover:bg-rose-900/20 rounded transition"
                                title="Revocar acceso"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};