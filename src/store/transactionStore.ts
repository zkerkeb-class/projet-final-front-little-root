import { create } from 'zustand';
import { api } from '../api';

export interface Transaction {
  _id?: string;
  id?: string;
  amount: number;
  description?: string;
  reason?: string;
  createdAt?: string;
  timestamp?: string;
}

interface TransactionState {
  transactions: Transaction[];
  isLoading: boolean;
  error: string | null;
  nextCursor: string | null;
  fetchTransactions: (reset?: boolean) => Promise<void>;
  reset: () => void;
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  isLoading: false,
  error: null,
  nextCursor: null,

  fetchTransactions: async (reset = false) => {
    const { nextCursor, isLoading, transactions } = get();
    
    if (isLoading || (!reset && nextCursor === null && transactions.length > 0)) {
      return; // Already loading or no more pages
    }

    try {
      set({ isLoading: true, error: null });
      const cursorParam = !reset && nextCursor ? `&cursor=${nextCursor}` : '';
      const response = await api.get(`/transactions?limit=20${cursorParam}`);
      
      const newTransactions = response.data.transactions || [];
      const newNextCursor = response.data.nextCursor || null;

      set({ 
        transactions: reset ? newTransactions : [...transactions, ...newTransactions], 
        nextCursor: newNextCursor,
        isLoading: false 
      });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Failed to fetch transactions', isLoading: false });
    }
  },

  reset: () => set({ transactions: [], nextCursor: null, error: null })
}));
