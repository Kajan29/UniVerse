// TODO: Implement Library types
export interface Book {
  id: number;
  isbn: string;
  title: string;
  author: string;
  publisher?: string;
  publicationYear?: number;
  category?: string;
  totalCopies: number;
  availableCopies: number;
  location?: string;
}

export interface Borrowing {
  id: number;
  bookId: number;
  studentId: number;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  status: 'borrowed' | 'returned' | 'overdue';
  fineAmount?: number;
}
