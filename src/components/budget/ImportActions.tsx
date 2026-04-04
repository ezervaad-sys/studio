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

  // פונקציה גמישה למציאת ערך לפי תבניות של שמות עמודות
  const findValue = (row: any, patterns: string[]): any => {
    const keys = Object.keys(row);
    const cleanKeys = keys.map(k => ({ original: k, clean: String(k).trim().toLowerCase() }));
    
    for (const pattern of patterns) {
      const lowerPattern = pattern.trim().toLowerCase();
      // חיפוש התאמה מדויקת
      let found = cleanKeys.find(k => k.clean === lowerPattern);
      if (!found) {
        // חיפוש התאמה חלקית (מכיל את המילה)
        found = cleanKeys.find(k => k.clean.includes(lowerPattern) || lowerPattern.includes(k.clean));
      }
      if (found) return row[found.original];
    }
    return null;
  };

  // ניקוי ופיענוח מספרים (כולל טיפול בסימני ₪, פסיקים וסוגריים)
  const parseAmount = (val: any): number => {
    if (val === undefined || val === null || val === "") return 0;
    if (typeof val === 'number') return val;
    
    let str = String(val).trim();
    if (!str) return 0;

    const isNegative = str.includes('(') || str.includes('-');
    const cleanStr = str.replace(/[^\d.]/g, '');
    const num = parseFloat(cleanStr);
    
    if (isNaN(num)) return 0;
    return isNegative ? -num : num;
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
          // defval: "" מבטיח שנקבל ערך ריק ולא undefined על תאים ריקים
          const json = XLSX.utils.sheet_to_json(sheet, { defval: "" });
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
        const amountVal = findValue(row, ["סכום", "Amount", "סה\"כ", "Value", "חובה", "Debit", "תשלום"]);
        const dateVal = findValue(row, ["תאריך", "Date", "יום", "תאריך ערך"]);
        const descVal = findValue(row, ["תיאור", "Description", "פרטים", "ספק", "מוטב", "פעולה", "סוג פעולה"]);
        
        const amount = Math.abs(parseAmount(amountVal));
        if (amount === 0) return null;

        return {
          id: `var-${Date.now()}-${index}`,
          date: dateVal ? new Date(dateVal).toISOString() : new Date().toISOString(),
          amount: amount,
          description: String(descVal || "הוצאה ללא תיאור"),
          payee: findValue(row, ["מוטב", "Payee", "שם", "לפקודת"]) || "",
          category: 'Variable Expense',
          type: 'expense',
          isProjected: false,
          source: 'variable_sheet'
        };
      }).filter((t): t is Transaction => t !== null);

      if (mapped.length === 0) {
        toast({ variant: "destructive", title: "לא נמצאו נתונים", description: "ודא שמות העמודות בקובץ תואמים (תאריך, סכום, תיאור)." });
      } else {
        onImport(mapped, 'variable');
        toast({ title: "הייבוא הושלם", description: `יובאו ${mapped.length} שורות מהקובץ ${file.name}` });
      }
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

      toast({ title: "מעבד נתונים", description: "מנתח תנועות בנק..." });

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        
        // התאמה מדויקת לעמודות שציינת: תאריך, סוג פעולה, אסמכתא, תיאור, חובה, זכות, תאריך ערך
        const description = findValue(row, ["תיאור", "Description", "סוג פעולה", "פרטים", "פעולה"]);
        const dateVal = findValue(row, ["תאריך", "Date", "יום", "תאריך ערך"]);
        
        const creditVal = parseAmount(findValue(row, ["זכות", "Credit", "הכנסה"]));
        const debitVal = parseAmount(findValue(row, ["חובה", "Debit", "הוצאה"]));
        const amountVal = parseAmount(findValue(row, ["סכום", "Amount", "Value"]));

        let finalAmount = 0;
        let type: Transaction['type'] = 'expense';

        // לוגיקת בנק: אם יש ערך ב'זכות' זו הכנסה, אם ב'חובה' זו הוצאה
        if (Math.abs(creditVal) > 0 || Math.abs(debitVal) > 0) {
          if (Math.abs(creditVal) > 0) {
            finalAmount = Math.abs(creditVal);
            type = 'income';
          } else {
            finalAmount = Math.abs(debitVal);
            type = 'expense';
          }
        } else if (Math.abs(amountVal) > 0) {
          // תמיכה בעמודת סכום אחת (מינוס זה הוצאה)
          finalAmount = Math.abs(amountVal);
          type = amountVal < 0 ? 'expense' : 'income';
        }

        if (finalAmount === 0 || !description) continue;
        
        // התעלמות ממשיכת שיקים לפי הדרישה המקורית
        if (String(description).includes('משיכת שיק')) continue;

        let category = 'Uncategorized';
        try {
          if (String(description).length > 2) {
            const aiResponse = await categorizeBankTransaction({ transactionDescription: String(description) });
            category = aiResponse.category;
          }
        } catch (e) {
          console.error("AI Categorization failed:", e);
        }

        processed.push({
          id: `bank-${Date.now()}-${i}`,
          date: dateVal ? new Date(dateVal).toISOString() : new Date().toISOString(),
          amount: finalAmount,
          description: String(description),
          type: type,
          category: category as any,
          isProjected: false,
          source: 'bank'
        });
      }

      if (processed.length === 0) {
        toast({ variant: "destructive", title: "לא נמצאו תנועות", description: "לא הצלחנו לזהות נתונים תקינים בעמודות תאריך, תיאור, חובה או זכות." });
      } else {
        onImport(processed, 'bank');
        toast({ title: "סנכרון בנק הושלם", description: `עובדו ${processed.length} תנועות מהבנק.` });
      }
    } catch (error) {
      console.error("Bank import error:", error);
      toast({ variant: "destructive", title: "שגיאה בייבוא", description: "תקלה בעיבוד קובץ הבנק." });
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
