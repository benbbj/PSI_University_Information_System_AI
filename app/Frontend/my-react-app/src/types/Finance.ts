export interface Invoice {
  id: number;
  title: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
  status: "Paid" | "Pending" | "Overdue";
  variableSymbol: string;
  qrCodeUrl: string;
}