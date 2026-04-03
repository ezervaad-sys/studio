
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Table as TableIcon, Banknote, Loader2, FileSpreadsheet } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Transaction } from "@/lib/types";
import { categorizeBankTransaction } from "@/ai/flows/categorize-bank-transactions-flow";
import { useToast } from "@/hooks/use-toast";

interface ImportActionsProps {
  onImport: (newTransactions: Transaction[], source: 'bank' | 'variable') => void;
}

export function ImportActions({ onImport }: ImportActionsProps) {
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  const [showSheetsDialog, setShowSheetsDialog] = useState(false);

  const handleVariableSheetImport = async () => {
    setIsImporting(true);
    setShowSheetsDialog(false);
    
    // Simulate connection to a spreadsheet and data extraction
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const mockVariableData: Transaction[] = [
      {
        id: `var-${Date.now()}-1`,
        date: new Date().toISOString(),
        amount: 4500,
        description: 'תיקון מערכת השקיה - פארק מרכזי',
        payee: 'גינון ונוי בע"מ',
        category: 'Variable Expense',
        type: 'expense',
        isProjected: false,
        source: 'variable_sheet'
      },
      {
        id: `var-${Date.now()}-2`,
        date: new Date().toISOString(),
        amount: 1200,
        description: 'רכישת חומרי הדברה עונתיים',
        payee: 'סופר קלין',
        category: 'Variable Expense',
        type: 'expense',
        isProjected: false,
        source: 'variable_sheet'
      },
      {
        id: `var-${Date.now()}-3`,
        date: new Date().toISOString(),
        amount: 3200,
        description: 'תחזוקת תאורת רחוב - שלב א',
        payee: 'חשמל ישיר',
        category: 'Variable Expense',
        type: 'expense',
        isProjected: false,
        source: 'variable_sheet'
      }
    ];

    onImport(mockVariableData, 'variable');
    setIsImporting(false);
    toast({ 
      title: "הייבוא מהגיליון הושלם", 
      description: `יובאו ${mockVariableData.length} שורות של הוצאות משתנות בהצלחה.` 
    });
  };

  const simulateBankImport = async () => {
    setIsImporting(true);
    
    const rawBankData = [
      { date: '2024-03-05', amount: 13625, desc: 'העברה - עזרה בגינון', type: 'credit' },
      { date: '2024-03-02', amount: 2500, desc: 'הפקדה - עזרה בנקיון', type: 'credit' },
      { date: '2024-03-10', amount: 500, desc: 'משיכת שיק #123', type: 'debit' },
      { date: '2024-03-12', amount: 850, desc: 'קנייה בסופרמרקט', type: 'debit' },
    ];

    const processed: Transaction[] = [];

    for (const raw of rawBankData) {
      if (raw.desc.includes('משיכת שיק')) continue;

      let category = 'Uncategorized';
      try {
        const aiResponse = await categorizeBankTransaction({ transactionDescription: raw.desc });
        category = aiResponse.category;
      } catch (e) {
        console.error("AI Categorization failed", e);
      }

      processed.push({
        id: `bank-${Date.now()}-${Math.random()}`,
        date: new Date(raw.date).toISOString(),
        amount: raw.amount,
        description: raw.desc,
        type: raw.type === 'credit' ? 'income' : 'expense',
        category: category as any,
        isProjected: false,
        source: 'bank'
      });
    }

    onImport(processed, 'bank');
    setIsImporting(false);
    toast({ title: "תנועות בנק עודכנו", description: "תנועות הבנק נסרקו וקוטלגו בעזרת AI" });
  };

  return (
    <div className="flex flex-wrap gap-4 mb-8">
      <Dialog open={showSheetsDialog} onOpenChange={setShowSheetsDialog}>
        <DialogTrigger asChild>
          <Button 
            disabled={isImporting}
            className="bg-accent hover:bg-accent/90 text-white"
          >
            {isImporting ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <TableIcon className="ml-2 h-4 w-4" />}
            ייבוא הוצאות (Google Sheets)
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-green-600" />
              ייבוא מגיליון הוצאות משתנות
            </DialogTitle>
            <DialogDescription>
              המערכת תסנכרן את הנתונים מגיליון ה-Sheets המקושר של ועד היישוב.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 border-2 border-dashed border-muted rounded-lg flex flex-col items-center justify-center gap-2 bg-muted/20">
             <FileSpreadsheet className="h-8 w-8 text-muted-foreground" />
             <p className="text-xs text-muted-foreground font-medium">עזר_הוצאות_משתנות_2024.xlsx</p>
          </div>
          <DialogFooter className="sm:justify-start">
            <Button onClick={handleVariableSheetImport} className="w-full bg-accent">סנכרן עכשיו</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Button 
        variant="outline"
        onClick={simulateBankImport} 
        disabled={isImporting}
        className="border-primary text-primary"
      >
        {isImporting ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Banknote className="ml-2 h-4 w-4" />}
        סנכרון תנועות בנק (AI)
      </Button>

      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" className="border-projected text-projected hover:bg-projected/5">
            <Plus className="ml-2 h-4 w-4" />
            הזנת הכנסה חזויה ידנית
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]" dir="rtl">
          <DialogHeader>
            <DialogTitle>הזנת הכנסה חזויה</DialogTitle>
            <DialogDescription>
              הזן את פרטי ההכנסה הצפויה כדי לעדכן את תחזית התקציב.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
             <p className="text-sm text-muted-foreground">כאן ניתן יהיה להזין הכנסות צפויות שאינן קבועות.</p>
          </div>
          <DialogFooter>
            <Button type="submit">שמור תחזית</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
