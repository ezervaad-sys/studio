"use client";

import { useState, useEffect } from "react";
import { Transaction } from "@/lib/types";
import { filterAndProcessTransactions, generateProjectedIncomes } from "@/lib/finance-utils";
import { FinancialOverview } from "@/components/budget/FinancialOverview";
import { TransactionList } from "@/components/budget/TransactionList";
import { ImportActions } from "@/components/budget/ImportActions";
import { Separator } from "@/components/ui/separator";

export default function BudgetPage() {
  const [allBaseTransactions, setAllBaseTransactions] = useState<Transaction[]>([]);
  const [processedTransactions, setProcessedTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    // Initial projections
    const projections = generateProjectedIncomes(new Date().getFullYear());
    setProcessedTransactions(projections);
  }, []);

  const handleImport = (newTransactions: Transaction[], type: 'bank' | 'variable') => {
    setAllBaseTransactions(prev => {
      const updated = [...prev, ...newTransactions];
      
      // Separate bank imports to use in the processor
      const bankImports = updated.filter(t => t.source === 'bank');
      
      // Re-run processor
      const processed = filterAndProcessTransactions(updated, bankImports);
      setProcessedTransactions(processed);
      
      return updated;
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-primary">ניהול תקציב היישוב</h1>
        <p className="text-sm text-muted-foreground">מעקב אחר הכנסות, הוצאות ותחזיות פיננסיות.</p>
      </div>

      <FinancialOverview transactions={processedTransactions} />

      <Separator className="my-2" />

      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">פעולות וייבוא נתונים</h2>
        <ImportActions onImport={handleImport} />
      </div>

      <TransactionList transactions={processedTransactions} />
    </div>
  );
}
