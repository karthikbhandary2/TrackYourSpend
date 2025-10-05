import AsyncStorage from '@react-native-async-storage/async-storage';

const CURRENCY_KEY = 'hawkeye_currency';

export const currencies = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
];

export const CurrencyStorage = {
  getCurrency: async () => {
    try {
      const currency = await AsyncStorage.getItem(CURRENCY_KEY);
      return currency ? JSON.parse(currency) : currencies[0]; // Default to USD
    } catch (error) {
      console.error('Error loading currency:', error);
      return currencies[0];
    }
  },

  setCurrency: async (currency) => {
    try {
      await AsyncStorage.setItem(CURRENCY_KEY, JSON.stringify(currency));
    } catch (error) {
      console.error('Error saving currency:', error);
      throw error;
    }
  }
};
