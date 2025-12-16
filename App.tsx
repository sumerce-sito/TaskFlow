import React, { useState, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates, SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import confetti from 'canvas-confetti';
import { INITIAL_DATA, USERS, LABELS } from './constants';
import { Task, Column, BoardData, User, Label } from './types';
import { SortableColumn } from './components/SortableColumn';
import { SortableTask } from './components/SortableTask';
import { CardModal } from './components/CardModal';
import { CountdownTimer } from './components/CountdownTimer';
import { SettingsModal } from './components/SettingsModal';
import { LoginScreen } from './components/LoginScreen';
import { AdminPanel } from './components/AdminPanel';
import { Search, Bell, Settings, Plus, Terminal, X, ChevronDown, Layout, Check, Layers, LogOut, Briefcase, Shield } from 'lucide-react';
import { createPortal } from 'react-dom';

// Simple interface for the board registry
interface BoardInfo {
    id: string;
    title: string;
    createdAt: number;
}

// Auth Types
interface AuthStore {
    admin: { name: string; key: string } | null;
    users: { name: string; accessKey: string }[];
}

function App() {
  // --- STATE INITIALIZATION ---
  
  // 1. Auth & User State
  const [currentUser, setCurrentUser] = useState<(User & { isAdmin?: boolean }) | null>(() => {
      const savedUser = localStorage.getItem('taskflow-current-user');
      return savedUser ? JSON.parse(savedUser) : null;
  });

  const [authStore, setAuthStore] = useState<AuthStore>(() => {
      const savedAuth = localStorage.getItem('taskflow-auth-store');
      return savedAuth ? JSON.parse(savedAuth) : { admin: null, users: [] };
  });

  const [loginError, setLoginError] = useState<string | undefined>(undefined);

  // 2. Board Registry & Active Board State
  const [boards, setBoards] = useState<BoardInfo[]>(() => {
      const savedRegistry = localStorage.getItem('taskflow-boards-registry');
      if (savedRegistry) {
          return JSON.parse(savedRegistry);
      }
      return [{ id: 'default', title: 'Tablero Principal', createdAt: Date.now() }];
  });

  const [activeBoardId, setActiveBoardId] = useState<string>(() => {
      return localStorage.getItem('taskflow-active-board-id') || 'default';
  });

  // 3. Current Board Data State
  const [data, setData] = useState<BoardData>(() => {
    const currentId = localStorage.getItem('taskflow-active-board-id') || 'default';
    const storageKey = `taskflow-board-${currentId}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.users) parsed.users = USERS;
        if (!parsed.labels) parsed.labels = LABELS;
        return parsed;
    }
    // New/Default Board
    if (currentId === 'default') {
         // Check migration
         const oldSaved = localStorage.getItem('taskflow-board-v1') || localStorage.getItem('hackaton-one-board');
         if (oldSaved) {
             const parsed = JSON.parse(oldSaved);
             if (!parsed.users) parsed.users = USERS;
             if (!parsed.labels) parsed.labels = LABELS;
             return parsed;
         }
         return INITIAL_DATA;
    }
    return {
        ...INITIAL_DATA,
        tasks: {},
        columns: {
            'col-1': { id: 'col-1', title: 'Por hacer', taskIds: [] },
            'col-2': { id: 'col-2', title: 'En proceso', taskIds: [] },
            'col-3': { id: 'col-3', title: 'Listo', taskIds: [] }
        },
        columnOrder: ['col-1', 'col-2', 'col-3'],
        eventTargetDate: new Date(Date.now() + 86400000 * 7).toISOString(),
        users: USERS
    };
  });

  const [activeColumn, setActiveColumn] = useState<Column | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false); // Admin Panel Modal (Kept for shortcut)
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isAddingList, setIsAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [isCreatingBoard, setIsCreatingBoard] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [navDropdown, setNavDropdown] = useState<'spaces' | 'recent' | null>(null);

  // --- EFFECTS ---

  useEffect(() => {
    localStorage.setItem(`taskflow-board-${activeBoardId}`, JSON.stringify(data));
  }, [data, activeBoardId]);

  useEffect(() => {
    localStorage.setItem('taskflow-boards-registry', JSON.stringify(boards));
  }, [boards]);

  useEffect(() => {
    localStorage.setItem('taskflow-active-board-id', activeBoardId);
  }, [activeBoardId]);

  useEffect(() => {
      if (currentUser) {
          localStorage.setItem('taskflow-current-user', JSON.stringify(currentUser));
      } else {
          localStorage.removeItem('taskflow-current-user');
      }
  }, [currentUser]);

  useEffect(() => {
      localStorage.setItem('taskflow-auth-store', JSON.stringify(authStore));
  }, [authStore]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 3 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // --- SECURE AUTH HANDLERS ---

  const handleSecureLogin = (name: string, key: string, isSetup: boolean) => {
      setLoginError(undefined);

      // CASE 1: First Run / Admin Setup
      if (isSetup) {
          const newAuthStore = {
              admin: { name, key },
              users: []
          };
          setAuthStore(newAuthStore);
          
          const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
          const adminUser = { id: 'admin', name, initials, avatar: '', isAdmin: true };
          
          // Ensure admin is in board users
          const exists = data.users.find(u => u.id === 'admin');
          if (!exists) {
            setData(prev => ({...prev, users: [...prev.users, adminUser]}));
          }
          
          setCurrentUser(adminUser);
          return;
      }

      // CASE 2: Login Attempt
      if (authStore.admin && authStore.admin.name === name && authStore.admin.key === key) {
           const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
           const adminUser = { id: 'admin', name, initials, avatar: '', isAdmin: true };
           if (!data.users.find(u => u.id === 'admin')) {
                setData(prev => ({...prev, users: [...prev.users, adminUser]}));
           }
           setCurrentUser(adminUser);
           return;
      }

      // Check Regular Users
      const validUser = authStore.users.find(u => u.name.toLowerCase() === name.toLowerCase() && u.accessKey === key);
      if (validUser) {
           const initials = validUser.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
           const userId = `u-${validUser.name.replace(/\s+/g, '-').toLowerCase()}`;
           
           let userObj = data.users.find(u => u.id === userId);
           if (!userObj) {
               userObj = { id: userId, name: validUser.name, initials, avatar: '' };
               setData(prev => ({...prev, users: [...prev.users, userObj!]}));
           }
           setCurrentUser(userObj);
      } else {
          setLoginError("Credenciales inválidas. Verifica tu nombre y clave.");
      }
  };

  const handleLogout = () => {
      if(confirm("¿Cerrar sesión?")) {
          setCurrentUser(null);
          setNavDropdown(null);
      }
  };

  // --- MEMBER MANAGEMENT (Bridge between Board & Auth) ---

  const handleSettingsAddMember = (name: string, key?: string) => {
      // 1. Add to Board Data (Visual)
      const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
      const newId = `u-${name.replace(/\s+/g, '-').toLowerCase()}`;
      
      // Check if already exists in board
      if (!data.users.find(u => u.id === newId)) {
          const newUser: User = { id: newId, name, initials, avatar: '' };
          setData(prev => ({ ...prev, users: [...prev.users, newUser] }));
      }

      // 2. Add to Auth Store (Security)
      if (key) {
           // Check if already in auth
           if (!authStore.users.find(u => u.name === name)) {
               setAuthStore(prev => ({
                   ...prev,
                   users: [...prev.users, { name, accessKey: key }]
               }));
           }
      }
  };

  const handleSettingsRemoveMember = (userId: string) => {
      const user = data.users.find(u => u.id === userId);
      if (!user) return;

      // 1. Remove from Board
      setData(prev => ({
          ...prev,
          users: prev.users.filter(u => u.id !== userId)
      }));

      // 2. Remove from Auth
      setAuthStore(prev => ({
          ...prev,
          users: prev.users.filter(u => u.name !== user.name)
      }));
  };

  const handleSettingsUpdateMember = (userId: string, newName: string, newKey?: string) => {
      const user = data.users.find(u => u.id === userId);
      const originalName = user?.name;
      const newId = `u-${newName.replace(/\s+/g, '-').toLowerCase()}`;

      // 1. Update Board Data
      setData(prev => ({
          ...prev,
          users: prev.users.map(u => 
            u.id === userId 
                ? { ...u, id: newId, name: newName, initials: newName.substring(0,2).toUpperCase() } 
                : u
          )
      }));

      // 2. Update Auth Store
      if (originalName) {
          setAuthStore(prev => {
              const existingAuth = prev.users.find(u => u.name === originalName);
              if (existingAuth) {
                   // Update existing auth
                   return {
                      ...prev,
                      users: prev.users.map(u => u.name === originalName ? { name: newName, accessKey: newKey || u.accessKey } : u)
                  };
              } else if (newKey) {
                  // Create new auth if key provided
                   return {
                      ...prev,
                      users: [...prev.users, { name: newName, accessKey: newKey }]
                  };
              }
              return prev;
          });
      }
  };

  // --- ADMIN PANEL COMPATIBILITY WRAPPERS ---
  const handleAdminAddUser = (name: string, key: string) => handleSettingsAddMember(name, key);
  const handleAdminRemoveUser = (name: string) => {
       const userId = `u-${name.replace(/\s+/g, '-').toLowerCase()}`;
       handleSettingsRemoveMember(userId);
  };
  const handleAdminUpdateUser = (origName: string, newName: string, newKey: string) => {
       const userId = `u-${origName.replace(/\s+/g, '-').toLowerCase()}`;
       handleSettingsUpdateMember(userId, newName, newKey);
  };

  // --- BOARD ACTIONS ---
  // ... (Board logic identical to previous, abbreviated for clarity) ...
  const handleCreateBoard = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newBoardTitle.trim()) return;
      const newId = `board-${Date.now()}`;
      const newBoardInfo: BoardInfo = { id: newId, title: newBoardTitle, createdAt: Date.now() };
      setBoards(prev => [...prev, newBoardInfo]);
      const freshBoardData: BoardData = {
        ...INITIAL_DATA,
        tasks: {},
        columns: {
            'col-1': { id: 'col-1', title: 'Por hacer', taskIds: [] },
            'col-2': { id: 'col-2', title: 'En proceso', taskIds: [] },
            'col-3': { id: 'col-3', title: 'Listo', taskIds: [] }
        },
        columnOrder: ['col-1', 'col-2', 'col-3'],
        eventTargetDate: new Date(Date.now() + 86400000 * 7).toISOString(),
        users: [...USERS, currentUser!] 
      };
      localStorage.setItem(`taskflow-board-${activeBoardId}`, JSON.stringify(data));
      setActiveBoardId(newId);
      setData(freshBoardData);
      setNewBoardTitle('');
      setIsCreatingBoard(false);
      setNavDropdown(null);
  };
  const handleSwitchBoard = (boardId: string) => {
      if (boardId === activeBoardId) return;
      localStorage.setItem(`taskflow-board-${activeBoardId}`, JSON.stringify(data));
      const nextKey = `taskflow-board-${boardId}`;
      const saved = localStorage.getItem(nextKey);
      let nextData: BoardData = saved ? JSON.parse(saved) : INITIAL_DATA;
      if (!nextData.users.find(u => u.id === currentUser?.id)) nextData.users.push(currentUser!);
      setActiveBoardId(boardId);
      setData(nextData);
      setNavDropdown(null);
  };
  const deleteBoard = (e: React.MouseEvent, boardId: string) => {
      e.stopPropagation();
      if (boards.length === 1) { alert("No puedes eliminar el último tablero."); return; }
      if (confirm("¿Estás seguro de eliminar este tablero permanentemente?")) {
          const newBoards = boards.filter(b => b.id !== boardId);
          setBoards(newBoards);
          localStorage.removeItem(`taskflow-board-${boardId}`);
          if (activeBoardId === boardId) handleSwitchBoard(newBoards[0].id);
      }
  }

  // --- STANDARD ACTIONS ---
  const createNewColumn = (e: React.FormEvent) => {
      e.preventDefault();
      if(!newListTitle.trim()) return;
      const newColumnId = `col-${Date.now()}`;
      const newColumn: Column = { id: newColumnId, title: newListTitle, taskIds: [] };
      setData(prev => ({ ...prev, columns: { ...prev.columns, [newColumnId]: newColumn }, columnOrder: [...prev.columnOrder, newColumnId] }));
      setNewListTitle('');
      setIsAddingList(false);
  };
  const deleteColumn = (columnId: string) => {
      if (confirm('¿Eliminar lista?')) setData(prev => {
              const newColumns = { ...prev.columns }; delete newColumns[columnId];
              return { ...prev, columnOrder: prev.columnOrder.filter(id => id !== columnId), columns: newColumns };
      });
  };
  const updateColumnTitle = (columnId: string, newTitle: string) => setData(prev => ({ ...prev, columns: { ...prev.columns, [columnId]: { ...prev.columns[columnId], title: newTitle } } }));
  const createNewTask = (columnId: string, title: string) => {
      const newTaskId = `task-${Date.now()}`;
      const newTask: Task = { id: newTaskId, columnId, title, description: '', members: [currentUser!], labels: [], comments: [], checklist: [], attachments: [] };
      setData(prev => ({ ...prev, tasks: { ...prev.tasks, [newTaskId]: newTask }, columns: { ...prev.columns, [columnId]: { ...prev.columns[columnId], taskIds: [...prev.columns[columnId].taskIds, newTaskId] } } }));
  };
  const deleteTask = (taskId: string) => {
      setData(prev => {
          const task = prev.tasks[taskId]; if (!task) return prev;
          const col = prev.columns[task.columnId]; const newTasks = { ...prev.tasks }; delete newTasks[taskId];
          return { ...prev, tasks: newTasks, columns: { ...prev.columns, [col.id]: { ...col, taskIds: col.taskIds.filter(id => id !== taskId) } } };
      });
      if (selectedTask?.id === taskId) setSelectedTask(null);
  };
  const updateTargetDate = (d: string) => setData(prev => ({ ...prev, eventTargetDate: d }));
  const handleAddLabel = (l: Label) => setData(prev => ({ ...prev, labels: [...prev.labels, l] }));
  const updateTask = (t: Task) => { setData(prev => ({ ...prev, tasks: { ...prev.tasks, [t.id]: t } })); setSelectedTask(t); };
  
  // DnD
  const handleDragStart = (e: DragStartEvent) => {
    if (e.active.data.current?.type === 'COLUMN') setActiveColumn(e.active.data.current.column);
    if (e.active.data.current?.type === 'TASK') setActiveTask(e.active.data.current.task);
  };
  const handleDragOver = (e: DragOverEvent) => {
    const { active, over } = e; if (!over) return;
    const activeId = active.id; const overId = over.id; if (activeId === overId) return;
    if (active.data.current?.type !== 'TASK') return;
    if (active.data.current?.type === 'TASK' && over.data.current?.type === 'TASK') {
        setData(prev => {
            const aTask = prev.tasks[activeId]; const oTask = prev.tasks[overId];
            if(aTask.columnId === oTask.columnId) return prev;
            const aCol = prev.columns[aTask.columnId]; const oCol = prev.columns[oTask.columnId];
            return {
                ...prev, tasks: { ...prev.tasks, [activeId]: { ...aTask, columnId: oTask.columnId } },
                columns: { ...prev.columns, [aCol.id]: { ...aCol, taskIds: aCol.taskIds.filter(id => id !== activeId) }, [oCol.id]: { ...oCol, taskIds: (() => { const ids = [...oCol.taskIds]; const idx = ids.indexOf(overId.toString()); if(!ids.includes(activeId.toString())) ids.splice(idx, 0, activeId.toString()); return ids; })() } }
            };
        });
    } else if (active.data.current?.type === 'TASK' && over.data.current?.type === 'COLUMN') {
        setData(prev => {
             const aTask = prev.tasks[activeId]; const oCol = prev.columns[overId];
             if(aTask.columnId === oCol.id) return prev;
             const aCol = prev.columns[aTask.columnId];
             return {
                 ...prev, tasks: { ...prev.tasks, [activeId]: { ...aTask, columnId: oCol.id } },
                 columns: { ...prev.columns, [aCol.id]: { ...aCol, taskIds: aCol.taskIds.filter(id => id !== activeId) }, [oCol.id]: { ...oCol, taskIds: [...oCol.taskIds, activeId.toString()] } }
             };
        });
    }
  };
  const handleDragEnd = (e: DragEndEvent) => {
    setActiveColumn(null); setActiveTask(null);
    const { active, over } = e; if (!over) return;
    const activeId = active.id; const overId = over.id;
    if (active.data.current?.type === 'TASK') {
         const lastCol = data.columnOrder[data.columnOrder.length - 1];
         let targetId = over.data.current?.type === 'COLUMN' ? overId.toString() : data.tasks[overId].columnId;
         if (targetId === lastCol) confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, colors: ['#6D28D9', '#06B6D4'] });
    }
    if (activeId === overId) return;
    if (active.data.current?.type === 'COLUMN') {
        setData(prev => ({ ...prev, columnOrder: arrayMove(prev.columnOrder, prev.columnOrder.indexOf(activeId.toString()), prev.columnOrder.indexOf(overId.toString())) }));
    } else {
        const t = data.tasks[activeId]; const col = data.columns[t.columnId];
        const oldIdx = col.taskIds.indexOf(activeId.toString()); const newIdx = col.taskIds.indexOf(overId.toString());
        if(oldIdx !== newIdx && newIdx !== -1) setData(prev => ({ ...prev, columns: { ...prev.columns, [col.id]: { ...col, taskIds: arrayMove(col.taskIds, oldIdx, newIdx) } } }));
    }
  };

  // --- RENDER ---

  if (!currentUser) {
      return (
        <LoginScreen 
            onLogin={handleSecureLogin} 
            isFirstRun={authStore.admin === null} 
            error={loginError}
        />
      );
  }

  const activeBoardTitle = boards.find(b => b.id === activeBoardId)?.title || 'Tablero';

  return (
    <div className="flex flex-col h-screen w-screen bg-background overflow-hidden text-gray-100 font-sans">
      
      {/* Invisible Backdrop for dropdowns */}
      {navDropdown && <div className="fixed inset-0 z-40 bg-transparent" onClick={() => { setNavDropdown(null); setIsCreatingBoard(false); }} />}

      {/* Navbar */}
      <nav className="h-16 bg-[#0B0B0E] flex items-center justify-between px-6 shrink-0 border-b border-border z-50 relative">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-white cursor-pointer" title="TaskFlow Home">
            <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-hover rounded-lg flex items-center justify-center text-white shadow-lg shadow-primary/20">
               <Layers className="w-5 h-5" />
            </div>
            TaskFlow
          </div>
          
          <div className="hidden md:flex gap-2">
            {/* Spaces Dropdown */}
            <div className="relative">
                <button 
                    onClick={() => setNavDropdown(navDropdown === 'spaces' ? null : 'spaces')}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium transition ${navDropdown === 'spaces' ? 'bg-surface text-accent' : 'text-gray-400 hover:text-white hover:bg-surface'}`}
                >
                    Espacios <ChevronDown className="w-4 h-4" />
                </button>
                {navDropdown === 'spaces' && (
                    <div className="absolute top-full left-0 mt-2 w-72 bg-[#0D0D12] border border-border rounded-xl shadow-2xl p-2 animate-in fade-in zoom-in duration-200">
                        <div className="px-3 py-2 text-xs font-bold text-gray-500 uppercase flex justify-between"><span>Mis Tableros</span><span>{boards.length}</span></div>
                        <div className="max-h-[300px] overflow-y-auto custom-scrollbar my-2 space-y-1">
                            {boards.map(board => (
                                <div key={board.id} onClick={() => handleSwitchBoard(board.id)} className={`w-full flex justify-between px-3 py-2 rounded text-sm cursor-pointer group ${board.id === activeBoardId ? 'bg-primary/20 border border-primary/30' : 'hover:bg-white/5 border border-transparent'}`}>
                                    <span className={board.id === activeBoardId ? 'text-white' : 'text-gray-400'}>{board.title}</span>
                                    {board.id === activeBoardId ? <Check className="w-4 h-4 text-accent" /> : <button onClick={(e) => deleteBoard(e, board.id)} className="opacity-0 group-hover:opacity-100 hover:text-rose-400"><X className="w-3 h-3" /></button>}
                                </div>
                            ))}
                        </div>
                        <div className="h-px bg-border my-2"></div>
                        {isCreatingBoard ? (
                            <form onSubmit={handleCreateBoard} className="px-2 pb-1">
                                <input autoFocus type="text" placeholder="Nombre..." value={newBoardTitle} onChange={(e) => setNewBoardTitle(e.target.value)} className="w-full bg-surface border border-primary/50 rounded px-2 py-1.5 text-sm text-white mb-2 focus:outline-none" />
                                <div className="flex gap-2"><button type="submit" className="flex-1 bg-primary text-white text-xs font-bold py-1.5 rounded">Crear</button><button type="button" onClick={() => setIsCreatingBoard(false)} className="px-2 py-1.5 hover:bg-surface rounded text-gray-400"><X className="w-4 h-4" /></button></div>
                            </form>
                        ) : (
                            <button onClick={() => setIsCreatingBoard(true)} className="w-full text-left px-3 py-2 rounded text-sm text-primary hover:bg-primary/10 flex items-center gap-2"><Plus className="w-4 h-4" /> Crear Espacio...</button>
                        )}
                    </div>
                )}
            </div>
            
            <button onClick={() => { setIsAddingList(true); setTimeout(() => document.getElementById('new-list-input')?.focus(), 100)}} className="bg-primary hover:bg-primary-hover px-4 py-1.5 rounded-md text-sm font-semibold transition ml-2 shadow-lg shadow-primary/20">Crear Lista</button>
          </div>
        </div>

        <div className="flex items-center gap-4">
            <div className="relative hidden sm:block group">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-500 group-focus-within:text-accent transition-colors" />
                <input type="text" placeholder="Buscar..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="bg-surface pl-9 pr-3 py-2 rounded-md text-sm text-white border border-border focus:border-accent focus:outline-none w-64 transition-all" />
            </div>
            
             <div className="flex items-center gap-3 pl-3 border-l border-border">
                <button title={`Conectado como ${currentUser.name}`} className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-lg border border-transparent hover:border-white transition ${currentUser.isAdmin ? 'bg-gradient-to-tr from-yellow-600 to-orange-500' : 'bg-gradient-to-tr from-accent to-blue-500'}`}>
                    {currentUser.initials}
                </button>
                <button onClick={handleLogout} className="text-gray-400 hover:text-white transition" title="Cerrar Sesión">
                    <LogOut className="w-5 h-5" />
                </button>
             </div>
        </div>
      </nav>

      {/* Sub-Header */}
      <div className="h-16 bg-surface/30 backdrop-blur-md flex items-center justify-between px-6 shrink-0 border-b border-border">
         <div className="flex items-center gap-5">
            <div className="flex items-center gap-3">
                <div className="bg-surface p-1.5 rounded text-gray-400"><Briefcase className="w-4 h-4" /></div>
                <h1 className="text-xl font-bold text-white hidden md:block truncate max-w-[200px]" title={activeBoardTitle}>{activeBoardTitle}</h1>
            </div>
            <div className="h-6 w-px bg-border hidden md:block"></div>
            <CountdownTimer targetDateStr={data.eventTargetDate} />
            <div className="flex -space-x-3 pl-2">
                {data.users.slice(0, 5).map(user => (
                    <div key={user.id} className="w-8 h-8 bg-surface rounded-full border border-border flex items-center justify-center text-xs text-gray-300 font-bold hover:-translate-y-1 transition shadow-sm z-10" title={user.name}>
                        {user.avatar ? <img src={user.avatar} className="w-full h-full rounded-full" /> : user.initials}
                    </div>
                ))}
                {data.users.length > 5 && <div className="w-8 h-8 bg-surface rounded-full border border-border flex items-center justify-center text-xs text-gray-300 font-bold">+{data.users.length - 5}</div>}
            </div>
         </div>
         {currentUser.isAdmin && (
            <button onClick={() => setIsSettingsOpen(true)} className="flex items-center gap-2 text-sm bg-surface hover:bg-surface/80 text-gray-300 hover:text-white px-4 py-2 rounded-md transition border border-border"><Settings className="w-4 h-4" /><span className="hidden sm:inline">Ajustes</span></button>
         )}
      </div>

      {/* Main Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-6 custom-scrollbar bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed">
        <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
          <div className="flex h-full gap-6 w-fit">
            <SortableContext items={data.columnOrder} strategy={horizontalListSortingStrategy}>
              {data.columnOrder.map(columnId => {
                const column = data.columns[columnId];
                if (!column) return null;
                const tasks = column.taskIds.map(id => data.tasks[id]).filter(t => t && (!searchQuery || t.title.toLowerCase().includes(searchQuery.toLowerCase())));
                return <SortableColumn key={column.id} column={column} tasks={tasks} onTaskClick={setSelectedTask} onAddTask={createNewTask} onDeleteTask={deleteTask} onDeleteList={() => deleteColumn(column.id)} onUpdateTitle={(t) => updateColumnTitle(column.id, t)} />;
              })}
            </SortableContext>
            <div className="w-[280px] shrink-0">
                {isAddingList ? (
                    <div className="bg-surface p-3 rounded-xl border border-border shadow-lg animate-in fade-in zoom-in duration-200">
                        <form onSubmit={createNewColumn}>
                            <input id="new-list-input" type="text" placeholder="Título..." className="w-full bg-background border border-primary p-2 rounded text-sm text-white mb-2 focus:outline-none" value={newListTitle} onChange={e => setNewListTitle(e.target.value)} />
                            <div className="flex gap-2"><button type="submit" className="bg-primary text-white px-3 py-1.5 rounded text-sm font-medium flex-1">Añadir</button><button type="button" onClick={() => setIsAddingList(false)} className="hover:bg-white/10 p-1.5 rounded text-gray-400"><X className="w-5 h-5" /></button></div>
                        </form>
                    </div>
                ) : (
                    <button onClick={() => setIsAddingList(true)} className="w-full bg-surface/50 hover:bg-surface text-gray-400 hover:text-white p-4 rounded-xl flex items-center gap-3 transition backdrop-blur-sm border border-dashed border-border hover:border-accent group"><Plus className="w-5 h-5 group-hover:text-accent" /><span className="font-medium">Añadir lista</span></button>
                )}
            </div>
          </div>
          {createPortal( <DragOverlay>{activeColumn && <SortableColumn column={activeColumn} tasks={activeColumn.taskIds.map(id => data.tasks[id]).filter(Boolean)} onTaskClick={()=>{}} onAddTask={()=>{}} onDeleteTask={()=>{}} onDeleteList={()=>{}} onUpdateTitle={()=>{}} />}{activeTask && <SortableTask task={activeTask} onClick={()=>{}} onDelete={()=>{}} />}</DragOverlay>, document.body )}
        </DndContext>
      </div>

      {/* Modals */}
      {selectedTask && data.columns[selectedTask.columnId] && <CardModal task={selectedTask} listName={data.columns[selectedTask.columnId].title} availableUsers={data.users} availableLabels={data.labels} onAddLabel={handleAddLabel} onClose={() => setSelectedTask(null)} onUpdate={updateTask} />}
      
      {isSettingsOpen && (
        <SettingsModal 
            onClose={() => setIsSettingsOpen(false)} 
            currentDate={data.eventTargetDate} 
            onUpdateDate={updateTargetDate} 
            members={data.users}
            currentUser={currentUser}
            authUsers={authStore.users}
            onAddMember={handleSettingsAddMember}
            onRemoveMember={handleSettingsRemoveMember}
            onUpdateMember={handleSettingsUpdateMember}
        />
      )}
      
      {isAdminPanelOpen && (
        <AdminPanel 
            onClose={() => setIsAdminPanelOpen(false)} 
            authorizedUsers={authStore.users} 
            onAddUser={handleAdminAddUser} 
            onRemoveUser={handleAdminRemoveUser} 
            onUpdateUser={handleAdminUpdateUser}
        />
      )}
    </div>
  );
}

export default App;