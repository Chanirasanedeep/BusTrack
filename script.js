document.addEventListener('DOMContentLoaded', () => {
  console.log('Script loaded');

  // API Configuration
  const API_BASE_URL = 'http://localhost:3000/api';
  let currentUser = JSON.parse(localStorage.getItem('currentUser')) || { role: 'owner' };

  // Language Support
  const translations = {
    en: {
      appName: 'BusTrack',
      login: 'Login',
      dashboard: 'Dashboard',
      buses: 'Buses',
      reports: 'Reports',
      maintenance: 'Maintenance',
      addTurn: 'Add Turn',
      addExpense: 'Add Expense',
      income: 'Income',
      expenses: 'Expenses',
      fuel: 'Fuel',
      profit: 'Profit',
      addTask: 'Add Maintenance Task',
      noData: 'No data available',
      menu: 'Menu',
    },
    si: {
      appName: 'බස්ට්‍රැක්',
      login: 'ලොගින්',
      dashboard: 'ඩෑෂ්බෝඩ්',
      buses: 'බස්',
      reports: 'වාර්තා',
      maintenance: 'නඩත්තු',
      addTurn: 'ටර්න් එකතු කරන්න',
      addExpense: 'වියදම් එකතු කරන්න',
      income: 'ආදායම',
      expenses: 'වියදම්',
      fuel: 'ඉන්ධන',
      profit: 'ලාභය',
      addTask: 'නඩත්තු කාර්ය එකතු කරන්න',
      noData: 'දත්ත නොමැත',
      menu: 'මෙනුව',
    },
  };

  // Apply Language
  function applyLanguage(lang) {
    try {
      document.querySelectorAll('[data-translate]').forEach(el => {
        const key = el.getAttribute('data-translate');
        el.textContent = translations[lang][key] || el.textContent;
      });
      document.querySelectorAll('select#language').forEach(select => {
        select.value = lang;
      });
    } catch (error) {
      console.error('Error applying language:', error);
    }
  }

  // Language Toggle
  try {
    document.querySelectorAll('select#language').forEach(select => {
      select.addEventListener('change', (e) => {
        const lang = e.target.value;
        applyLanguage(lang);
        localStorage.setItem('language', lang);
      });
    });
  } catch (error) {
    console.error('Error setting language toggle:', error);
  }

  // Load Language
  const savedLang = localStorage.getItem('language') || 'en';
  applyLanguage(savedLang);

  // Login Logic
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('username').value;
      const password = document.getElementById('password').value;

      try {
        const response = await fetch(`${API_BASE_URL}/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username, password }),
        });

        const data = await response.json();
        if (data.success) {
          localStorage.setItem('currentUser', JSON.stringify(data.user));
          window.location.href = 'index.html';
        } else {
          alert('Invalid credentials');
        }
      } catch (error) {
        console.error('Login error:', error);
        alert('Login failed. Please try again.');
      }
    });
  }

  // Role-Based Access
  function applyRoleAccess() {
    try {
      if (currentUser.role !== 'owner') {
        document.getElementById('expenseFormSection')?.classList.add('hidden');
        document.querySelectorAll('a[href="bus.html"]').forEach(link => link.classList.add('hidden'));
        document.querySelectorAll('a[href="report.html"]').forEach(link => link.classList.add('hidden'));
        document.querySelectorAll('a[href="maintenance.html"]').forEach(link => link.classList.add('hidden'));
      }
    } catch (error) {
      console.error('Error applying role access:', error);
    }
  }

  // Mobile Menu Toggle
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }

  // Update Summary Cards
  async function updateSummary() {
    try {
      const [turnsResponse, expensesResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/turns`),
        fetch(`${API_BASE_URL}/expenses`),
      ]);

      const turns = await turnsResponse.json();
      const expenses = await expensesResponse.json();

      const totalIncome = turns.reduce((sum, turn) => sum + (Number(turn.incomeToMatara) || 0) + (Number(turn.incomeToGalle) || 0), 0);
      const totalFuel = expenses
        .filter(exp => exp.type === 'Fuel')
        .reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
      const totalExpenses = expenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
      const totalProfit = totalIncome - totalExpenses;

      const formatCurrency = (value) => `Rs. ${value.toLocaleString('en-LK', { minimumFractionDigits: 0 })}`;

      document.getElementById('totalIncome')?.textContent = formatCurrency(totalIncome);
      document.getElementById('totalExpenses')?.textContent = formatCurrency(totalExpenses);
      document.getElementById('totalFuel')?.textContent = formatCurrency(totalFuel);
      document.getElementById('totalProfit')?.textContent = formatCurrency(totalProfit);
      document.getElementById('reportIncome')?.textContent = formatCurrency(totalIncome);
      document.getElementById('reportExpenses')?.textContent = formatCurrency(totalExpenses);
      document.getElementById('reportProfit')?.textContent = formatCurrency(totalProfit);
    } catch (error) {
      console.error('Error updating summary:', error);
    }
  }

  // Update Recent Entries
  async function updateRecentEntries() {
    try {
      const [turnsResponse, expensesResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/turns`),
        fetch(`${API_BASE_URL}/expenses`),
      ]);

      const turns = await turnsResponse.json();
      const expenses = await expensesResponse.json();

      const tbody = document.querySelector('#recentEntries tbody');
      if (tbody) {
        tbody.innerHTML = '';
        const allEntries = [
          ...turns.map(turn => ({
            date: turn.date,
            type: 'Income',
            amount: (Number(turn.incomeToMatara) || 0) + (Number(turn.incomeToGalle) || 0),
            note: `Turn at ${turn.time}`,
          })),
          ...expenses.map(exp => ({
            date: exp.date,
            type: exp.type,
            amount: Number(exp.amount) || 0,
            note: exp.note || '',
          })),
        ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

        allEntries.forEach(entry => {
          const tr = document.createElement('tr');
          tr.className = 'border-b';
          tr.innerHTML = `
            <td class="py-2">${entry.date}</td>
            <td class="py-2">${entry.type}</td>
            <td class="py-2 ${entry.type === 'Income' ? 'text-green-600' : 'text-red-500'}">Rs. ${entry.amount.toLocaleString('en-LK')}</td>
            <td class="py-2">${entry.note}</td>
          `;
          tbody.appendChild(tr);
        });
      }
    } catch (error) {
      console.error('Error updating recent entries:', error);
    }
  }

  // Add Turn Form
  const addTurnForm = document.getElementById('addTurnForm');
  if (addTurnForm) {
    addTurnForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const turn = {
          date: document.getElementById('turnDate')?.value,
          time: document.getElementById('turnTime')?.value,
          incomeToMatara: Number(document.getElementById('incomeToMatara')?.value) || 0,
          incomeToGalle: Number(document.getElementById('incomeToGalle')?.value) || 0,
        };

        if (turn.date && turn.time) {
          const response = await fetch(`${API_BASE_URL}/turns`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(turn),
          });

          if (response.ok) {
            updateSummary();
            updateRecentEntries();
            addTurnForm.reset();
            alert('Turn added successfully!');
          } else {
            throw new Error('Failed to add turn');
          }
        } else {
          alert('Please fill in date and time.');
        }
      } catch (error) {
        console.error('Error adding turn:', error);
        alert('Failed to add turn. Please try again.');
      }
    });
  }

  // Add Expense Form
  const addExpenseForm = document.getElementById('addExpenseForm');
  if (addExpenseForm) {
    addExpenseForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const expense = {
          date: document.getElementById('expenseDate')?.value,
          type: document.getElementById('expenseType')?.value,
          amount: Number(document.getElementById('expenseAmount')?.value) || 0,
          note: document.getElementById('expenseNote')?.value || '',
        };

        if (expense.date && expense.amount > 0 && expense.type) {
          const response = await fetch(`${API_BASE_URL}/expenses`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(expense),
          });

          if (response.ok) {
            updateSummary();
            updateRecentEntries();
            addExpenseForm.reset();
            alert('Expense added successfully!');
          } else {
            throw new Error('Failed to add expense');
          }
        } else {
          alert('Please fill all required fields with valid data.');
        }
      } catch (error) {
        console.error('Error adding expense:', error);
        alert('Failed to add expense. Please try again.');
      }
    });
  }

  // Add Maintenance Task
  const addMaintenanceForm = document.getElementById('addMaintenanceForm');
  if (addMaintenanceForm) {
    addMaintenanceForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const task = {
          date: document.getElementById('maintenanceDate')?.value,
          description: document.getElementById('maintenanceDescription')?.value,
          status: document.getElementById('maintenanceStatus')?.value,
        };

        if (task.date && task.description) {
          const response = await fetch(`${API_BASE_URL}/maintenance`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(task),
          });

          if (response.ok) {
            updateMaintenanceTimeline();
            addMaintenanceForm.reset();
            alert('Maintenance task added successfully!');
          } else {
            throw new Error('Failed to add maintenance task');
          }
        } else {
          alert('Please fill all required fields.');
        }
      } catch (error) {
        console.error('Error adding maintenance task:', error);
        alert('Failed to add maintenance task. Please try again.');
      }
    });
  }

  // Update Maintenance Timeline
  async function updateMaintenanceTimeline() {
    try {
      const response = await fetch(`${API_BASE_URL}/maintenance`);
      const tasks = await response.json();

      const timeline = document.getElementById('maintenanceTimeline');
      if (timeline) {
        timeline.innerHTML = '';
        tasks.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(task => {
          const div = document.createElement('div');
          div.className = 'border-l-4 border-blue-500 pl-4 mb-4';
          div.innerHTML = `
            <div class="text-sm text-gray-500">${task.date}</div>
            <div class="font-semibold">${task.description}</div>
            <div class="text-sm ${task.status === 'Completed' ? 'text-green-600' : 'text-yellow-600'}">${task.status}</div>
          `;
          timeline.appendChild(div);
        });
      }
    } catch (error) {
      console.error('Error updating maintenance timeline:', error);
    }
  }

  // Initialize
  applyRoleAccess();
  updateSummary();
  updateRecentEntries();
  updateMaintenanceTimeline();
});