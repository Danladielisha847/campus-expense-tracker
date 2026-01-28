import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, FlatList, Alert, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Expense {
  id: string;
  amount: string;
  category: string;
  date: string;
}

interface CategoryTotal {
  category: string;
  total: number;
}

export default function Index() {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [dailyBudget, setDailyBudget] = useState('');
  const [budgetLimit, setBudgetLimit] = useState(0);
  const [showBudgetInput, setShowBudgetInput] = useState(false);
  const [categoryTotals, setCategoryTotals] = useState<CategoryTotal[]>([]);

  useEffect(() => {
    loadExpenses();
    loadBudget();
  }, []);

  useEffect(() => {
    const total = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    setTotalExpenses(total);
    calculateCategoryTotals();
    checkBudgetLimit(total);
  }, [expenses]);

  const loadExpenses = async () => {
    try {
      const savedExpenses = await AsyncStorage.getItem('expenses');
      if (savedExpenses) {
        setExpenses(JSON.parse(savedExpenses));
      }
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  };

  const loadBudget = async () => {
    try {
      const savedBudget = await AsyncStorage.getItem('dailyBudget');
      if (savedBudget) {
        setBudgetLimit(parseFloat(savedBudget));
      }
    } catch (error) {
      console.error('Error loading budget:', error);
    }
  };

  const saveBudget = async (budget: number) => {
    try {
      await AsyncStorage.setItem('dailyBudget', budget.toString());
      setBudgetLimit(budget);
      setShowBudgetInput(false);
      Alert.alert('Success', `Daily budget set to ₦${budget.toFixed(2)}`);
    } catch (error) {
      console.error('Error saving budget:', error);
    }
  };

  const handleSetBudget = () => {
    if (!dailyBudget || isNaN(Number(dailyBudget)) || parseFloat(dailyBudget) <= 0) {
      Alert.alert('Error', 'Please enter a valid budget amount');
      return;
    }
    saveBudget(parseFloat(dailyBudget));
    setDailyBudget('');
  };

  const checkBudgetLimit = (total: number) => {
    if (budgetLimit > 0 && total > budgetLimit) {
      const excess = total - budgetLimit;
      Alert.alert(
        '⚠️ Budget Exceeded!',
        `You've exceeded your daily budget by ₦${excess.toFixed(2)}!\n\nBudget: ₦${budgetLimit.toFixed(2)}\nSpent: ₦${total.toFixed(2)}`,
        [{ text: 'OK' }]
      );
    }
  };

  const calculateCategoryTotals = () => {
    const totals: { [key: string]: number } = {};
    
    expenses.forEach(expense => {
      const cat = expense.category.toLowerCase();
      if (totals[cat]) {
        totals[cat] += parseFloat(expense.amount);
      } else {
        totals[cat] = parseFloat(expense.amount);
      }
    });

    const categoryArray: CategoryTotal[] = Object.keys(totals).map(cat => ({
      category: cat.charAt(0).toUpperCase() + cat.slice(1),
      total: totals[cat]
    }));

    categoryArray.sort((a, b) => b.total - a.total);
    setCategoryTotals(categoryArray);
  };

  const saveExpenses = async (newExpenses: Expense[]) => {
    try {
      await AsyncStorage.setItem('expenses', JSON.stringify(newExpenses));
    } catch (error) {
      console.error('Error saving expenses:', error);
    }
  };

  const addExpense = () => {
    if (!amount || !category) {
      Alert.alert('Error', 'Please enter both amount and category');
      return;
    }

    if (isNaN(Number(amount)) || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    const newExpense: Expense = {
      id: Date.now().toString(),
      amount: parseFloat(amount).toFixed(2),
      category: category.trim(),
      date: new Date().toLocaleDateString(),
    };

    const updatedExpenses = [newExpense, ...expenses];
    setExpenses(updatedExpenses);
    saveExpenses(updatedExpenses);

    setAmount('');
    setCategory('');
    Alert.alert('Success', 'Expense added successfully!');
  };

  const deleteExpense = (id: string) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          onPress: () => {
            const updatedExpenses = expenses.filter(expense => expense.id !== id);
            setExpenses(updatedExpenses);
            saveExpenses(updatedExpenses);
          },
          style: 'destructive'
        }
      ]
    );
  };

  const clearAllExpenses = () => {
    Alert.alert(
      'Clear All',
      'Are you sure you want to delete all expenses?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          onPress: async () => {
            setExpenses([]);
            await AsyncStorage.removeItem('expenses');
          },
          style: 'destructive'
        }
      ]
    );
  };

  const renderExpenseItem = ({ item }: { item: Expense }) => (
    <View style={styles.expenseItem}>
      <View style={styles.expenseDetails}>
        <Text style={styles.expenseCategory}>{item.category}</Text>
        <Text style={styles.expenseDate}>{item.date}</Text>
      </View>
      <View style={styles.expenseRight}>
        <Text style={styles.expenseAmount}>₦{item.amount}</Text>
        <TouchableOpacity onPress={() => deleteExpense(item.id)} style={styles.deleteButton}>
          <Text style={styles.deleteButtonText}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderCategoryItem = ({ item }: { item: CategoryTotal }) => {
    const percentage = totalExpenses > 0 ? (item.total / totalExpenses) * 100 : 0;
    return (
      <View style={styles.categoryItem}>
        <View style={styles.categoryLeft}>
          <Text style={styles.categoryName}>{item.category}</Text>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBar, { width: `${percentage}%` }]} />
          </View>
        </View>
        <View style={styles.categoryRight}>
          <Text style={styles.categoryAmount}>₦{item.total.toFixed(2)}</Text>
          <Text style={styles.categoryPercentage}>{percentage.toFixed(0)}%</Text>
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Campus Expense Tracker</Text>
        <Text style={styles.headerSubtitle}>Manage your budget as Veritas Student</Text>
      </View>

      {/* Budget Section */}
      <View style={styles.budgetContainer}>
        <View style={styles.budgetHeader}>
          <View>
            <Text style={styles.budgetLabel}>Daily Budget</Text>
            <Text style={styles.budgetAmount}>
              {budgetLimit > 0 ? `₦${budgetLimit.toFixed(2)}` : 'Not Set'}
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.setBudgetButton}
            onPress={() => setShowBudgetInput(!showBudgetInput)}
          >
            <Text style={styles.setBudgetButtonText}>
              {budgetLimit > 0 ? 'Update' : 'Set Budget'}
            </Text>
          </TouchableOpacity>
        </View>

        {showBudgetInput && (
          <View style={styles.budgetInputContainer}>
            <TextInput
              style={styles.budgetInput}
              placeholder="Enter daily budget"
              keyboardType="numeric"
              value={dailyBudget}
              onChangeText={setDailyBudget}
              placeholderTextColor="#999"
            />
            <TouchableOpacity style={styles.saveBudgetButton} onPress={handleSetBudget}>
              <Text style={styles.saveBudgetButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        )}

        {budgetLimit > 0 && (
          <View style={styles.budgetProgress}>
            <View style={styles.budgetProgressBar}>
              <View 
                style={[
                  styles.budgetProgressFill, 
                  { 
                    width: `${Math.min((totalExpenses / budgetLimit) * 100, 100)}%`,
                    backgroundColor: totalExpenses > budgetLimit ? '#f44336' : '#4CAF50'
                  }
                ]} 
              />
            </View>
            <Text style={styles.budgetProgressText}>
              {totalExpenses > budgetLimit ? '⚠️ Over Budget!' : `₦${(budgetLimit - totalExpenses).toFixed(2)} remaining`}
            </Text>
          </View>
        )}
      </View>

      {/* Total Display */}
      <View style={styles.totalContainer}>
        <Text style={styles.totalLabel}>Total Expenses</Text>
        <Text style={[
          styles.totalAmount,
          budgetLimit > 0 && totalExpenses > budgetLimit && styles.overBudgetText
        ]}>
          ₦{totalExpenses.toFixed(2)}
        </Text>
      </View>

      {/* Category Breakdown */}
      {categoryTotals.length > 0 && (
        <View style={styles.categoryBreakdownContainer}>
          <Text style={styles.categoryBreakdownTitle}>Spending by Category</Text>
          <FlatList
            data={categoryTotals}
            renderItem={renderCategoryItem}
            keyExtractor={(item, index) => index.toString()}
            scrollEnabled={false}
          />
        </View>
      )}

      {/* Add Expense Form */}
      <View style={styles.formContainer}>
        <Text style={styles.formTitle}>Add New Expense</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Amount (e.g., 500)"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
          placeholderTextColor="#999"
        />

        <TextInput
          style={styles.input}
          placeholder="Category (e.g., Food, Transport)"
          value={category}
          onChangeText={setCategory}
          placeholderTextColor="#999"
        />

        <TouchableOpacity style={styles.addButton} onPress={addExpense}>
          <Text style={styles.addButtonText}>+ Add Expense</Text>
        </TouchableOpacity>
      </View>

      {/* Expenses List */}
      <View style={styles.listContainer}>
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Recent Expenses</Text>
          {expenses.length > 0 && (
            <TouchableOpacity onPress={clearAllExpenses}>
              <Text style={styles.clearAllText}>Clear All</Text>
            </TouchableOpacity>
          )}
        </View>

        {expenses.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No expenses yet</Text>
            <Text style={styles.emptyStateSubtext}>Add your first expense above</Text>
          </View>
        ) : (
          <FlatList
            data={expenses}
            renderItem={renderExpenseItem}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#4CAF50',
    padding: 20,
    paddingTop: 50,
    paddingBottom: 30,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
  },
  budgetContainer: {
    backgroundColor: 'white',
    margin: 15,
    padding: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  budgetAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  setBudgetButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  setBudgetButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  budgetInputContainer: {
    flexDirection: 'row',
    marginTop: 15,
    gap: 10,
  },
  budgetInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  saveBudgetButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    justifyContent: 'center',
    borderRadius: 8,
  },
  saveBudgetButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  budgetProgress: {
    marginTop: 15,
  },
  budgetProgressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  budgetProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  budgetProgressText: {
    marginTop: 8,
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  totalContainer: {
    backgroundColor: 'white',
    margin: 15,
    marginTop: 0,
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  totalLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  totalAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  overBudgetText: {
    color: '#f44336',
  },
  categoryBreakdownContainer: {
    backgroundColor: 'white',
    margin: 15,
    marginTop: 0,
    padding: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryBreakdownTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  categoryLeft: {
    flex: 1,
    marginRight: 15,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 3,
  },
  categoryRight: {
    alignItems: 'flex-end',
  },
  categoryAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  categoryPercentage: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  formContainer: {
    backgroundColor: 'white',
    margin: 15,
    marginTop: 0,
    padding: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  addButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  listContainer: {
    margin: 15,
    marginTop: 0,
    marginBottom: 30,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  clearAllText: {
    color: '#f44336',
    fontSize: 14,
    fontWeight: '600',
  },
  expenseItem: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  expenseDetails: {
    flex: 1,
  },
  expenseCategory: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  expenseDate: {
    fontSize: 12,
    color: '#999',
  },
  expenseRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expenseAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginRight: 15,
  },
  deleteButton: {
    backgroundColor: '#f44336',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 50,
  },
  emptyStateText: {
    fontSize: 18,
    color: '#999',
    marginBottom: 5,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#bbb',
  },
});