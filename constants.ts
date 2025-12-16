import { BoardData, User, Task } from './types';

// Avatars removed, using initials/icons
export const USERS: User[] = [
  { id: 'u1', name: 'Alex Rivera', avatar: '', initials: 'AR' },
  { id: 'u2', name: 'Sarah Chen', avatar: '', initials: 'SC' },
  { id: 'u3', name: 'Mike Johnson', avatar: '', initials: 'MJ' },
];

export const LABELS = [
  { id: 'l1', color: 'bg-indigo-600', text: 'Backend' },
  { id: 'l2', color: 'bg-cyan-600', text: 'Frontend' },
  { id: 'l3', color: 'bg-rose-600', text: 'Error' },
  { id: 'l4', color: 'bg-purple-600', text: 'Pitch' },
];

// Set default target to 48 hours from now
const defaultTargetDate = new Date();
defaultTargetDate.setHours(defaultTargetDate.getHours() + 48);

export const INITIAL_DATA: BoardData = {
  eventTargetDate: defaultTargetDate.toISOString(),
  users: USERS, // Initialize with default users
  labels: LABELS, // Initialize with default labels
  tasks: {
    'task-1': {
      id: 'task-1',
      columnId: 'col-1',
      title: 'Definir características MVP',
      description: 'Listar las características principales para la entrega del hackathon.',
      members: [USERS[0], USERS[1]],
      labels: [LABELS[3]],
      dueDate: '2023-11-15T10:00:00Z',
      comments: [],
      attachments: [],
      checklist: [
        { id: 'cl-1', text: 'Auth de Usuarios', isChecked: true },
        { id: 'cl-2', text: 'Esquema de Base de Datos', isChecked: true },
        { id: 'cl-3', text: 'Endpoints de API', isChecked: false },
      ],
      // Cover images removed
    },
    'task-2': {
      id: 'task-2',
      columnId: 'col-1',
      title: 'Configurar Repo y Despliegue',
      members: [USERS[2]],
      labels: [LABELS[0]],
      comments: [
        { id: 'c1', userId: 'u1', text: 'Usemos Vercel para el frontend.', createdAt: '2023-11-01' }
      ],
      checklist: [],
      attachments: [],
    },
    'task-3': {
      id: 'task-3',
      columnId: 'col-2',
      title: 'Implementar Modo Oscuro',
      members: [USERS[0]],
      labels: [LABELS[1]],
      description: 'Asegurar que la interfaz coincida con el tema neón de No Country Tech.',
      comments: [],
      checklist: [],
      attachments: [],
    },
    'task-4': {
      id: 'task-4',
      columnId: 'col-2',
      title: 'Corregir error CORS en API',
      members: [],
      labels: [LABELS[2], LABELS[0]],
      comments: [],
      checklist: [],
      attachments: [],
    },
    'task-5': {
      id: 'task-5',
      columnId: 'col-3',
      title: 'Grabar Video Demo',
      members: [USERS[1], USERS[2]],
      labels: [LABELS[3]],
      dueDate: '2023-11-20T14:00:00Z',
      comments: [],
      checklist: [
        { id: 'cl-4', text: 'Escribir Guión', isChecked: false },
        { id: 'cl-5', text: 'Grabar Pantalla', isChecked: false },
      ],
      attachments: [],
    }
  },
  columns: {
    'col-1': {
      id: 'col-1',
      title: 'Ideas',
      taskIds: ['task-1', 'task-2']
    },
    'col-2': {
      id: 'col-2',
      title: 'En Progreso',
      taskIds: ['task-3', 'task-4']
    },
    'col-3': {
      id: 'col-3',
      title: 'Pruebas',
      taskIds: ['task-5']
    },
    'col-4': {
      id: 'col-4',
      title: 'Completado',
      taskIds: []
    }
  },
  columnOrder: ['col-1', 'col-2', 'col-3', 'col-4']
};