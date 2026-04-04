"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Banknote, Loader2, Upload } from "lucide-react";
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
import * as XLSX from "xlsx";

interface ImportActionsProps {
  onImport: (newTransactions: Transaction[], source: 'bank' | 'variable') => void;
}

export function ImportActions({ onImport }: ImportActionsProps) {
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  const bankFileInputRef = useRef<HTMLInputElement>(null);
  const variableFileInputRef = useRef<HTMLInputElement>(null);

  // פונקציית עזר למציאת ערך לפי תבנית גמישה של שם עמודה
  const findValue = (row: any, patterns: string[]): any => {
    const keys = Object.keys(row);
    for (const pattern of patterns) {
      const foundKey = keys.find(k => 
        String(k).toLowerCase().includes(pattern.toLowerCase()) || 
        pattern.toLowerCase().includes(String(k).toLowerCase())
      );
      if (foundKey) return row[foundKey];
    }
    return null;
  };

  // ניקוי סכום מתווים שאינם מספרים (פסיקים, סימן שקל וכו')
  const parseAmount = (val: any): number => {
    if (val === undefined || val === null) return 0;
    const cleanStr = String(val).replace(/,/g, '').replace(/₪/g, '').replace(/[^\d.-]/g, '').trim();
    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const processFile = async (file: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: "array" });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          // הקפדה על קריאת תאריכים כראוי
          const json = XLSX.utils.sheet_to_json(sheet, { raw: false, dateNF: 'yyyy-mm-dd' });
          console.log("Parsed Sheet Data Sample:", json.slice(0, 3));
          resolve(json);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  const handleVariableFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const data = await processFile(file);
      
      const mapped: Transaction[] = data.map((row: any, index) => {
        const amountVal = findValue(row, ["סכום", "Amount", "סה\"כ", "Value", "חובה", "Debit"]);
        const dateVal = findValue(row, ["תאריך", "Date", "יום"]);
        const descVal = findValue(row, ["תיאור", "Description", "פרטים", "Details", "ספק", "מוטב", "פעולה"]);
        
        const amount = Math.abs(parseAmount(amountVal));
        if (amount === 0) return null;

        return {
          id: `var-${Date.now()}-${index}`,
          date: dateVal ? new Date(dateVal).toISOString() : new Date().toISOString(),
          amount: amount,
          description: String(descVal || "הוצאה ללא תיאור"),
          payee: findValue(row, ["מוטב", "Payee", "שם"]) || "",
          category: 'Variable Expense',
          type: 'expense',
          isProjected: false,
          source: 'variable_sheet'
        };
      }).filter((t): t is Transaction => t !== null);

      onImport(mapped, 'variable');
      toast({ 
        title: "הייבוא הושלם", 
        description: `יובאו ${mapped.length} שורות מהקובץ ${file.name}` 
      });
    } catch (error) {
      console.error("Variable import error:", error);
      toast({ variant: "destructive", title: "שגיאה בייבוא", description: "לא ניתן היה לקרוא את הקובץ." });
    } finally {
      setIsImporting(false);
      if (variableFileInputRef.current) variableFileInputRef.current.value = "";
    }
  };

  const handleBankFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const data = await processFile(file);
      const processed: Transaction[] = [];

      toast({ title: "מעבד נתונים", description: "מסווג תנועות בעזרת AI..." });

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        
        // זיהוי עמודות
        const description = findValue(row, ["תיאור", "Description", "פרטים", "Details", "פעולה", "שם פעולה"]);
        const dateVal = findValue(row, ["תאריך", "Date", "יום"]);
        
        // חישוב סכום - בודקים אם יש עמודות נפרדות לזכות וחובה
        const creditVal = parseAmount(findValue(row, ["זכות", "Credit", "הכנסה"]));
        const debitVal = parseAmount(findValue(row, ["חובה", "Debit", "הוצאה"]));
        const amountVal = parseAmount(findValue(row, ["סכום", "Amount", "Value", "סהכ"]));

        let finalAmount = 0;
        let type: Transaction['type'] = 'expense';

        if (creditVal !== 0 || debitVal !== 0) {
          // אם יש הפרדה ברורה בין עמודות חובה וזכות
          if (creditVal !== 0) {
            finalAmount = creditVal;
            type = 'income';
          } else {
            finalAmount = debitVal;
            type = 'expense';
          }
        } else {
          // אם יש עמודת סכום אחת, הסוג נקבע לפי הסימן (מינוס/פלוס)
          finalAmount = amountVal;
          type = amountVal < 0 ? 'expense' : 'income';
        }

        if (finalAmount === 0 || !description) continue;
        if (String(description).includes('משיכת שיק')) continue;

        let category = 'Uncategorized';
        try {
          // קריאה ל-AI רק אם יש תיאור משמעותי
          if (String(description).length > 2) {
            const aiResponse = await categorizeBankTransaction({ transactionDescription: String(description) });
            category = aiResponse.category;
          }
        } catch (e) {
          console.error("AI Categorization failed for row:", description, e);
        }

        processed.push({
          id: `bank-${Date.now()}-${i}`,
          date: dateVal ? new Date(dateVal).toISOString() : new Date().toISOString(),
          amount: Math.abs(finalAmount),
          description: String(description),
          type: type,
          category: category as any,
          isProjected: false,
          source: 'bank'
        });
      }

      onImport(processed, 'bank');
      toast({ title: "סנכרון בנק הושלם", description: `עובדו ${processed.length} תנועות מהקובץ ${file.name}` });
    } catch (error) {
      console.error("Bank import error:", error);
      toast({ variant: "destructive", title: "שגיאה בייבוא", description: "לא ניתן היה לעבד את תנועות הבנק." });
    } finally {
      setIsImporting(false);
      if (bankFileInputRef.current) bankFileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-wrap gap-4 mb-8">
      <input 
        type="file" 
        ref={variableFileInputRef} 
        className="hidden" 
        accept=".xlsx, .xls, .csv" 
        onChange={handleVariableFileChange}
      />
      <input 
        type="file" 
        ref={bankFileInputRef} 
        className="hidden" 
        accept=".xlsx, .xls, .csv" 
        onChange={handleBankFileChange}
      />

      <Button 
        disabled={isImporting}
        className="bg-accent hover:bg-accent/90 text-white"
        onClick={() => variableFileInputRef.current?.click()}
      >
        {isImporting ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Upload className="ml-2 h-4 w-4" />}
        ייבוא הוצאות (Excel/CSV)
      </Button>

      <Button 
        variant="outline"
        onClick={() => bankFileInputRef.current?.click()} 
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
