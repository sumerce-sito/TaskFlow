/**
 * TECHNICAL SPECIFICATION & SCHEMA
 * --------------------------------
 * 
 * DATABASE SCHEMA (Conceptual PostgreSQL):
 * 
 * Table: users
 * - id: uuid (PK)
 * - email: varchar (unique)
 * - full_name: varchar
 * - avatar_url: varchar
 * 
 * Table: boards
 * - id: uuid (PK)
 * - title: varchar
 * - background_id: varchar
 * - created_at: timestamp
 * - event_target_date: timestamp
 * 
 * Table: lists
 * - id: uuid (PK)
 * - board_id: uuid (FK -> boards.id)
 * - title: varchar
 * - position: integer
 * 
 * Table: cards
 * - id: uuid (PK)
 * - list_id: uuid (FK -> lists.id)
 * - title: varchar
 * - description: text
 * - position: integer
 * - due_date: timestamp
 * - labels: jsonbArray (e.g. [{color, text}])
 * 
 * Table: card_members
 * - card_id: uuid (FK)
 * - user_id: uuid (FK)
 * 
 * API ENDPOINTS (RESTful):
 * 
 * GET  /api/v1/boards/:id          -> Get full board data (lists & cards)
 * POST /api/v1/boards/:id/lists    -> Create new list
 * PUT  /api/v1/lists/:id/reorder   -> Move list (updates position)
 * POST /api/v1/lists/:id/cards     -> Create card
 * PUT  /api/v1/cards/:id/move      -> Move card (updates list_id & position)
 * PUT  /api/v1/cards/:id           -> Update details (desc, dates, etc)
 * 
 * WEBSOCKET EVENTS:
 * - CARD_MOVED: { cardId, sourceListId, targetListId, newIndex }
 * - LIST_CREATED: { list }
 * - CARD_UPDATED: { card }
 */

export type Id = string;

export interface User {
  id: Id;
  name: string;
  avatar: string;
  initials: string;
}

export interface Label {
  id: Id;
  color: string;
  text: string;
}

export interface Comment {
  id: Id;
  userId: Id;
  text: string;
  createdAt: string;
}

export interface ChecklistItem {
  id: Id;
  text: string;
  isChecked: boolean;
}

export interface Attachment {
  id: Id;
  name: string;
  type: string; // MIME type (e.g., 'application/pdf', 'image/png')
  url: string; // Base64 string for this demo
  size: number;
  uploadedAt: string;
}

export interface Task {
  id: Id;
  columnId: Id;
  title: string;
  description?: string;
  members: User[];
  labels: Label[];
  dueDate?: string;
  comments: Comment[];
  checklist: ChecklistItem[];
  attachments: Attachment[];
  coverImage?: string;
}

export interface Column {
  id: Id;
  title: string;
  taskIds: Id[]; // Optimization: Store order of tasks
}

export interface BoardData {
  columns: { [key: string]: Column };
  tasks: { [key: string]: Task };
  columnOrder: Id[]; // Order of columns
  eventTargetDate?: string; // ISO String for the countdown timer
  users: User[]; // Dynamic list of users in the board
  labels: Label[]; // Dynamic list of labels
}

// Drag and Drop Types
export interface DragItem {
  id: Id;
  type: 'COLUMN' | 'TASK';
}