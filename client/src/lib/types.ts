export interface DashboardStats {
  activeCustomers: number;
  pendingTickets: number;
  completedToday: number;
  monthlyRevenue: number;
}

export interface FormErrors {
  [key: string]: string[];
}

export type TicketStatus = 'pending' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type RouteStatus = 'scheduled' | 'active' | 'completed';
export type BillStatus = 'pending' | 'sent' | 'paid' | 'overdue';
export type CustomerType = 'residential' | 'commercial';
export type Priority = 'low' | 'normal' | 'high' | 'urgent';

export interface TicketFormData {
  customerId: string;
  serviceTypeId: string;
  technicianId?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  serviceAddress?: string;
  description?: string;
  notes?: string;
  price?: string;
  priority: Priority;
}

export interface CustomerFormData {
  name: string;
  email?: string;
  phone?: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  customerType: CustomerType;
  billingAddress?: string;
  billingCity?: string;
  billingState?: string;
  billingZipCode?: string;
  notes?: string;
}

export interface BillFormData {
  customerId: string;
  dueDate?: string;
  notes?: string;
  items: BillItemFormData[];
}

export interface BillItemFormData {
  ticketId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
}
