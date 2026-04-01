const STORAGE_KEY = "finance-dashboard-state-v1";
const THEME_KEY = "finance-dashboard-theme";

const seedTransactions = [
  { id: crypto.randomUUID(), date: "2026-03-28", amount: 5200, category: "Salary", type: "income", note: "Monthly payroll" },
  { id: crypto.randomUUID(), date: "2026-03-24", amount: 1450, category: "Freelance", type: "income", note: "Design revision work" },
  { id: crypto.randomUUID(), date: "2026-03-23", amount: 680, category: "Groceries", type: "expense", note: "Weekly essentials" },
  { id: crypto.randomUUID(), date: "2026-03-21", amount: 240, category: "Transport", type: "expense", note: "Metro recharge" },
  { id: crypto.randomUUID(), date: "2026-03-19", amount: 980, category: "Dining", type: "expense", note: "Team dinner" },
  { id: crypto.randomUUID(), date: "2026-02-27", amount: 5200, category: "Salary", type: "income", note: "Monthly payroll" },
  { id: crypto.randomUUID(), date: "2026-02-20", amount: 760, category: "Utilities", type: "expense", note: "Electricity and internet" },
  { id: crypto.randomUUID(), date: "2026-02-16", amount: 1200, category: "Shopping", type: "expense", note: "Wardrobe refresh" },
  { id: crypto.randomUUID(), date: "2026-02-12", amount: 350, category: "Health", type: "expense", note: "Pharmacy order" },
  { id: crypto.randomUUID(), date: "2026-01-29", amount: 5200, category: "Salary", type: "income", note: "Monthly payroll" },
  { id: crypto.randomUUID(), date: "2026-01-18", amount: 890, category: "Travel", type: "expense", note: "Weekend train tickets" },
  { id: crypto.randomUUID(), date: "2026-01-11", amount: 430, category: "Entertainment", type: "expense", note: "Streaming and movies" }
];

const state = loadState();

const elements = {
  roleSelect: document.querySelector("#roleSelect"),
  themeToggle: document.querySelector("#themeToggle"),
  totalBalance: document.querySelector("#totalBalance"),
  totalIncome: document.querySelector("#totalIncome"),
  totalExpense: document.querySelector("#totalExpense"),
  balanceDelta: document.querySelector("#balanceDelta"),
  expenseRatio: document.querySelector("#expenseRatio"),
  heroSummary: document.querySelector("#heroSummary"),
  trendChart: document.querySelector("#trendChart"),
  categoryChart: document.querySelector("#categoryChart"),
  insightsList: document.querySelector("#insightsList"),
  searchInput: document.querySelector("#searchInput"),
  typeFilter: document.querySelector("#typeFilter"),
  categoryFilter: document.querySelector("#categoryFilter"),
  sortSelect: document.querySelector("#sortSelect"),
  adminPanel: document.querySelector("#adminPanel"),
  actionsHeader: document.querySelector("#actionsHeader"),
  transactionTableBody: document.querySelector("#transactionTableBody"),
  transactionState: document.querySelector("#transactionState"),
  transactionForm: document.querySelector("#transactionForm"),
  formTitle: document.querySelector("#formTitle"),
  formDate: document.querySelector("#formDate"),
  formAmount: document.querySelector("#formAmount"),
  formCategory: document.querySelector("#formCategory"),
  formType: document.querySelector("#formType"),
  formNote: document.querySelector("#formNote"),
  submitButton: document.querySelector("#submitButton"),
  cancelEditButton: document.querySelector("#cancelEditButton")
};

initializeTheme();
bindEvents();
render();
resetForm();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved?.transactions?.length) {
      return {
        transactions: saved.transactions,
        filters: {
          search: saved.filters?.search || "",
          type: saved.filters?.type || "all",
          category: saved.filters?.category || "all",
          sort: saved.filters?.sort || "date-desc"
        },
        selectedRole: saved.selectedRole || "viewer",
        editingId: null
      };
    }
  } catch (error) {
    console.warn("Unable to parse saved state.", error);
  }

  return {
    transactions: seedTransactions,
    filters: {
      search: "",
      type: "all",
      category: "all",
      sort: "date-desc"
    },
    selectedRole: "viewer",
    editingId: null
  };
}

function persistState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      transactions: state.transactions,
      filters: state.filters,
      selectedRole: state.selectedRole
    })
  );
}

function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
  }
}

function bindEvents() {
  elements.roleSelect.value = state.selectedRole;
  elements.searchInput.value = state.filters.search;
  elements.typeFilter.value = state.filters.type;
  elements.sortSelect.value = state.filters.sort;

  elements.roleSelect.addEventListener("change", (event) => {
    state.selectedRole = event.target.value;
    if (state.selectedRole !== "admin") {
      resetForm();
    }
    persistState();
    render();
  });

  elements.themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    localStorage.setItem(THEME_KEY, document.body.classList.contains("dark") ? "dark" : "light");
    renderCharts();
  });

  elements.searchInput.addEventListener("input", (event) => {
    state.filters.search = event.target.value;
    persistState();
    renderTransactions();
  });

  elements.typeFilter.addEventListener("change", (event) => {
    state.filters.type = event.target.value;
    persistState();
    render();
  });

  elements.categoryFilter.addEventListener("change", (event) => {
    state.filters.category = event.target.value;
    persistState();
    renderTransactions();
  });

  elements.sortSelect.addEventListener("change", (event) => {
    state.filters.sort = event.target.value;
    persistState();
    renderTransactions();
  });

  elements.transactionForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const payload = {
      id: state.editingId || crypto.randomUUID(),
      date: elements.formDate.value,
      amount: Number(elements.formAmount.value),
      category: elements.formCategory.value.trim(),
      type: elements.formType.value,
      note: elements.formNote.value.trim()
    };

    if (!payload.date || !payload.amount || !payload.category) {
      return;
    }

    const transactionIndex = state.transactions.findIndex((transaction) => transaction.id === payload.id);

    if (transactionIndex >= 0) {
      state.transactions[transactionIndex] = payload;
    } else {
      state.transactions.unshift(payload);
    }

    persistState();
    resetForm();
    render();
  });

  elements.cancelEditButton.addEventListener("click", () => {
    resetForm();
    render();
  });
}

function render() {
  renderSummary();
  renderCategoryFilter();
  renderCharts();
  renderInsights();
  renderTransactions();
  renderRoleUI();
}

function renderSummary() {
  const metrics = getMetrics(state.transactions);
  const previousMonth = getMonthComparison(state.transactions);
  const balanceDelta = previousMonth.currentNet - previousMonth.previousNet;

  elements.totalBalance.textContent = formatCurrency(metrics.balance);
  elements.totalIncome.textContent = formatCurrency(metrics.income);
  elements.totalExpense.textContent = formatCurrency(metrics.expense);
  elements.balanceDelta.textContent =
    previousMonth.previousLabel === null
      ? "No previous month to compare"
      : `${balanceDelta >= 0 ? "+" : ""}${formatCurrency(balanceDelta)} vs last month`;
  elements.expenseRatio.textContent = `${metrics.income === 0 ? 0 : Math.round((metrics.expense / metrics.income) * 100)}% of income spent`;
  elements.heroSummary.textContent = `You have ${formatCurrency(metrics.balance)} remaining after recording ${state.transactions.length} transactions. ${getTopInsightText()}`;
}

function renderRoleUI() {
  const isAdmin = state.selectedRole === "admin";
  elements.adminPanel.classList.toggle("hidden", !isAdmin);
  elements.actionsHeader.classList.toggle("hidden", !isAdmin);
}

function renderCategoryFilter() {
  const categories = [...new Set(state.transactions.map((transaction) => transaction.category))].sort();
  const currentValue = state.filters.category;

  elements.categoryFilter.innerHTML = ['<option value="all">All</option>', ...categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`)].join("");
  elements.categoryFilter.value = categories.includes(currentValue) || currentValue === "all" ? currentValue : "all";
  state.filters.category = elements.categoryFilter.value;
}

function renderCharts() {
  renderTrendChart();
  renderCategoryChart();
}

function renderTrendChart() {
  const monthlyData = getMonthlySeries(state.transactions);
  if (!monthlyData.length) {
    elements.trendChart.innerHTML = '<div class="empty-state">No transaction history available yet.</div>';
    return;
  }

  const width = 640;
  const height = 260;
  const padding = 36;
  const values = monthlyData.flatMap((item) => [item.income, item.expense, item.balance]);
  const maxValue = Math.max(...values, 1);

  const x = (index) => padding + (index * (width - padding * 2)) / Math.max(monthlyData.length - 1, 1);
  const y = (value) => height - padding - (value / maxValue) * (height - padding * 2);

  const createPath = (key) =>
    monthlyData
      .map((item, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(item[key])}`)
      .join(" ");

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((step) => {
      const yPos = height - padding - step * (height - padding * 2);
      const value = Math.round(step * maxValue);
      return `
        <line class="grid-line" x1="${padding}" y1="${yPos}" x2="${width - padding}" y2="${yPos}" />
        <text x="4" y="${yPos + 4}" font-size="11">${formatCompactCurrency(value)}</text>
      `;
    })
    .join("");

  const labels = monthlyData
    .map(
      (item, index) => `
        <text x="${x(index)}" y="${height - 8}" text-anchor="middle" font-size="11">${item.label}</text>
        <circle class="point" cx="${x(index)}" cy="${y(item.balance)}" r="4" fill="var(--accent)" />
      `
    )
    .join("");

  elements.trendChart.innerHTML = `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Balance trend chart">
      ${gridLines}
      <line class="axis" x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" />
      <path class="line-income" d="${createPath("income")}" />
      <path class="line-expense" d="${createPath("expense")}" />
      <path class="line-balance" d="${createPath("balance")}" />
      ${labels}
      <text x="${width - 180}" y="22" font-size="12">Income</text>
      <line class="line-income" x1="${width - 230}" y1="18" x2="${width - 190}" y2="18" />
      <text x="${width - 180}" y="42" font-size="12">Expense</text>
      <line class="line-expense" x1="${width - 230}" y1="38" x2="${width - 190}" y2="38" />
      <text x="${width - 180}" y="62" font-size="12">Net balance</text>
      <line class="line-balance" x1="${width - 230}" y1="58" x2="${width - 190}" y2="58" />
    </svg>
  `;
}

function renderCategoryChart() {
  const expenseByCategory = aggregateExpensesByCategory(state.transactions);
  if (!expenseByCategory.length) {
    elements.categoryChart.innerHTML = '<div class="empty-state">No expenses to categorize yet.</div>';
    return;
  }

  const palette = ["#D0893A", "#1F9D74", "#D6634F", "#4E7FFF", "#9B6EF3", "#E1B63F", "#2E6375"];
  const total = expenseByCategory.reduce((sum, item) => sum + item.amount, 0);
  let currentOffset = 0;

  const slices = expenseByCategory
    .map((item, index) => {
      const size = item.amount / total;
      const dashArray = `${size * 100} ${100 - size * 100}`;
      const dashOffset = 25 - currentOffset;
      currentOffset += size * 100;
      return `<circle cx="50" cy="50" r="34" fill="none" stroke="${palette[index % palette.length]}" stroke-width="12" stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset}"></circle>`;
    })
    .join("");

  const legend = expenseByCategory
    .map((item, index) => {
      const percentage = ((item.amount / total) * 100).toFixed(1);
      return `
        <div class="legend-item">
          <div class="legend-meta">
            <span class="swatch" style="background:${palette[index % palette.length]}"></span>
            <div>
              <strong>${escapeHtml(item.category)}</strong>
              <div>${percentage}% of spend</div>
            </div>
          </div>
          <strong>${formatCurrency(item.amount)}</strong>
        </div>
      `;
    })
    .join("");

  elements.categoryChart.innerHTML = `
    <svg class="donut-svg" viewBox="0 0 120 120" role="img" aria-label="Spending breakdown chart">
      <circle cx="50" cy="50" r="34" fill="none" stroke="var(--line)" stroke-width="12"></circle>
      <g transform="rotate(-90 50 50)">${slices}</g>
      <text x="50" y="48" text-anchor="middle" font-size="9">Expenses</text>
      <text x="50" y="63" text-anchor="middle" font-size="11" font-weight="800">${formatCompactCurrency(total)}</text>
    </svg>
    <div class="legend">${legend}</div>
  `;
}

function renderInsights() {
  const insights = buildInsights(state.transactions);
  elements.insightsList.innerHTML = insights
    .map(
      (insight) => `
        <article class="insight-item">
          <h4>${escapeHtml(insight.title)}</h4>
          <p>${escapeHtml(insight.description)}</p>
        </article>
      `
    )
    .join("");
}

function renderTransactions() {
  const rows = getFilteredTransactions();
  const isAdmin = state.selectedRole === "admin";

  elements.transactionTableBody.innerHTML = rows
    .map(
      (transaction) => `
        <tr>
          <td>${formatDate(transaction.date)}</td>
          <td>${escapeHtml(transaction.category)}</td>
          <td><span class="type-pill type-${transaction.type}">${transaction.type}</span></td>
          <td class="amount-cell ${transaction.type === "income" ? "amount-income" : "amount-expense"}">
            ${transaction.type === "income" ? "+" : "-"}${formatCurrency(transaction.amount)}
          </td>
          <td>${escapeHtml(transaction.note || "No note")}</td>
          ${
            isAdmin
              ? `<td>
                  <div class="row-actions">
                    <button type="button" class="mini-button" data-action="edit" data-id="${transaction.id}">Edit</button>
                  </div>
                </td>`
              : ""
          }
        </tr>
      `
    )
    .join("");

  elements.transactionState.classList.toggle("hidden", rows.length !== 0);
  elements.transactionState.textContent =
    rows.length === 0
      ? "No transactions match the current filters. Try changing search, type, or category."
      : "";

  if (isAdmin) {
    elements.transactionTableBody.querySelectorAll('[data-action="edit"]').forEach((button) => {
      button.addEventListener("click", () => startEdit(button.dataset.id));
    });
  }
}

function startEdit(id) {
  const transaction = state.transactions.find((item) => item.id === id);
  if (!transaction) {
    return;
  }

  state.editingId = id;
  elements.formTitle.textContent = "Edit Transaction";
  elements.submitButton.textContent = "Update transaction";
  elements.cancelEditButton.classList.remove("hidden");
  elements.formDate.value = transaction.date;
  elements.formAmount.value = transaction.amount;
  elements.formCategory.value = transaction.category;
  elements.formType.value = transaction.type;
  elements.formNote.value = transaction.note || "";
  elements.adminPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetForm() {
  state.editingId = null;
  elements.formTitle.textContent = "Add Transaction";
  elements.submitButton.textContent = "Save transaction";
  elements.cancelEditButton.classList.add("hidden");
  elements.transactionForm.reset();
  elements.formType.value = "expense";
  elements.formDate.value = new Date().toISOString().slice(0, 10);
}

function getMetrics(transactions) {
  return transactions.reduce(
    (accumulator, transaction) => {
      if (transaction.type === "income") {
        accumulator.income += transaction.amount;
      } else {
        accumulator.expense += transaction.amount;
      }
      accumulator.balance = accumulator.income - accumulator.expense;
      return accumulator;
    },
    { income: 0, expense: 0, balance: 0 }
  );
}

function getFilteredTransactions() {
  const searchValue = state.filters.search.trim().toLowerCase();

  return [...state.transactions]
    .filter((transaction) => {
      const matchesSearch =
        !searchValue ||
        transaction.category.toLowerCase().includes(searchValue) ||
        (transaction.note || "").toLowerCase().includes(searchValue);
      const matchesType = state.filters.type === "all" || transaction.type === state.filters.type;
      const matchesCategory = state.filters.category === "all" || transaction.category === state.filters.category;
      return matchesSearch && matchesType && matchesCategory;
    })
    .sort((left, right) => {
      switch (state.filters.sort) {
        case "date-asc":
          return left.date.localeCompare(right.date);
        case "amount-desc":
          return right.amount - left.amount;
        case "amount-asc":
          return left.amount - right.amount;
        case "date-desc":
        default:
          return right.date.localeCompare(left.date);
      }
    });
}

function getMonthlySeries(transactions) {
  if (!transactions.length) {
    return [];
  }

  const grouped = new Map();

  transactions.forEach((transaction) => {
    const monthKey = transaction.date.slice(0, 7);
    const entry = grouped.get(monthKey) || { income: 0, expense: 0 };
    entry[transaction.type] += transaction.amount;
    grouped.set(monthKey, entry);
  });

  return [...grouped.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([monthKey, values]) => ({
      label: formatMonth(monthKey),
      income: values.income,
      expense: values.expense,
      balance: values.income - values.expense
    }));
}

function aggregateExpensesByCategory(transactions) {
  const grouped = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((accumulator, transaction) => {
      accumulator.set(transaction.category, (accumulator.get(transaction.category) || 0) + transaction.amount);
      return accumulator;
    }, new Map());

  return [...grouped.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((left, right) => right.amount - left.amount)
    .slice(0, 6);
}

function buildInsights(transactions) {
  if (!transactions.length) {
    return [
      {
        title: "No data yet",
        description: "Add transactions to unlock spending comparisons, trend lines, and category insights."
      }
    ];
  }

  const expenses = aggregateExpensesByCategory(transactions);
  const topExpense = expenses[0];
  const comparison = getMonthComparison(transactions);
  const recentTransactions = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const recentExpenseTotal = recentTransactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + item.amount, 0);

  return [
    {
      title: "Highest spending category",
      description: topExpense
        ? `${topExpense.category} leads with ${formatCurrency(topExpense.amount)} in recorded expenses.`
        : "No expense records are available yet."
    },
    {
      title: "Monthly comparison",
      description:
        comparison.previousLabel === null
          ? `This month shows a net ${formatCurrency(comparison.currentNet)} with no earlier month to compare.`
          : `${comparison.currentLabel} is ${comparison.currentNet >= comparison.previousNet ? "ahead of" : "behind"} ${comparison.previousLabel} by ${formatCurrency(Math.abs(comparison.currentNet - comparison.previousNet))}.`
    },
    {
      title: "Recent activity observation",
      description: `The latest 5 transactions include ${formatCurrency(recentExpenseTotal)} in expenses, which helps explain your short-term balance swings.`
    }
  ];
}

function getMonthComparison(transactions) {
  const monthlySeries = getMonthlySeries(transactions);
  const current = monthlySeries[monthlySeries.length - 1] || { label: "Current month", balance: 0 };
  const previous = monthlySeries[monthlySeries.length - 2] || null;
  return {
    currentLabel: current.label,
    currentNet: current.balance,
    previousLabel: previous?.label || null,
    previousNet: previous?.balance || 0
  };
}

function getTopInsightText() {
  const topExpense = aggregateExpensesByCategory(state.transactions)[0];
  if (!topExpense) {
    return "Start by adding an expense to unlock richer insights.";
  }
  return `${topExpense.category} is currently your biggest expense category at ${formatCurrency(topExpense.amount)}.`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function formatCompactCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(value);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(new Date(value));
}

function formatMonth(value) {
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "2-digit"
  }).format(new Date(`${value}-01`));
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
