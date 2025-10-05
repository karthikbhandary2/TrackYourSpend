import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'hawkeye_transactions';

export const TransactionStorage = {
  // Get all transactions
  getTransactions: async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading transactions:', error);
      return [];
    }
  },

  // Save a new transaction
  saveTransaction: async (transaction) => {
    try {
      const transactions = await TransactionStorage.getTransactions();
      const newTransaction = {
        id: Date.now().toString(),
        ...transaction,
        date: new Date().toISOString().split('T')[0],
      };
      transactions.push(newTransaction);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
      return newTransaction;
    } catch (error) {
      console.error('Error saving transaction:', error);
      throw error;
    }
  },

  // Update an existing transaction
  updateTransaction: async (updatedTransaction) => {
    try {
      const transactions = await TransactionStorage.getTransactions();
      const index = transactions.findIndex(t => t.id === updatedTransaction.id);
      if (index !== -1) {
        transactions[index] = updatedTransaction;
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
        return updatedTransaction;
      }
      throw new Error('Transaction not found');
    } catch (error) {
      console.error('Error updating transaction:', error);
      throw error;
    }
  },

  // Delete a transaction
  deleteTransaction: async (transactionId) => {
    try {
      const transactions = await TransactionStorage.getTransactions();
      const filteredTransactions = transactions.filter(t => t.id !== transactionId);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filteredTransactions));
    } catch (error) {
      console.error('Error deleting transaction:', error);
      throw error;
    }
  },

  // Clear all transactions
  clearTransactions: async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error('Error clearing transactions:', error);
      throw error;
    }
  }
};
