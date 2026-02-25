// TODO: Implement Finance types
export interface Fee {
  id: number;
  studentId: number;
  semesterId: number;
  feeType: string;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
}

export interface Payment {
  id: number;
  feeId: number;
  studentId: number;
  amount: number;
  paymentMethod: string;
  transactionId?: string;
  status: string;
  paymentDate: string;
}
