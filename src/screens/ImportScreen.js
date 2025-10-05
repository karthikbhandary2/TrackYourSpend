import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';

const ImportScreen = () => {
  const handleImportCSV = () => {
    Alert.alert('Import CSV', 'CSV import functionality will be implemented');
  };

  const handleImportSMS = () => {
    Alert.alert('Import SMS', 'SMS import functionality will be implemented');
  };

  const handleImportPhoto = () => {
    Alert.alert('Import Photo', 'Photo OCR functionality will be implemented');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Import Data</Text>
      <Text style={styles.subtitle}>Choose how you want to import your transactions</Text>

      <TouchableOpacity style={styles.importButton} onPress={handleImportCSV}>
        <Text style={styles.buttonTitle}>📄 Import from CSV</Text>
        <Text style={styles.buttonDescription}>
          Import transactions from a CSV file
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.importButton} onPress={handleImportSMS}>
        <Text style={styles.buttonTitle}>💬 Import from SMS</Text>
        <Text style={styles.buttonDescription}>
          Automatically detect transactions from SMS messages
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.importButton} onPress={handleImportPhoto}>
        <Text style={styles.buttonTitle}>📷 Import from Photo</Text>
        <Text style={styles.buttonDescription}>
          Scan receipts and bills using camera
        </Text>
      </TouchableOpacity>
    </View>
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
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },
  importButton: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  buttonDescription: {
    fontSize: 14,
    color: '#666',
  },
});

export default ImportScreen;
