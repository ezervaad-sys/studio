import { Transaction } from './types';
import { format, startOfMonth, endOfMonth, isSameMonth, getMonth, isEven } from 'date-fns';

export function generateProjectedIncomes(year: number): Transaction[] {
  const projections: Transaction[] = [];
  
  for (let month = 0; month < 12; month++) {
    const date = new Date(year, month, 1).toISOString();
    
    // Gardening Aid - Monthly
    projections.push({
      id: `proj-gardening-${month}`,
      date,
      amount: 13625,
      description: 'עזרה בגינון',
      type: 'projected_income',
      category: 'Gardening Aid Income',
      isProjected: true,
      source: 'projection'
    });

    // Cleaning Aid - Monthly
    projections.push({
      id: `proj-cleaning-${month}`,
      date,
      amount: 2500,
      description: 'עזרה בנקיון',
      type: 'projected_income',
      category: 'Cleaning Aid Income',
      isProjected: true,
      source: 'projection'
    });

    // Municipal Tax - Every even month (month is 0-indexed, so 1,3,5,7,9,11 are even months in real world)
    const realMonth = month + 1;
    if (realMonth % 2 === 0) {
      projections.push({
        id: `proj-tax-${month}`,
        date,
        amount: 50000,
        description: 'מס מוניציפלי',
        type: 'projected_income',
        category: 'Municipal Tax Income',
        isProjected: true,
        source: 'projection'
      });
    }

    // Council Budget - Every quarter (1, 4, 7, 10)
    if ([1, 4, 7, 10].includes(realMonth)) {
      projections.push({
        id: `proj-council-${month}`,
        date,
        amount: 70000,
        description: 'תקציב מועצה',
        type: 'projected_income',
        category: 'Council Budget Income',
        isProjected: true,
        source: 'projection'
      });
    }
  }

  return projections;
}

export function filterAndProcessTransactions(
  allTransactions: Transaction[], 
  bankImports: Transaction[]
): Transaction[] {
  // Logic: 
  // 1. Combine manual, variable sheet imports, and bank imports.
  // 2. Ignore "משיכת שיק" from bank imports as per requirement.
  // 3. For each month, if any actual credit exists from bank, remove all projected income for that month.

  const filteredBank = bankImports.filter(t => !t.description.includes('משיכת שיק'));
  
  const baseTransactions = allTransactions.filter(t => t.source !== 'bank' && t.source !== 'projection');
  const combinedReal = [...baseTransactions, ...filteredBank];

  const yearsInvolved = Array.from(new Set([...combinedReal, ...allTransactions].map(t => new Date(t.date).getFullYear())));
  const year = yearsInvolved[0] || new Date().getFullYear();
  const allProjections = generateProjectedIncomes(year);

  // Identify months with actual income
  const monthsWithActualIncome = new Set(
    combinedReal
      .filter(t => t.type === 'income' && (t.source === 'bank'))
      .map(t => format(new Date(t.date), 'yyyy-MM'))
  );

  // Filter projections: only keep months that DON'T have actual bank income
  const activeProjections = allProjections.filter(p => {
    const monthKey = format(new Date(p.date), 'yyyy-MM');
    return !monthsWithActualIncome.has(monthKey);
  });

  return [...combinedReal, ...activeProjections];
}

export function calculateFinancials(transactions: Transaction[]) {
  const now = new Date();
  const yearStart = new Date(now.getFullYear(), 0, 1);
  
  const ytdTransactions = transactions.filter(t => new Date(t.date) >= yearStart && new Date(t.date) <= now);

  const totalActualIncome = ytdTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalProjectedIncome = ytdTransactions
    .filter(t => t.type === 'projected_income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenses = ytdTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    actualIncome: totalActualIncome,
    projectedIncome: totalProjectedIncome,
    totalBudgetReceived: totalActualIncome + totalProjectedIncome,
    totalExpenses,
    balance: (totalActualIncome + totalProjectedIncome) - totalExpenses
  };
}