// ===== Categories =====
const INCOME_CATEGORIES = [
    { name: 'Salary', icon: 'S' },
    { name: 'Freelance', icon: 'F' },
    { name: 'Investment', icon: 'I' },
    { name: 'Gift', icon: 'G' },
    { name: 'Refund', icon: 'R' },
    { name: 'Other Income', icon: 'O' },
];

const EXPENSE_CATEGORIES = [
    { name: 'Food & Dining', icon: 'F' },
    { name: 'Groceries', icon: 'G' },
    { name: 'Transport', icon: 'T' },
    { name: 'Housing', icon: 'H' },
    { name: 'Utilities', icon: 'U' },
    { name: 'Entertainment', icon: 'E' },
    { name: 'Shopping', icon: 'S' },
    { name: 'Health', icon: 'H' },
    { name: 'Education', icon: 'E' },
    { name: 'Subscriptions', icon: 'S' },
    { name: 'Travel', icon: 'T' },
    { name: 'Personal Care', icon: 'P' },
    { name: 'Insurance', icon: 'I' },
    { name: 'Credit Card', icon: 'C' },
    { name: 'Savings', icon: 'S' },
    { name: 'Other Expense', icon: 'O' },
];

// ===== 50/30/20 Rule Buckets =====
const BUDGET_BUCKETS = {
    needs: {
        label: 'Needs',
        percent: 50,
        color: '#DC2626',       // red
        colorLight: '#FEF2F2',
        colorDark: '#B91C1C',
        categories: ['Groceries', 'Transport', 'Housing', 'Utilities', 'Health', 'Insurance', 'Credit Card'],
        description: 'Essential bills & survival costs',
    },
    wants: {
        label: 'Wants',
        percent: 30,
        color: '#2563EB',       // blue
        colorLight: '#EFF6FF',
        colorDark: '#1D4ED8',
        categories: ['Food & Dining', 'Entertainment', 'Shopping', 'Subscriptions', 'Travel', 'Personal Care', 'Education'],
        description: 'Non-essential & lifestyle spending',
    },
    savings: {
        label: 'Savings',
        percent: 20,
        color: '#059669',       // green
        colorLight: '#ECFDF5',
        colorDark: '#047857',
        categories: ['Savings', 'Other Expense'],
        description: 'Savings, investments & extra debt payments',
    },
};

function getBucketForCategory(categoryName) {
    for (const [key, bucket] of Object.entries(BUDGET_BUCKETS)) {
        if (bucket.categories.includes(categoryName)) return key;
    }
    return 'wants'; // default fallback
}

function getBucketColor(categoryName) {
    const key = getBucketForCategory(categoryName);
    return BUDGET_BUCKETS[key].color;
}

const CHART_COLORS = [
    '#6366F1', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#EC4899', '#06B6D4', '#F97316', '#14B8A6', '#A78BFA',
    '#D946EF', '#0EA5E9', '#84CC16', '#E11D48', '#A855F7',
];

// ===== Dark Mode =====
function initDarkMode() {
    const saved = localStorage.getItem('mf_darkmode');
    if (saved === 'true') {
        document.body.classList.add('dark');
    }
}

function toggleDarkMode() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('mf_darkmode', isDark);
    showToast(isDark ? 'Dark mode on' : 'Light mode on');
}

// ===== Data Store =====
function getTransactions() {
    return JSON.parse(localStorage.getItem('mf_transactions') || '[]');
}

function saveTransactions(txs) {
    localStorage.setItem('mf_transactions', JSON.stringify(txs));
}

function getBudgets() {
    return JSON.parse(localStorage.getItem('mf_budgets') || '[]');
}

function saveBudgets(budgets) {
    localStorage.setItem('mf_budgets', JSON.stringify(budgets));
}

function getRecurring() {
    return JSON.parse(localStorage.getItem('mf_recurring') || '[]');
}

function saveRecurringList(list) {
    localStorage.setItem('mf_recurring', JSON.stringify(list));
}

// ===== Utility =====
function formatCurrency(amount) {
    return '$' + Math.abs(amount).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function getCategoryIcon(name) {
    const all = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
    const found = all.find(c => c.name === name);
    return found ? found.icon : '?';
}

function getTodayString() {
    const d = new Date();
    return d.toISOString().split('T')[0];
}

function formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

// ===== Balance & Summary =====
function updateSummary() {
    const txs = getTransactions();
    let totalIncome = 0;
    let totalExpenses = 0;

    txs.forEach(tx => {
        if (tx.type === 'income') totalIncome += tx.amount;
        else totalExpenses += tx.amount;
    });

    const balance = totalIncome - totalExpenses;

    document.getElementById('balance').textContent = formatCurrency(balance);
    document.getElementById('total-income').textContent = formatCurrency(totalIncome);
    document.getElementById('total-expenses').textContent = formatCurrency(totalExpenses);

    const balEl = document.getElementById('balance');
    if (balance < 0) {
        balEl.classList.add('negative');
    } else {
        balEl.classList.remove('negative');
    }

    render503020(totalIncome, txs);
}

// ===== 50/30/20 Rule Rendering =====
function render503020(totalIncome, txs) {
    const container = document.getElementById('rule-503020');
    if (!container) return;

    if (totalIncome === 0) {
        container.innerHTML = `
            <div class="rule-empty">
                <p>Add income to see your 50/30/20 breakdown</p>
            </div>
        `;
        return;
    }

    // Calculate spending per bucket
    const expenseTxs = txs.filter(t => t.type === 'expense');
    const bucketSpending = { needs: 0, wants: 0, savings: 0 };
    expenseTxs.forEach(tx => {
        const bucket = getBucketForCategory(tx.category);
        bucketSpending[bucket] += tx.amount;
    });

    const bucketKeys = ['needs', 'wants', 'savings'];

    const cards = bucketKeys.map(key => {
        const bucket = BUDGET_BUCKETS[key];
        const target = totalIncome * (bucket.percent / 100);
        const spent = bucketSpending[key];
        const percent = Math.min((spent / target) * 100, 100);
        const remaining = target - spent;
        const overUnder = remaining >= 0
            ? `${formatCurrency(remaining)} left`
            : `${formatCurrency(Math.abs(remaining))} over`;

        let status, statusClass;
        if (spent > target) {
            status = 'Over';
            statusClass = 'over';
        } else if (percent >= 75) {
            status = 'Close';
            statusClass = 'close';
        } else {
            status = 'Good';
            statusClass = 'good';
        }

        return `
            <div class="rule-card" style="--bucket-color: ${bucket.color}; --bucket-light: ${bucket.colorLight}; --bucket-dark: ${bucket.colorDark};">
                <div class="rule-card-header">
                    <div class="rule-card-title">
                        <span class="rule-card-dot" style="background: ${bucket.color}"></span>
                        <span class="rule-card-label">${bucket.label}</span>
                        <span class="rule-card-pct">${bucket.percent}%</span>
                    </div>
                    <span class="rule-card-status ${statusClass}">${status}</span>
                </div>
                <div class="rule-card-amounts">
                    <span class="rule-card-spent">${formatCurrency(spent)}</span>
                    <span class="rule-card-target">of ${formatCurrency(target)}</span>
                </div>
                <div class="rule-bar-bg">
                    <div class="rule-bar-fill" style="width: ${percent}%; background: ${bucket.color};"></div>
                </div>
                <div class="rule-card-footer">
                    <span class="rule-card-remaining">${overUnder}</span>
                    <span class="rule-card-desc" style="color: ${bucket.color};">${bucket.description}</span>
                </div>
                <div class="rule-card-categories">
                    ${bucket.categories.map(c => `<span class="rule-cat-tag">${c}</span>`).join('')}
                </div>
            </div>
        `;
    }).join('');

    // Build the stacked bar
    const totalSpent = bucketSpending.needs + bucketSpending.wants + bucketSpending.savings;
    const barSegments = bucketKeys.map(key => {
        const bucket = BUDGET_BUCKETS[key];
        const spent = bucketSpending[key];
        const widthPct = totalSpent > 0 ? (spent / totalIncome) * 100 : 0;
        return widthPct > 0
            ? `<div class="stacked-seg" style="width: ${widthPct}%; background: ${bucket.color};" title="${bucket.label}: ${formatCurrency(spent)}"></div>`
            : '';
    }).join('');

    // Ideal bar
    const idealBar = bucketKeys.map(key => {
        const bucket = BUDGET_BUCKETS[key];
        return `<div class="stacked-seg" style="width: ${bucket.percent}%; background: ${bucket.color}; opacity: 0.25;" title="Target: ${bucket.percent}%"></div>`;
    }).join('');

    container.innerHTML = `
        <div class="rule-comparison">
            <div class="rule-bar-row">
                <span class="rule-bar-label">Actual</span>
                <div class="stacked-bar">${barSegments}</div>
            </div>
            <div class="rule-bar-row">
                <span class="rule-bar-label">Target</span>
                <div class="stacked-bar">${idealBar}</div>
            </div>
        </div>
        <div class="rule-cards">${cards}</div>
    `;
}

// ===== Transaction Modal =====
function openModal(type, editId = null) {
    const modal = document.getElementById('transaction-modal');
    const titleEl = document.getElementById('modal-title');
    const typeEl = document.getElementById('tx-type');
    const editIdEl = document.getElementById('tx-edit-id');
    const categoryEl = document.getElementById('tx-category');
    const dateEl = document.getElementById('tx-date');
    const submitBtn = document.getElementById('modal-submit-btn');

    typeEl.value = type;
    editIdEl.value = editId || '';

    const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    categoryEl.innerHTML = cats.map(c => `<option value="${c.name}">${c.name}</option>`).join('');

    if (editId) {
        const tx = getTransactions().find(t => t.id === editId);
        if (tx) {
            titleEl.textContent = 'Edit Transaction';
            document.getElementById('tx-description').value = tx.description;
            document.getElementById('tx-amount').value = tx.amount;
            categoryEl.value = tx.category;
            dateEl.value = tx.date;
            submitBtn.querySelector('.btn-text').textContent = 'Update Transaction';
        }
    } else {
        titleEl.textContent = type === 'income' ? 'Add Income' : 'Add Expense';
        document.getElementById('transaction-form').reset();
        dateEl.value = getTodayString();
        submitBtn.querySelector('.btn-text').textContent = 'Save Transaction';
    }

    modal.classList.add('show');
}

function closeModal() {
    document.getElementById('transaction-modal').classList.remove('show');
}

function saveTransaction(e) {
    e.preventDefault();

    const type = document.getElementById('tx-type').value;
    const editId = document.getElementById('tx-edit-id').value;
    const description = document.getElementById('tx-description').value.trim();
    const amount = parseFloat(document.getElementById('tx-amount').value);
    const category = document.getElementById('tx-category').value;
    const date = document.getElementById('tx-date').value;

    if (!description || !amount || !category || !date) return;

    const txs = getTransactions();

    if (editId) {
        const idx = txs.findIndex(t => t.id === editId);
        if (idx !== -1) {
            txs[idx] = { ...txs[idx], description, amount, category, date };
        }
        showToast('Transaction updated');
    } else {
        txs.push({
            id: generateId(),
            type,
            description,
            amount,
            category,
            date,
            createdAt: new Date().toISOString(),
        });
        showToast('Transaction added');
    }

    saveTransactions(txs);
    closeModal();
    refreshAll();
}

function deleteTransaction(id) {
    const txs = getTransactions().filter(t => t.id !== id);
    saveTransactions(txs);
    showToast('Transaction deleted');
    refreshAll();
}

function editTransaction(id) {
    const tx = getTransactions().find(t => t.id === id);
    if (tx) openModal(tx.type, id);
}

// ===== Render Transactions =====
function renderTransactions() {
    const container = document.getElementById('transactions-list');
    const filterType = document.getElementById('filter-type').value;
    const filterCategory = document.getElementById('filter-category').value;

    let txs = getTransactions();

    txs.sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

    if (filterType !== 'all') {
        txs = txs.filter(t => t.type === filterType);
    }

    if (filterCategory !== 'all') {
        txs = txs.filter(t => t.category === filterCategory);
    }

    // Search filter
    const searchInput = document.getElementById('search-input');
    const searchClear = document.getElementById('search-clear');
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    if (searchClear) searchClear.style.display = query ? 'flex' : 'none';

    if (query) {
        txs = txs.filter(t =>
            t.description.toLowerCase().includes(query) ||
            t.category.toLowerCase().includes(query) ||
            t.date.includes(query) ||
            formatCurrency(t.amount).toLowerCase().includes(query)
        );
    }

    if (txs.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p class="empty-icon">—</p>
                <p>No transactions found</p>
                <p class="empty-hint">Try changing your filters or add a new transaction</p>
            </div>
        `;
        return;
    }

    container.innerHTML = txs.map(tx => {
        const bucketColor = tx.type === 'expense' ? getBucketColor(tx.category) : '';
        const bucketKey = tx.type === 'expense' ? getBucketForCategory(tx.category) : '';
        const bucketLabel = bucketKey ? BUDGET_BUCKETS[bucketKey].label : '';
        return `
        <div class="transaction-item">
            <div class="tx-icon ${tx.type}"${bucketColor ? ` style="border-left: 3px solid ${bucketColor};"` : ''}>
                ${getCategoryIcon(tx.category)}
            </div>
            <div class="tx-details">
                <div class="tx-description">${escapeHtml(tx.description)}</div>
                <div class="tx-meta">${tx.category}${bucketLabel ? ` <span class="tx-bucket-tag" style="color: ${bucketColor}; background: ${BUDGET_BUCKETS[bucketKey].colorLight};">${bucketLabel}</span>` : ''} · ${formatDate(tx.date)}</div>
            </div>
            <div class="tx-amount ${tx.type}">
                ${tx.type === 'income' ? '+' : '−'}${formatCurrency(tx.amount)}
            </div>
            <div class="tx-actions">
                <button class="tx-action-btn" onclick="editTransaction('${tx.id}')" title="Edit">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="tx-action-btn" onclick="deleteTransaction('${tx.id}')" title="Delete">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
            </div>
        </div>`;
    }).join('');
}

function clearSearch() {
    const input = document.getElementById('search-input');
    if (input) { input.value = ''; }
    renderTransactions();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function updateCategoryFilter() {
    const select = document.getElementById('filter-category');
    const txs = getTransactions();
    const categories = [...new Set(txs.map(t => t.category))].sort();

    const currentVal = select.value;
    select.innerHTML = '<option value="all">All Categories</option>' +
        categories.map(c => `<option value="${c}">${c}</option>`).join('');

    if (categories.includes(currentVal)) {
        select.value = currentVal;
    }
}

// ===== Budget Modal =====
function openBudgetModal() {
    const modal = document.getElementById('budget-modal');
    const categoryEl = document.getElementById('budget-category');

    const existingBudgets = getBudgets().map(b => b.category);
    const available = EXPENSE_CATEGORIES.filter(c => !existingBudgets.includes(c.name));

    if (available.length === 0) {
        showToast('All categories have budgets');
        return;
    }

    categoryEl.innerHTML = available.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
    document.getElementById('budget-form').reset();
    modal.classList.add('show');
}

function closeBudgetModal() {
    document.getElementById('budget-modal').classList.remove('show');
}

function saveBudget(e) {
    e.preventDefault();

    const category = document.getElementById('budget-category').value;
    const amount = parseFloat(document.getElementById('budget-amount').value);

    if (!category || !amount) return;

    const budgets = getBudgets();
    const existing = budgets.findIndex(b => b.category === category);

    if (existing !== -1) {
        budgets[existing].amount = amount;
    } else {
        budgets.push({ id: generateId(), category, amount });
    }

    saveBudgets(budgets);
    closeBudgetModal();
    showToast('Budget saved');
    renderBudgets();
}

function deleteBudget(id) {
    const budgets = getBudgets().filter(b => b.id !== id);
    saveBudgets(budgets);
    showToast('Budget removed');
    renderBudgets();
}

// ===== Render Budgets =====
function renderBudgets() {
    const container = document.getElementById('budgets-list');
    const budgets = getBudgets();

    if (budgets.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p class="empty-icon">—</p>
                <p>No budgets set yet</p>
                <p class="empty-hint">Set a budget to track your spending</p>
            </div>
        `;
        return;
    }

    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);
    const txs = getTransactions().filter(t =>
        t.type === 'expense' && t.date.startsWith(currentMonth)
    );

    container.innerHTML = budgets.map(budget => {
        const spent = txs
            .filter(t => t.category === budget.category)
            .reduce((sum, t) => sum + t.amount, 0);

        const percent = Math.min((spent / budget.amount) * 100, 100);
        const remaining = budget.amount - spent;

        let status, statusClass;
        if (percent >= 100) {
            status = 'Over budget';
            statusClass = 'danger';
        } else if (percent >= 75) {
            status = 'Almost there';
            statusClass = 'warning';
        } else {
            status = 'On track';
            statusClass = 'safe';
        }

        return `
            <div class="budget-item">
                <div class="budget-header">
                    <span class="budget-category">${budget.category}</span>
                    <span class="budget-amounts">${formatCurrency(spent)} / ${formatCurrency(budget.amount)}</span>
                </div>
                <div class="budget-bar-bg">
                    <div class="budget-bar-fill ${statusClass}" style="width: ${percent}%"></div>
                </div>
                <div class="budget-footer">
                    <span class="budget-status ${statusClass}">${status} · ${remaining >= 0 ? formatCurrency(remaining) + ' left' : formatCurrency(Math.abs(remaining)) + ' over'}</span>
                    <button class="budget-delete-btn" onclick="deleteBudget('${budget.id}')" title="Remove budget">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// ===== Mini Chart (Balance Row) =====
function renderMiniChart() {
    const container = document.getElementById('mini-category-chart');
    const txs = getTransactions().filter(t => t.type === 'expense');

    if (txs.length === 0) {
        container.innerHTML = '<div class="mini-chart-empty">No data yet</div>';
        return;
    }

    const categoryTotals = {};
    txs.forEach(tx => {
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
    });

    const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
    const total = sorted.reduce((sum, [, val]) => sum + val, 0);
    const top = sorted.slice(0, 5); // show top 5

    const size = 120;
    const cx = size / 2;
    const cy = size / 2;
    const radius = 42;
    const strokeWidth = 22;

    let currentAngle = -90;
    const paths = top.map(([cat, amount], i) => {
        const percent = amount / total;
        const angle = percent * 360;
        const startAngle = currentAngle;
        const endAngle = currentAngle + angle;
        currentAngle = endAngle;

        const startRad = (startAngle * Math.PI) / 180;
        const endRad = (endAngle * Math.PI) / 180;

        const x1 = cx + radius * Math.cos(startRad);
        const y1 = cy + radius * Math.sin(startRad);
        const x2 = cx + radius * Math.cos(endRad);
        const y2 = cy + radius * Math.sin(endRad);

        const largeArc = angle > 180 ? 1 : 0;
        const color = CHART_COLORS[i % CHART_COLORS.length];

        if (top.length === 1) {
            return `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" opacity="0.8" />`;
        }

        return `<path d="M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}" 
                      fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="butt" opacity="0.8" />`;
    });

    // If there are more categories beyond top 5, add an "Other" slice
    if (sorted.length > 5) {
        const otherAmount = sorted.slice(5).reduce((sum, [, val]) => sum + val, 0);
        const percent = otherAmount / total;
        const angle = percent * 360;
        const startAngle = currentAngle;
        const endAngle = currentAngle + angle;

        const startRad = (startAngle * Math.PI) / 180;
        const endRad = (endAngle * Math.PI) / 180;

        const x1 = cx + radius * Math.cos(startRad);
        const y1 = cy + radius * Math.sin(startRad);
        const x2 = cx + radius * Math.cos(endRad);
        const y2 = cy + radius * Math.sin(endRad);

        const largeArc = angle > 180 ? 1 : 0;

        paths.push(`<path d="M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}" 
                      fill="none" stroke="#D1D5DB" stroke-width="${strokeWidth}" stroke-linecap="butt" opacity="0.8" />`);
    }

    const svg = `
        <svg class="mini-donut-svg" viewBox="0 0 ${size} ${size}">
            ${paths.join('')}
            <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="#6B7280">${formatCurrency(total)}</text>
        </svg>
    `;

    const legend = top.map(([cat, amount], i) => {
        const color = CHART_COLORS[i % CHART_COLORS.length];
        const pct = ((amount / total) * 100).toFixed(0);
        return `
            <div class="mini-legend-item">
                <div class="mini-legend-left">
                    <span class="mini-legend-dot" style="background: ${color}"></span>
                    <span class="mini-legend-name">${cat}</span>
                </div>
                <span class="mini-legend-pct">${pct}%</span>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="mini-donut-wrapper">
            ${svg}
            <div class="mini-legend">${legend}</div>
        </div>
    `;
}

// ===== Charts =====
function renderCharts() {
    renderCategoryChart();
    renderMonthlyChart();
}

function renderCategoryChart() {
    const container = document.getElementById('category-chart');
    const txs = getTransactions().filter(t => t.type === 'expense');

    if (txs.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p class="empty-icon">—</p>
                <p>Add some expenses to see your chart</p>
            </div>
        `;
        return;
    }

    const categoryTotals = {};
    txs.forEach(tx => {
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
    });

    const sorted = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
    const total = sorted.reduce((sum, [, val]) => sum + val, 0);

    const size = 200;
    const cx = size / 2;
    const cy = size / 2;
    const radius = 70;
    const strokeWidth = 30;

    let currentAngle = -90;
    const paths = sorted.map(([cat, amount], i) => {
        const percent = amount / total;
        const angle = percent * 360;
        const startAngle = currentAngle;
        const endAngle = currentAngle + angle;
        currentAngle = endAngle;

        const startRad = (startAngle * Math.PI) / 180;
        const endRad = (endAngle * Math.PI) / 180;

        const x1 = cx + radius * Math.cos(startRad);
        const y1 = cy + radius * Math.sin(startRad);
        const x2 = cx + radius * Math.cos(endRad);
        const y2 = cy + radius * Math.sin(endRad);

        const largeArc = angle > 180 ? 1 : 0;
        const color = CHART_COLORS[i % CHART_COLORS.length];

        if (sorted.length === 1) {
            return `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" opacity="0.8" />`;
        }

        return `<path d="M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}" 
                      fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="butt" opacity="0.8" />`;
    });

    const svg = `
        <svg class="donut-svg" viewBox="0 0 ${size} ${size}">
            ${paths.join('')}
            <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="12" font-weight="600" fill="#6B7280">Total</text>
            <text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="11" font-weight="500" fill="#9CA3AF">${formatCurrency(total)}</text>
        </svg>
    `;

    const legend = sorted.map(([cat, amount], i) => {
        const color = CHART_COLORS[i % CHART_COLORS.length];
        const pct = ((amount / total) * 100).toFixed(1);
        return `
            <div class="legend-item">
                <span class="legend-dot" style="background: ${color}"></span>
                ${cat} (${pct}%)
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="donut-chart-wrapper">
            ${svg}
            <div class="donut-legend">${legend}</div>
        </div>
    `;
}

function renderMonthlyChart() {
    const container = document.getElementById('monthly-chart');
    const txs = getTransactions();

    if (txs.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p class="empty-icon">—</p>
                <p>Add transactions to see monthly trends</p>
            </div>
        `;
        return;
    }

    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push(d.toISOString().slice(0, 7));
    }

    const monthlyData = months.map(month => {
        const monthTxs = txs.filter(t => t.date.startsWith(month));
        const income = monthTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
        const expense = monthTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
        return { month, income, expense };
    });

    const maxVal = Math.max(...monthlyData.flatMap(d => [d.income, d.expense]), 1);

    const bars = monthlyData.map(d => {
        const label = new Date(d.month + '-01T00:00:00').toLocaleDateString('en-US', { month: 'short' });
        const incomeWidth = (d.income / maxVal) * 100;
        const expenseWidth = (d.expense / maxVal) * 100;

        return `
            <div class="bar-month">
                <span class="bar-label">${label}</span>
                <div class="bar-group">
                    <div class="bar income-bar" style="width: ${incomeWidth}%"></div>
                    <div class="bar expense-bar" style="width: ${expenseWidth}%"></div>
                </div>
                <span class="bar-values">
                    <span style="color: var(--income)">+${formatCurrency(d.income)}</span><br>
                    <span style="color: var(--expense)">−${formatCurrency(d.expense)}</span>
                </span>
            </div>
        `;
    }).join('');

    container.innerHTML = `<div class="bar-chart-wrapper">${bars}</div>`;
}

// ===== Export to CSV =====
function exportToCSV() {
    const txs = getTransactions();
    if (txs.length === 0) {
        showToast('No transactions to export');
        return;
    }

    const headers = ['Date', 'Type', 'Category', 'Description', 'Amount'];
    const rows = txs
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(tx => [
            tx.date,
            tx.type,
            tx.category,
            `"${tx.description.replace(/"/g, '""')}"`,
            tx.type === 'income' ? tx.amount.toFixed(2) : (-tx.amount).toFixed(2),
        ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    const today = getTodayString();
    a.download = `pocket-wallet-${today}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(`Exported ${txs.length} transactions`);
}

// ===== Recurring Transactions =====
function openRecurringModal() {
    const modal = document.getElementById('recurring-modal');
    document.getElementById('recurring-form').reset();
    document.getElementById('rec-type').value = 'income';
    setRecurringType('income');
    modal.classList.add('show');
}

function closeRecurringModal() {
    document.getElementById('recurring-modal').classList.remove('show');
}

function setRecurringType(type) {
    document.getElementById('rec-type').value = type;
    const incBtn = document.getElementById('rec-type-income');
    const expBtn = document.getElementById('rec-type-expense');

    incBtn.classList.toggle('active', type === 'income');
    expBtn.classList.toggle('active', type === 'expense');

    const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    document.getElementById('rec-category').innerHTML =
        cats.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
}

function saveRecurring(e) {
    e.preventDefault();

    const type = document.getElementById('rec-type').value;
    const description = document.getElementById('rec-description').value.trim();
    const amount = parseFloat(document.getElementById('rec-amount').value);
    const category = document.getElementById('rec-category').value;
    const frequency = document.getElementById('rec-frequency').value;

    if (!description || !amount || !category) return;

    const newId = generateId();
    const list = getRecurring();
    list.push({
        id: newId,
        type,
        description,
        amount,
        category,
        frequency,
        active: true,
        createdAt: new Date().toISOString(),
    });

    saveRecurringList(list);
    closeRecurringModal();

    // Immediately apply this recurring item for outstanding periods
    applyRecurringItem({
        id: newId, type, description, amount, category, frequency, active: true,
        createdAt: new Date().toISOString(),
    });

    showToast('Recurring transaction added');
    refreshAll();
}

function deleteRecurring(id) {
    const list = getRecurring().filter(r => r.id !== id);
    saveRecurringList(list);
    showToast('Recurring transaction removed');
    renderRecurring();
}

function toggleRecurringActive(id) {
    const list = getRecurring();
    const item = list.find(r => r.id === id);
    if (item) item.active = !item.active;
    saveRecurringList(list);
    renderRecurring();
}

function renderRecurring() {
    const container = document.getElementById('recurring-list');
    if (!container) return;
    const list = getRecurring();

    if (list.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p class="empty-icon">—</p>
                <p>No recurring transactions</p>
                <p class="empty-hint">Set up monthly bills or income to auto-add them</p>
            </div>
        `;
        return;
    }

    container.innerHTML = list.map(r => {
        const bucketColor = r.type === 'expense' ? getBucketColor(r.category) : '';
        const icon = getCategoryIcon(r.category);
        return `
            <div class="recurring-item ${r.active ? '' : 'inactive'}">
                <div class="tx-icon ${r.type}"${bucketColor ? ` style="border-left: 3px solid ${bucketColor};"` : ''}>
                    ${icon}
                </div>
                <div class="tx-details">
                    <div class="tx-description">${escapeHtml(r.description)}</div>
                    <div class="tx-meta">${r.category} · ${formatFrequency(r.frequency || 'monthly')} · ${r.active ? 'Active' : 'Paused'}</div>
                </div>
                <div class="tx-amount ${r.type}">
                    ${r.type === 'income' ? '+' : '−'}${formatCurrency(r.amount)}
                </div>
                <div class="tx-actions" style="opacity:1;">
                    <button class="tx-action-btn" onclick="toggleRecurringActive('${r.id}')" title="${r.active ? 'Pause' : 'Resume'}">
                        ${r.active
                            ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
                            : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>'
                        }
                    </button>
                    <button class="tx-action-btn" onclick="deleteRecurring('${r.id}')" title="Delete">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// ===== Frequency Helpers =====
function formatFrequency(freq) {
    switch (freq) {
        case 'weekly': return 'Weekly';
        case 'biweekly': return 'Bi-weekly';
        case 'monthly': return 'Monthly';
        default: return 'Monthly';
    }
}

// Get all period keys that should have been applied between creation and now
function getRecurringPeriodKeys(item) {
    const freq = item.frequency || 'monthly';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const created = new Date(item.createdAt || now.toISOString());
    const keys = [];

    if (freq === 'monthly') {
        // One entry per month from creation month to current month
        const start = new Date(created.getFullYear(), created.getMonth(), 1);
        const end = new Date(today.getFullYear(), today.getMonth(), 1);
        const d = new Date(start);
        while (d <= end) {
            const dateStr = d.toISOString().slice(0, 10);
            keys.push({ key: `${item.id}_${d.toISOString().slice(0, 7)}`, date: dateStr });
            d.setMonth(d.getMonth() + 1);
        }
    } else if (freq === 'weekly' || freq === 'biweekly') {
        const intervalDays = freq === 'weekly' ? 7 : 14;
        // Start from the Monday of creation week
        const createdDay = new Date(created.getFullYear(), created.getMonth(), created.getDate());
        const dayOfWeek = createdDay.getDay();
        const startMonday = new Date(createdDay);
        startMonday.setDate(startMonday.getDate() - ((dayOfWeek + 6) % 7)); // back to Monday

        const d = new Date(startMonday);
        while (d <= today) {
            const dateStr = d.toISOString().slice(0, 10);
            const weekKey = `${item.id}_${dateStr}`;
            keys.push({ key: weekKey, date: dateStr });
            d.setDate(d.getDate() + intervalDays);
        }
    }

    return keys;
}

// Apply a single recurring item for all outstanding periods
function applyRecurringItem(item) {
    if (!item.active) return 0;

    const appliedKey = 'mf_recurring_applied';
    const applied = JSON.parse(localStorage.getItem(appliedKey) || '{}');
    const periods = getRecurringPeriodKeys(item);

    let txs = getTransactions();
    let added = 0;

    periods.forEach(({ key, date }) => {
        if (applied[key]) return;

        txs.push({
            id: generateId(),
            type: item.type,
            description: `${item.description} (recurring)`,
            amount: item.amount,
            category: item.category,
            date,
            createdAt: new Date().toISOString(),
            recurringId: item.id,
        });

        applied[key] = true;
        added++;
    });

    if (added > 0) {
        saveTransactions(txs);
        localStorage.setItem(appliedKey, JSON.stringify(applied));
    }

    return added;
}

// Auto-apply all active recurring transactions on page load
function applyRecurring() {
    const list = getRecurring().filter(r => r.active);
    if (list.length === 0) return;

    let totalAdded = 0;
    list.forEach(r => {
        totalAdded += applyRecurringItem(r);
    });

    if (totalAdded > 0) {
        showToast(`Added ${totalAdded} recurring transaction${totalAdded > 1 ? 's' : ''}`);
    }
}

// ===== Tab Switching =====
function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));

    document.querySelector(`.tab[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`tab-${tabName}`).classList.add('active');

    if (tabName === 'charts') renderCharts();
    if (tabName === 'budgets') renderBudgets();
    if (tabName === 'transactions') renderTransactions();
    if (tabName === 'recurring') renderRecurring();
}

// ===== Clear Data =====
function confirmClearData() {
    document.getElementById('confirm-modal').classList.add('show');
}

function closeConfirmModal() {
    document.getElementById('confirm-modal').classList.remove('show');
}

function clearAllData() {
    localStorage.removeItem('mf_transactions');
    localStorage.removeItem('mf_budgets');
    localStorage.removeItem('mf_recurring');
    localStorage.removeItem('mf_recurring_applied');
    closeConfirmModal();
    showToast('All data cleared');
    refreshAll();
}

// ===== Refresh Everything =====
function refreshAll() {
    updateSummary();
    updateCategoryFilter();
    renderTransactions();
    renderBudgets();
    renderRecurring();
    renderCharts();
    renderMiniChart();
}

// ===== Close modals on overlay click =====
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            overlay.classList.remove('show');
        }
    });
});

// ===== Keyboard: Escape closes modals =====
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.show').forEach(m => m.classList.remove('show'));
    }
});

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
    initDarkMode();
    applyRecurring();
    refreshAll();
});
