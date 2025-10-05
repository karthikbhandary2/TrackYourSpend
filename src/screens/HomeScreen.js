import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {TransactionStorage} from '../services/TransactionStorage';
import {CurrencyStorage} from '../services/CurrencyStorage';

const HomeScreen = ({navigation}) => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [todaySpent, setTodaySpent] = useState(0);
  const [currency, setCurrency] = useState({symbol: '$'});

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const [savedTransactions, selectedCurrency] = await Promise.all([
        TransactionStorage.getTransactions(),
        CurrencyStorage.getCurrency()
      ]);
      
      setCurrency(selectedCurrency);
      
      const today = new Date().toISOString().split('T')[0];
      
      // Calculate totals
      let income = 0;
      let expenses = 0;
      let todayExpenses = 0;
      
      savedTransactions.forEach(t => {
        const amount = Math.abs(parseFloat(t.amount));
        
        if (t.amount < 0) { // Income (stored as negative)
          income += amount;
        } else { // Expense (stored as positive)
          expenses += amount;
          if (t.date === today) {
            todayExpenses += amount;
          }
        }
      });
      
      setTotalIncome(income);
      setTotalSpent(expenses);
      setTodaySpent(todayExpenses);
      
      // Group transactions by date
      const groupedTransactions = [];
      const transactionsByDate = {};
      
      savedTransactions.forEach(transaction => {
        const date = transaction.date;
        if (!transactionsByDate[date]) {
          transactionsByDate[date] = [];
        }
        transactionsByDate[date].push(transaction);
      });
      
      // Convert to flat array with date headers
      Object.keys(transactionsByDate)
        .sort((a, b) => new Date(b) - new Date(a)) // Sort dates descending
        .forEach(date => {
          // Calculate daily totals
          let dailyIncome = 0;
          let dailyExpense = 0;
          
          transactionsByDate[date].forEach(t => {
            const amount = Math.abs(parseFloat(t.amount));
            if (t.amount < 0) {
              dailyIncome += amount;
            } else {
              dailyExpense += amount;
            }
          });
          
          groupedTransactions.push({ 
            type: 'date', 
            date, 
            dailyIncome, 
            dailyExpense 
          });
          transactionsByDate[date].forEach(transaction => {
            groupedTransactions.push({ type: 'transaction', ...transaction });
          });
        });
      
      setTransactions(groupedTransactions);
      
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditTransaction = (transaction) => {
    navigation.navigate('AddTransaction', { editTransaction: transaction });
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    
    return { day, dayName, month, year };
  };

  const renderItem = ({item}) => {
    if (item.type === 'date') {
      const dateInfo = formatDate(item.date);
      return (
        <View style={styles.dateHeader}>
          <View style={styles.dateLeft}>
            <Text style={styles.dayNumber}>{dateInfo.day}</Text>
            <View style={styles.dateDetails}>
              <Text style={styles.dayName}>{dateInfo.dayName}</Text>
              <Text style={styles.monthYear}>{dateInfo.month} {dateInfo.year}</Text>
            </View>
          </View>
          <View style={styles.dailyTotals}>
            <Text style={styles.dailyIncome}>
              {currency.symbol}{item.dailyIncome.toFixed(2)}
            </Text>
            <Text style={styles.dailyExpense}>
              {currency.symbol}{item.dailyExpense.toFixed(2)}
            </Text>
          </View>
        </View>
      );
    }
    
    return (
      <TouchableOpacity 
        style={styles.transactionItem}
        onPress={() => handleEditTransaction(item)}
      >
        <View style={styles.transactionLeft}>
          <Text style={styles.transactionCategory}>{item.category}</Text>
        </View>
        
        <View style={styles.transactionMiddle}>
          <Text style={styles.transactionDescription}>{item.description}</Text>
        </View>
        
        <View style={styles.transactionRight}>
          <Text style={[
            styles.transactionAmount,
            {color: item.amount < 0 ? '#4CAF50' : '#F44336'}
          ]}>
            {currency.symbol}{Math.abs(item.amount).toFixed(2)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyText}>No transactions yet</Text>
      <Text style={styles.emptySubtext}>Add your first transaction to get started!</Text>
    </View>
  );

  const renderHeader = () => (
    <View>
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Total Income</Text>
          <Text style={styles.incomeAmount}>{currency.symbol}{totalIncome.toFixed(2)}</Text>
        </View>
        
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Monthly Spent</Text>
          <Text style={styles.expenseAmount}>{currency.symbol}{totalSpent.toFixed(2)}</Text>
        </View>
        
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Today Spent</Text>
          <Text style={styles.expenseAmount}>{currency.symbol}{todaySpent.toFixed(2)}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Recent Transactions (Tap to Edit)</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={transactions}
        renderItem={renderItem}
        keyExtractor={(item, index) => item.type === 'date' ? `date-${item.date}` : `transaction-${item.id || index}`}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyList}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadData} />
        }
        showsVerticalScrollIndicator={false}
      />
      
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddTransaction')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    flex: 0.32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
  },
  incomeAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F44336',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  dateHeader: {
    backgroundColor: '#e8e8e8',
    padding: 12,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dayNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 12,
  },
  dateDetails: {
    marginLeft: 4,
  },
  dayName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  monthYear: {
    fontSize: 14,
    color: '#666',
  },
  dailyTotals: {
    alignItems: 'flex-end',
  },
  dailyIncome: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  dailyExpense: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#F44336',
  },
  transactionsList: {
    flex: 1,
  },
  transactionItem: {
    backgroundColor: 'white',
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  transactionLeft: {
    width: 80,
  },
  transactionMiddle: {
    flex: 1,
    paddingHorizontal: 12,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  transactionCategory: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  transactionDate: {
    fontSize: 12,
    color: '#999',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 50,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#4CAF50',
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  fabText: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    lineHeight: 32,
  },
});

export default HomeScreen;
