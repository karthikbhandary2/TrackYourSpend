import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import {TransactionStorage} from '../services/TransactionStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CATEGORIES_KEY = 'hawkeye_categories';

const AddTransactionScreen = ({navigation, route}) => {
  const editTransaction = route?.params?.editTransaction;
  const isEditing = !!editTransaction;

  const [description, setDescription] = useState(editTransaction?.description || '');
  const [amount, setAmount] = useState(editTransaction ? Math.abs(editTransaction.amount).toString() : '');
  const [category, setCategory] = useState(editTransaction?.category || '');
  const [isExpense, setIsExpense] = useState(editTransaction ? editTransaction.amount > 0 : true);
  const [saving, setSaving] = useState(false);
  const [expenseCategories, setExpenseCategories] = useState(['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Healthcare', 'Other']);
  const [incomeCategories, setIncomeCategories] = useState(['Salary', 'Business', 'Freelance', 'Investment', 'Gift', 'Bonus', 'Other']);
  const [customCategory, setCustomCategory] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Edit Transaction' : 'Add Transaction'
    });
    loadCategories();
  }, [navigation, isEditing]);

  const loadCategories = async () => {
    try {
      const savedExpenseCategories = await AsyncStorage.getItem(CATEGORIES_KEY + '_expense');
      const savedIncomeCategories = await AsyncStorage.getItem(CATEGORIES_KEY + '_income');
      
      if (savedExpenseCategories) {
        const customExpenseCategories = JSON.parse(savedExpenseCategories);
        const defaultExpenseCategories = ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Healthcare', 'Other'];
        const allExpenseCategories = [...defaultExpenseCategories, ...customExpenseCategories.filter(cat => !defaultExpenseCategories.includes(cat))];
        setExpenseCategories(allExpenseCategories);
      }
      
      if (savedIncomeCategories) {
        const customIncomeCategories = JSON.parse(savedIncomeCategories);
        const defaultIncomeCategories = ['Salary', 'Business', 'Freelance', 'Investment', 'Gift', 'Bonus', 'Other'];
        const allIncomeCategories = [...defaultIncomeCategories, ...customIncomeCategories.filter(cat => !defaultIncomeCategories.includes(cat))];
        setIncomeCategories(allIncomeCategories);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const addCustomCategory = async () => {
    if (!customCategory.trim()) {
      Alert.alert('Error', 'Please enter a category name');
      return;
    }

    const currentCategories = isExpense ? expenseCategories : incomeCategories;
    if (currentCategories.includes(customCategory.trim())) {
      Alert.alert('Error', 'Category already exists');
      return;
    }

    try {
      const newCategories = [...currentCategories, customCategory.trim()];
      
      if (isExpense) {
        setExpenseCategories(newCategories);
        const customCategories = newCategories.filter(cat => 
          !['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Healthcare', 'Other'].includes(cat)
        );
        await AsyncStorage.setItem(CATEGORIES_KEY + '_expense', JSON.stringify(customCategories));
      } else {
        setIncomeCategories(newCategories);
        const customCategories = newCategories.filter(cat => 
          !['Salary', 'Business', 'Freelance', 'Investment', 'Gift', 'Bonus', 'Other'].includes(cat)
        );
        await AsyncStorage.setItem(CATEGORIES_KEY + '_income', JSON.stringify(customCategories));
      }
      
      setCategory(customCategory.trim());
      setCustomCategory('');
      setShowCustomInput(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to add category');
    }
  };

  const handleSave = async () => {
    if (!description || !amount) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setSaving(true);
    try {
      const transaction = {
        description,
        amount: isExpense ? parseFloat(amount) : -parseFloat(amount), // Positive for expense, negative for income
        category: category || 'Other',
        type: isExpense ? 'expense' : 'income',
      };

      if (isEditing) {
        await TransactionStorage.updateTransaction({
          ...editTransaction,
          ...transaction,
        });
        Alert.alert('Success', 'Transaction updated successfully!', [
          {text: 'OK', onPress: () => navigation.goBack()}
        ]);
      } else {
        await TransactionStorage.saveTransaction(transaction);
        Alert.alert('Success', 'Transaction added successfully!', [
          {text: 'OK', onPress: () => navigation.goBack()}
        ]);
      }
    } catch (error) {
      Alert.alert('Error', `Failed to ${isEditing ? 'update' : 'save'} transaction`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await TransactionStorage.deleteTransaction(editTransaction.id);
            Alert.alert('Success', 'Transaction deleted successfully!', [
              {text: 'OK', onPress: () => navigation.goBack()}
            ]);
          } catch (error) {
            Alert.alert('Error', 'Failed to delete transaction');
          }
        }}
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.label}>Type *</Text>
        <View style={styles.typeContainer}>
          <TouchableOpacity
            style={[styles.typeButton, isExpense && styles.selectedExpense]}
            onPress={() => {
              setIsExpense(true);
              // Reset category if it doesn't exist in expense categories
              if (category && !expenseCategories.includes(category)) {
                setCategory('');
              }
            }}
          >
            <Text style={[styles.typeText, isExpense && styles.selectedTypeText]}>
              💸 Expense
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeButton, !isExpense && styles.selectedIncome]}
            onPress={() => {
              setIsExpense(false);
              // Reset category if it doesn't exist in income categories
              if (category && !incomeCategories.includes(category)) {
                setCategory('');
              }
            }}
          >
            <Text style={[styles.typeText, !isExpense && styles.selectedTypeText]}>
              💰 Income
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Description *</Text>
        <TextInput
          style={styles.input}
          value={description}
          onChangeText={setDescription}
          placeholder="Enter transaction description"
        />

        <Text style={styles.label}>Amount *</Text>
        <TextInput
          style={styles.input}
          value={amount}
          onChangeText={setAmount}
          placeholder="Enter amount"
          keyboardType="numeric"
        />

        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryContainer}>
          {(isExpense ? expenseCategories : incomeCategories).map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryButton,
                category === cat && styles.selectedCategory
              ]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[
                styles.categoryText,
                category === cat && styles.selectedCategoryText
              ]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
          
          <TouchableOpacity
            style={styles.addCategoryButton}
            onPress={() => setShowCustomInput(true)}
          >
            <Text style={styles.addCategoryText}>+ Add Custom</Text>
          </TouchableOpacity>
        </View>

        {showCustomInput && (
          <View style={styles.customCategoryContainer}>
            <TextInput
              style={styles.customCategoryInput}
              value={customCategory}
              onChangeText={setCustomCategory}
              placeholder="Enter custom category"
              autoFocus
            />
            <View style={styles.customCategoryButtons}>
              <TouchableOpacity
                style={styles.customCategoryButton}
                onPress={addCustomCategory}
              >
                <Text style={styles.customCategoryButtonText}>Add</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.customCategoryButton, styles.cancelButton]}
                onPress={() => {
                  setShowCustomInput(false);
                  setCustomCategory('');
                }}
              >
                <Text style={styles.customCategoryButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <TouchableOpacity 
          style={[styles.saveButton, saving && styles.disabledButton]} 
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Saving...' : (isEditing ? 'Update Transaction' : 'Save Transaction')}
          </Text>
        </TouchableOpacity>

        {isEditing && (
          <TouchableOpacity 
            style={styles.deleteButton}
            onPress={handleDelete}
          >
            <Text style={styles.deleteButtonText}>Delete Transaction</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  form: {
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  typeContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    marginHorizontal: 5,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  selectedExpense: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
  },
  selectedIncome: {
    backgroundColor: '#E8F5E8',
    borderColor: '#4CAF50',
  },
  typeText: {
    fontSize: 16,
    color: '#666',
  },
  selectedTypeText: {
    color: '#333',
    fontWeight: 'bold',
  },
  input: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 30,
  },
  categoryButton: {
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 20,
    margin: 5,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectedCategory: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  categoryText: {
    color: '#666',
    fontSize: 14,
  },
  selectedCategoryText: {
    color: 'white',
  },
  addCategoryButton: {
    backgroundColor: '#E3F2FD',
    padding: 10,
    borderRadius: 20,
    margin: 5,
    borderWidth: 1,
    borderColor: '#2196F3',
    borderStyle: 'dashed',
  },
  addCategoryText: {
    color: '#2196F3',
    fontSize: 14,
    fontWeight: 'bold',
  },
  customCategoryContainer: {
    marginBottom: 20,
  },
  customCategoryInput: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2196F3',
    marginBottom: 10,
  },
  customCategoryButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  customCategoryButton: {
    backgroundColor: '#2196F3',
    padding: 12,
    borderRadius: 8,
    flex: 0.48,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#999',
  },
  customCategoryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  saveButton: {
    backgroundColor: '#2E7D32',
    padding: 18,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  disabledButton: {
    backgroundColor: '#999',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  deleteButton: {
    backgroundColor: '#F44336',
    padding: 18,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default AddTransactionScreen;
