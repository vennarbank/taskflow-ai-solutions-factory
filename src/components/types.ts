export type Priority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: Priority;
  isCompleted: boolean;
  completedAt: string | null;
  version: number;
  createdAt?: string;
}

export type FilterType = "today" | "upcoming" | "completed";
