
"use client";

import { useState, useMemo } from "react";
import { Transaction } from "@/lib/types";
import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from "date-fns";
import { he } from "date-fns/locale";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface TransactionListProps {
  transactions: Transaction[];
}

export function TransactionList({ transactions }: TransactionListProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>(
    format(new Date(), "yyyy-MM")
  );

  const months = useMemo(() => {
    const uniqueMonths = new Set<string>();
    transactions.forEach((t) => {
      uniqueMonths.add(format(parseISO(t.date), "yyyy-MM"));
    });
    return Array.from(uniqueMonths).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const start = startOfMonth(parseISO(`${selectedMonth}-01`));
    const end = endOfMonth(start);

    return transactions
      .filter((t) => {
        const date = parseISO(t.date);
        return isWithinInterval(date, { start, end });
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, selectedMonth]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("he-IL", {
      style: "currency",
      currency: "ILS",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getRowStyle = (type: Transaction['type']) => {
    switch (type) {
      case 'income': return 'text-actual font-medium';
      case 'projected_income': return 'text-projected font-medium italic';
      case 'expense': return 'text-expense font-medium';
      default: return '';
    }
  };

  const getSourceLabel = (source: Transaction['source']) => {
    switch (source) {
      case 'bank': return 'בנק';
      case 'manual': return 'ידני';
      case 'projection': return 'תחזית';
      case 'variable_sheet': return 'הוצאה משתנה';
      default: return '-';
    }
  };

  return (
    <Card className="border-none shadow-md">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-bold">פעולות חודשיות</CardTitle>
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="בחר חודש" />
          </SelectTrigger>
          <SelectContent>
            {months.map((m) => (
              <SelectItem key={m} value={m}>
                {format(parseISO(`${m}-01`), "MMMM yyyy", { locale: he })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {filteredTransactions.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            אין נתונים לחודש זה
          </div>
        ) : (
          <Table dir="rtl">
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">תאריך</TableHead>
                <TableHead className="text-right">תיאור</TableHead>
                <TableHead className="text-right">קטגוריה</TableHead>
                <TableHead className="text-right">מקור</TableHead>
                <TableHead className="text-left">סכום</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransactions.map((t) => (
                <TableRow key={t.id} className="hover:bg-muted/30">
                  <TableCell className="text-right whitespace-nowrap">
                    {format(parseISO(t.date), "dd/MM/yyyy")}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {t.description}
                    {t.payee && <span className="block text-[10px] text-muted-foreground">{t.payee}</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className="text-[10px] font-normal">
                      {t.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="text-xs text-muted-foreground">
                      {getSourceLabel(t.source)}
                    </span>
                  </TableCell>
                  <TableCell className={`text-left ${getRowStyle(t.type)}`}>
                    {t.type === 'expense' ? '-' : ''}{formatCurrency(t.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
