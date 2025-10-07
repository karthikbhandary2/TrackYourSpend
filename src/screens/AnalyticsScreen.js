import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Modal,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { PinchGestureHandler, State } from 'react-native-gesture-handler';
import {useFocusEffect} from '@react-navigation/native';
import {TransactionStorage} from '../services/TransactionStorage';
import {CurrencyStorage} from '../services/CurrencyStorage';

const screenWidth = Dimensions.get('window').width;

const CustomPieChart = ({ data, total }) => {
  const [scale, setScale] = useState(1);
  const baseSize = 200;
  const padding = 50; // Extra space for labels
  const size = baseSize * scale;
  const svgSize = size + (padding * 2 * scale); // SVG larger than pie chart
  const radius = 80 * scale;
  const center = svgSize / 2;
  
  const onPinchGestureEvent = (event) => {
    const newScale = Math.max(0.5, Math.min(2, event.nativeEvent.scale));
    setScale(newScale);
  };
  
  const onPinchHandlerStateChange = (event) => {
    if (event.nativeEvent.oldState === State.ACTIVE) {
      setScale(Math.max(0.5, Math.min(2, scale)));
    }
  };
  
  let currentAngle = 0;
  
  const createPath = (startAngle, endAngle) => {
    const start = {
      x: center + radius * Math.cos((endAngle - 90) * Math.PI / 180),
      y: center + radius * Math.sin((endAngle - 90) * Math.PI / 180)
    };
    const end = {
      x: center + radius * Math.cos((startAngle - 90) * Math.PI / 180),
      y: center + radius * Math.sin((startAngle - 90) * Math.PI / 180)
    };
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
    
    return `M ${center} ${center} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
  };
  
  return (
    <View style={styles.pieChartWrapper}>
      <PinchGestureHandler
        onGestureEvent={onPinchGestureEvent}
        onHandlerStateChange={onPinchHandlerStateChange}
      >
        <View style={styles.zoomContainer}>
          <Svg width={svgSize} height={svgSize}>
            {data.map((item, index) => {
              const percentage = (item.value / total) * 100;
              const angle = (item.value / total) * 360;
              const path = createPath(currentAngle, currentAngle + angle);
              
              const labelAngle = currentAngle + angle / 2;
              const lineStartRadius = radius + 5 * scale;
              const lineEndRadius = radius + 35 * scale;
              
              const lineStartX = center + lineStartRadius * Math.cos((labelAngle - 90) * Math.PI / 180);
              const lineStartY = center + lineStartRadius * Math.sin((labelAngle - 90) * Math.PI / 180);
              const lineEndX = center + lineEndRadius * Math.cos((labelAngle - 90) * Math.PI / 180);
              const lineEndY = center + lineEndRadius * Math.sin((labelAngle - 90) * Math.PI / 180);
              
              currentAngle += angle;
              
              return (
                <React.Fragment key={`pie-${index}`}>
                  <Path d={path} fill={item.color} />
                  <Path
                    d={`M ${lineStartX} ${lineStartY} L ${lineEndX} ${lineEndY}`}
                    stroke="#333"
                    strokeWidth={scale}
                  />
                  <SvgText
                    x={lineEndX + (lineEndX > center ? 8 * scale : -8 * scale)}
                    y={lineEndY}
                    fontSize={12 * scale}
                    fontWeight="bold"
                    fill="#333"
                    textAnchor={lineEndX > center ? "start" : "end"}
                    alignmentBaseline="middle"
                  >
                    {percentage.toFixed(1)}%
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>
      </PinchGestureHandler>
    </View>
  );
};

const AnalyticsScreen = () => {
  const [expenseData, setExpenseData] = useState([]);
  const [incomeData, setIncomeData] = useState([]);
  const [currency, setCurrency] = useState({symbol: '$'});
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [totalIncome, setTotalIncome] = useState(0);
  const [selectedTimeFrame, setSelectedTimeFrame] = useState('month');
  const [showDropdown, setShowDropdown] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customStartDate, setCustomStartDate] = useState(new Date());
  const [customEndDate, setCustomEndDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDates, setSelectedDates] = useState([]);

  const timeFrames = [
    { key: 'week', label: 'Week' },
    { key: 'month', label: 'Month' },
    { key: '6months', label: '6 Months' },
    { key: 'year', label: 'Year' },
    { key: 'custom', label: 'Custom' },
  ];

  useFocusEffect(
    React.useCallback(() => {
      loadAnalytics();
    }, [selectedTimeFrame])
  );

  const getDateRange = (timeFrame) => {
    const now = new Date();
    const startDate = new Date();
    
    switch (timeFrame) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case '6months':
        startDate.setMonth(now.getMonth() - 6);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      case 'custom':
        return {
          start: customStartDate.toISOString().split('T')[0],
          end: customEndDate.toISOString().split('T')[0]
        };
      default:
        startDate.setMonth(now.getMonth() - 1);
    }
    
    return {
      start: startDate.toISOString().split('T')[0],
      end: now.toISOString().split('T')[0]
    };
  };

  const handleTimeFrameSelect = (timeFrame) => {
    if (timeFrame === 'custom') {
      setShowCustomModal(true);
    } else {
      setSelectedTimeFrame(timeFrame);
    }
    setShowDropdown(false);
  };

  const handleDateSelect = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const newDates = [...selectedDates, selectedDate];
      if (newDates.length === 1) {
        setSelectedDates(newDates);
        setCustomStartDate(selectedDate);
        setCustomEndDate(selectedDate);
      } else if (newDates.length === 2) {
        const sortedDates = newDates.sort((a, b) => a - b);
        setCustomStartDate(sortedDates[0]);
        setCustomEndDate(sortedDates[1]);
        setSelectedDates(sortedDates);
      }
    }
  };

  const resetCustomDates = () => {
    setSelectedDates([]);
    const today = new Date();
    setCustomStartDate(today);
    setCustomEndDate(today);
  };

  const applyCustomRange = () => {
    setSelectedTimeFrame('custom');
    setShowCustomModal(false);
  };

  const loadAnalytics = async () => {
    try {
      const [transactions, selectedCurrency] = await Promise.all([
        TransactionStorage.getTransactions(),
        CurrencyStorage.getCurrency()
      ]);
      
      setCurrency(selectedCurrency);

      // Filter transactions by selected time frame
      const dateRange = getDateRange(selectedTimeFrame);
      const filteredTransactions = transactions.filter(t => {
        return t.date >= dateRange.start && t.date <= dateRange.end;
      });

      // Group expenses by category
      const expensesByCategory = {};
      const incomeByCategory = {};
      let totalExp = 0;
      let totalInc = 0;

      filteredTransactions.forEach(t => {
        const amount = Math.abs(parseFloat(t.amount));
        
        if (t.amount > 0) { // Expense
          totalExp += amount;
          expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + amount;
        } else { // Income
          totalInc += amount;
          incomeByCategory[t.category] = (incomeByCategory[t.category] || 0) + amount;
        }
      });

      setTotalExpenses(totalExp);
      setTotalIncome(totalInc);

      // Convert to chart format
      const colors = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#FF6384'];
      
      const expenseChartData = Object.entries(expensesByCategory).map(([category, amount], index) => ({
        category,
        value: amount,
        color: colors[index % colors.length],
      }));

      const incomeChartData = Object.entries(incomeByCategory).map(([category, amount], index) => ({
        category,
        value: amount,
        color: colors[index % colors.length],
      }));

      setExpenseData(expenseChartData);
      setIncomeData(incomeChartData);
      
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.dropdownContainer}>
        <TouchableOpacity
          style={styles.dropdownButton}
          onPress={() => setShowDropdown(!showDropdown)}
        >
          <Text style={styles.dropdownButtonText}>
            {timeFrames.find(t => t.key === selectedTimeFrame)?.label || 'Month'}
          </Text>
          <Text style={styles.dropdownArrow}>{showDropdown ? '▲' : '▼'}</Text>
        </TouchableOpacity>
        
        {showDropdown && (
          <View style={styles.dropdownMenu}>
            {timeFrames.map((timeFrame) => (
              <TouchableOpacity
                key={timeFrame.key}
                style={styles.dropdownItem}
                onPress={() => handleTimeFrameSelect(timeFrame.key)}
              >
                <Text style={styles.dropdownItemText}>{timeFrame.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Total Expenses</Text>
          <Text style={styles.expenseAmount}>{currency.symbol}{totalExpenses.toFixed(2)}</Text>
        </View>
        
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Total Income</Text>
          <Text style={styles.incomeAmount}>{currency.symbol}{totalIncome.toFixed(2)}</Text>
        </View>
      </View>

      {expenseData && expenseData.length > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Expenses by Category</Text>
          <CustomPieChart data={expenseData} total={totalExpenses} />
          <View style={styles.breakdownContainer}>
            {expenseData.map((item, index) => {
              const percentage = ((item.value / totalExpenses) * 100).toFixed(1);
              return (
                <View key={index} style={styles.breakdownItem}>
                  <View style={styles.breakdownLeft}>
                    <View style={[styles.colorIndicator, { backgroundColor: item.color }]} />
                    <Text style={styles.breakdownCategory}>{item.category}</Text>
                  </View>
                  <View style={styles.breakdownRight}>
                    <Text style={styles.breakdownPercentage}>{percentage}%</Text>
                    <Text style={styles.breakdownAmount}>{currency.symbol}{item.value.toFixed(2)}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {incomeData && incomeData.length > 0 && (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Income by Category</Text>
          <CustomPieChart data={incomeData} total={totalIncome} />
          <View style={styles.breakdownContainer}>
            {incomeData.map((item, index) => {
              const percentage = ((item.value / totalIncome) * 100).toFixed(1);
              return (
                <View key={index} style={styles.breakdownItem}>
                  <View style={styles.breakdownLeft}>
                    <View style={[styles.colorIndicator, { backgroundColor: item.color }]} />
                    <Text style={styles.breakdownCategory}>{item.category}</Text>
                  </View>
                  <View style={styles.breakdownRight}>
                    <Text style={styles.breakdownPercentage}>{percentage}%</Text>
                    <Text style={styles.breakdownAmount}>{currency.symbol}{item.value.toFixed(2)}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {(!expenseData || expenseData.length === 0) && (!incomeData || incomeData.length === 0) && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No data to display</Text>
          <Text style={styles.emptySubtext}>Add some transactions to see analytics</Text>
        </View>
      )}

      <Modal
        visible={showCustomModal}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Date Range</Text>
            <Text style={styles.modalSubtitle}>
              {selectedDates.length === 0 ? 'Select first date' : 
               selectedDates.length === 1 ? 'Select second date' : 'Date range selected'}
            </Text>
            
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.dateButtonText}>
                {selectedDates.length === 0 ? 'Tap to select dates' :
                 `${customStartDate.toLocaleDateString()} - ${customEndDate.toLocaleDateString()}`}
              </Text>
            </TouchableOpacity>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.resetButton}
                onPress={resetCustomDates}
              >
                <Text style={styles.resetButtonText}>Reset</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowCustomModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.applyButton, selectedDates.length < 2 && styles.disabledButton]}
                onPress={applyCustomRange}
                disabled={selectedDates.length < 2}
              >
                <Text style={styles.applyButtonText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {showDatePicker && (
        <DateTimePicker
          value={new Date()}
          mode="date"
          display="default"
          onChange={handleDateSelect}
        />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  dropdownContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  dropdownButton: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dropdownButtonText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#666',
  },
  dropdownMenu: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  dropdownItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  dropdownItemText: {
    fontSize: 16,
    color: '#333',
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    flex: 0.48,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  expenseAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F44336',
  },
  incomeAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  chartContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 100,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxWidth: 300,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
    marginTop: 10,
  },
  dateInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  dateButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#f9f9f9',
  },
  dateButtonText: {
    fontSize: 16,
    color: '#333',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  resetButton: {
    flex: 0.25,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#666',
    fontSize: 14,
  },
  cancelButton: {
    flex: 0.3,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
  },
  applyButton: {
    flex: 0.3,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  breakdownContainer: {
    marginTop: 20,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f8f8',
    marginBottom: 8,
    borderRadius: 8,
  },
  breakdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  colorIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  breakdownCategory: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  breakdownRight: {
    alignItems: 'flex-end',
  },
  breakdownPercentage: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  breakdownAmount: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  pieChartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    height: 350,
    marginBottom: 20,
    overflow: 'hidden',
  },
  zoomContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieLabels: {
    position: 'absolute',
    width: 200,
    height: 200,
  },
  pieLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    width: 30,
  },
  customLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
    marginVertical: 4,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#333',
  },
});

export default AnalyticsScreen;
