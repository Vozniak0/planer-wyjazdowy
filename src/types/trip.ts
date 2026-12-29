export type CurrencyCode = "PLN" | "EUR" | "USD" | "GBP" | "CZK";

export interface Trip {
  id: string;
  title: string;
  description: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  currency: CurrencyCode;
  invite_code: string;
  owner_id: string | null;
  created_at: string;
}

export interface Participant {
  id: string;
  trip_id: string;
  user_id: string | null;
  display_name: string;
  guest_token: string | null;
  role: "owner" | "member";
  created_at: string;
}

export interface ScheduleItem {
  id: string;
  trip_id: string;
  day_date: string; // YYYY-MM-DD
  time_slot: string; // HH:MM
  title: string;
  location: string;
  notes: string;
  sort_order: number;
  created_by: string | null;
  created_at: string;
}

export type SplitType = "equal" | "custom";

export interface ExpenseSplit {
  id: string;
  expense_id: string;
  participant_id: string;
  amount_cents: number;
}

export interface Expense {
  id: string;
  trip_id: string;
  title: string;
  amount_cents: number;
  paid_by: string; // participant_id
  split_type: SplitType;
  expense_date: string; // YYYY-MM-DD
  created_at: string;
  splits: ExpenseSplit[];
}

export interface Settlement {
  id: string;
  trip_id: string;
  from_participant_id: string;
  to_participant_id: string;
  amount_cents: number;
  settled_at: string;
}

export interface PollOption {
  id: string;
  poll_id: string;
  label: string;
  sort_order: number;
}

export interface PollVote {
  id: string;
  poll_id: string;
  option_id: string;
  participant_id: string;
  created_at: string;
}

export interface Poll {
  id: string;
  trip_id: string;
  question: string;
  allow_multiple: boolean;
  is_closed: boolean;
  created_by: string | null;
  created_at: string;
  options: PollOption[];
  votes: PollVote[];
}

export interface ChecklistList {
  id: string;
  trip_id: string;
  title: string;
  sort_order: number;
  created_at: string;
}

export interface ChecklistItem {
  id: string;
  list_id: string;
  trip_id: string;
  label: string;
  is_done: boolean;
  assignee_id: string | null;
  sort_order: number;
  created_at: string;
}

export type CustomColumnType = "text" | "checkbox" | "person";

export interface CustomTableColumn {
  id: string;
  table_id: string;
  title: string;
  col_type: CustomColumnType;
  sort_order: number;
}

export interface CustomTableRow {
  id: string;
  table_id: string;
  cells: Record<string, string | boolean | null>;
  sort_order: number;
}

export interface CustomTable {
  id: string;
  trip_id: string;
  title: string;
  created_at: string;
  columns: CustomTableColumn[];
  rows: CustomTableRow[];
}

export interface Note {
  id: string;
  trip_id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  author_id: string | null;
  updated_at: string;
  created_at: string;
}

export interface TripBundle {
  trip: Trip;
  participants: Participant[];
  schedule: ScheduleItem[];
  expenses: Expense[];
  settlements: Settlement[];
  polls: Poll[];
  checklistLists: ChecklistList[];
  checklistItems: ChecklistItem[];
  tables: CustomTable[];
  notes: Note[];
}
