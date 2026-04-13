
export type TransactionType = 'income' | 'expense' | 'projected_income';

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  description: string;
  type: TransactionType;
  category: string;
  payee?: string;
  isProjected: boolean;
  source: 'manual' | 'bank' | 'variable_sheet' | 'projection';
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  postDate: string;
  expirationDate?: string;
  urgent: boolean;
  category: 'General' | 'Security' | 'Event' | 'Infrastructure';
  authorId: string;
  status: string;
  isPinned: boolean;
}

export interface Inquiry {
  id: string;
  residentName: string;
  email: string;
  subject: string;
  message: string;
  status: 'pending' | 'in-progress' | 'resolved';
  date: string;
}

export interface CommitteeTask {
  id: string;
  title: string;
  description?: string;
  status: 'Open' | 'InProgress' | 'Completed';
  priority: 'Low' | 'Medium' | 'High';
  completionNote?: string;
  createdAt: string;
}

export interface CommunityEvent {
  id: string;
  title: string;
  description?: string;
  startDate: string;
  endDate?: string;
  location?: string;
  category: 'Holiday' | 'Culture' | 'Meeting' | 'Youth' | 'General';
  authorId?: string;
  createdAt: string;
}
