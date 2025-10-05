import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
  ScrollView,
} from 'react-native';
import {TransactionStorage} from '../services/TransactionStorage';
import {CurrencyStorage, currencies} from '../services/CurrencyStorage';

const SettingsScreen = ({navigation}) => {
  const [currentCurrency, setCurrentCurrency] = useState(currencies[0]);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);

  useEffect(() => {
    loadCurrency();
  }, []);

  const loadCurrency = async () => {
    const currency = await CurrencyStorage.getCurrency();
    setCurrentCurrency(currency);
  };

  const handleCurrencyChange = async (currency) => {
    try {
      await CurrencyStorage.setCurrency(currency);
      setCurrentCurrency(currency);
      setShowCurrencyModal(false);
      Alert.alert('Success', `Currency changed to ${currency.name}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to change currency');
    }
  };

  const handleExportData = () => {
    Alert.alert('Export Data', 'Data export functionality will be implemented');
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'Are you sure you want to delete all transactions? This cannot be undone.',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await TransactionStorage.clearTransactions();
            Alert.alert('Success', 'All data cleared');
          } catch (error) {
            Alert.alert('Error', 'Failed to clear data');
          }
        }}
      ]
    );
  };

  const handleAbout = () => {
    Alert.alert(
      'About HawkEye Money Manager',
      'Version 1.0.0\n\nA personal finance tracking app to help you manage your expenses and income.'
    );
  };

  const renderCurrencyItem = ({item}) => (
    <TouchableOpacity 
      style={styles.currencyItem}
      onPress={() => handleCurrencyChange(item)}
    >
      <Text style={styles.currencySymbol}>{item.symbol}</Text>
      <View style={styles.currencyInfo}>
        <Text style={styles.currencyName}>{item.name}</Text>
        <Text style={styles.currencyCode}>{item.code}</Text>
      </View>
      {currentCurrency.code === item.code && (
        <Text style={styles.selectedIndicator}>✓</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Currency</Text>
        
        <TouchableOpacity 
          style={styles.settingItem} 
          onPress={() => setShowCurrencyModal(true)}
        >
          <Text style={styles.settingText}>💰 Currency</Text>
          <Text style={styles.settingDescription}>
            {currentCurrency.symbol} {currentCurrency.name}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data Management</Text>
        
        <TouchableOpacity style={styles.settingItem} onPress={() => navigation.navigate('Import')}>
          <Text style={styles.settingText}>📥 Import Data</Text>
          <Text style={styles.settingDescription}>Import transactions from CSV, SMS, or photos</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleExportData}>
          <Text style={styles.settingText}>📤 Export Data</Text>
          <Text style={styles.settingDescription}>Export your transactions to CSV</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingItem} onPress={handleClearData}>
          <Text style={[styles.settingText, {color: '#F44336'}]}>🗑️ Clear All Data</Text>
          <Text style={styles.settingDescription}>Delete all transactions</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App Information</Text>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleAbout}>
          <Text style={styles.settingText}>ℹ️ About</Text>
          <Text style={styles.settingDescription}>App version and information</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showCurrencyModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Currency</Text>
            <TouchableOpacity onPress={() => setShowCurrencyModal(false)}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={currencies}
            renderItem={renderCurrencyItem}
            keyExtractor={item => item.code}
            style={styles.currencyList}
          />
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 30,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  settingItem: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  settingText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#666',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    fontSize: 24,
    color: '#666',
  },
  currencyList: {
    flex: 1,
  },
  currencyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  currencySymbol: {
    fontSize: 24,
    marginRight: 16,
    width: 40,
    textAlign: 'center',
  },
  currencyInfo: {
    flex: 1,
  },
  currencyName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  currencyCode: {
    fontSize: 14,
    color: '#666',
  },
  selectedIndicator: {
    fontSize: 20,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
});

export default SettingsScreen;
