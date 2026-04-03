"use client";

import { Transaction } from "@/lib/types";
import { calculateFinancials } from "@/lib/finance-utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Wallet, IsraeliShekel } from "lucide-react";

interface FinancialOverviewProps {
  transactions: Transaction[];
}

export function FinancialOverview({ transactions }: FinancialOverviewProps) {
  const stats = calculateFinancials(transactions);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("he-IL", {
      style: "currency",
      currency: "ILS",
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <Card className="overflow-hidden border-none shadow-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">יתרת תקציב מצטברת (YTD)</CardTitle>
          <TrendingUp className="h-4 w-4 text-actual" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(stats.totalBudgetReceived)}</div>
          <p className="text-xs text-muted-foreground mt-1">
            הכנסות בפועל + הכנסות חזויות
          </p>
          <div className="mt-4 flex gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-actual" style={{ width: `${(stats.actualIncome / stats.totalBudgetReceived) * 100}%` }} />
            <div className="h-1.5 flex-1 rounded-full bg-projected" style={{ width: `${(stats.projectedIncome / stats.totalBudgetReceived) * 100}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[10px] font-medium">
            <span className="text-actual">בפועל: {formatCurrency(stats.actualIncome)}</span>
            <span className="text-projected">חזוי: {formatCurrency(stats.projectedIncome)}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-none shadow-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">סך הוצאות (YTD)</CardTitle>
          <TrendingDown className="h-4 w-4 text-expense" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(stats.totalExpenses)}</div>
          <p className="text-xs text-muted-foreground mt-1">
            כלל ההוצאות שבוצעו מתחילת השנה
          </p>
          <div className="mt-4 h-1.5 w-full rounded-full bg-secondary overflow-hidden">
             <div className="h-full bg-expense" style={{ width: `${Math.min((stats.totalExpenses / stats.totalBudgetReceived) * 100, 100)}%` }} />
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-none shadow-md bg-primary text-primary-foreground">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-primary-foreground/90">מאזן יתרה</CardTitle>
          <Wallet className="h-4 w-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(stats.balance)}</div>
          <p className="text-xs text-primary-foreground/70 mt-1">
            יתרה נוכחית לשימוש היישוב
          </p>
          <div className="mt-4 flex items-center gap-2">
            <div className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
              stats.balance >= 0 ? "bg-white/20 text-white" : "bg-red-500/50 text-white"
            )}>
              {stats.balance >= 0 ? "מאוזן" : "גירעון"}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

import { cn } from "@/lib/utils";
