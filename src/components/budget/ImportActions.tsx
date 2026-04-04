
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

  // פונקציה חסינה לפיענוח מספרים כולל פורמטים ישראליים/אירופאים
  const parseAmount = (val: any): number => {
    if (val === undefined || val === null || val === "") return 0;
    if (typeof val === 'number') return val;
    
    let str = String(val).trim();
    if (!str) return 0;

    const isNegative = str.includes('(') || str.includes('-');
    
    // הסרת סימני מטבע ורווחים
    let cleaned = str.replace(/[₪$\s]/g, '');
    
    // טיפול בפסיקים ונקודות (אלפים מול עשרוני)
    if (cleaned.includes(',') && cleaned.includes('.')) {
        // אם הנקודה אחרי הפסיק (1,234.56) - מחק פסיק
        if (cleaned.lastIndexOf('.') > cleaned.lastIndexOf(',')) {
            cleaned = cleaned.replace(/,/g, '');
        } else {
            // אם הפסיק אחרי הנקודה (1.234,56) - מחק נקודה והפוך פסיק לנקודה
            cleaned = cleaned.replace(/\./g, '').replace(/,/g, '.');
        }
    } else if (cleaned.includes(',')) {
        // אם יש רק פסיק, נבדוק אם הוא נראה כמו מפריד אלפים (3 ספרות אחריו)
        const parts = cleaned.split(',');
        if (parts[parts.length - 1].length === 3) {
            cleaned = cleaned.replace(/,/g, '');
        } else {
            cleaned = cleaned.replace(/,/g, '.');
        }
    }

    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : (isNegative ? -Math.abs(num) : Math.abs(num));
  };

  const processFileRaw = async (file: File): Promise<any[][]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: "array", cellDates: true });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          const rawData = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
          resolve(rawData);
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
      const rawRows = await processFileRaw(file);
      if (rawRows.length < 2) throw new Error("קובץ ריק");

      const targetHeaders = ["סכום", "תאריך", "תיאור"];
      let headerRowIndex = -1;
      
      for (let i = 0; i < Math.min(rawRows.length, 20); i++) {
        const row = rawRows[i].map(c => String(c || "").trim());
        const matches = targetHeaders.filter(h => row.some(cell => cell.includes(h)));
        if (matches.length >= 2) {
          headerRowIndex = i;
          break;
        }
      }

      const startIdx = headerRowIndex === -1 ? 0 : headerRowIndex + 1;
      const headers = headerRowIndex === -1 ? [] : rawRows[headerRowIndex].map(h => String(h || "").trim());
      const findIdx = (names: string[]) => headers.findIndex(h => names.some(n => h.includes(n)));

      const amountIdx = findIdx(["סכום", "Amount", "סה\"כ"]);
      const dateIdx = findIdx(["תאריך", "Date"]);
      const descIdx = findIdx(["תיאור", "Description", "פרטים"]);

      const mapped: Transaction[] = rawRows.slice(startIdx).map((row, index) => {
        const amount = Math.abs(parseAmount(amountIdx !== -1 ? row[amountIdx] : row[1]));
        const description = String(descIdx !== -1 ? row[descIdx] : row[2] || "הוצאה");
        const dateVal = dateIdx !== -1 ? row[dateIdx] : row[0];

        if (amount === 0) return null;

        return {
          id: `var-${Date.now()}-${index}`,
          date: dateVal instanceof Date ? dateVal.toISOString() : new Date().toISOString(),
          amount,
          description,
          category: 'Variable Expense',
          type: 'expense',
          isProjected: false,
          source: 'variable_sheet'
        };
      }).filter((t): t is Transaction => t !== null);

      onImport(mapped, 'variable');
      toast({ title: "הייבוא הושלם", description: `יובאו ${mapped.length} שורות.` });
    } catch (error) {
      toast({ variant: "destructive", title: "שגיאה בייבוא", description: "לא ניתן היה לעבד את הקובץ." });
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
      const rawRows = await processFileRaw(file);
      
      // הגדרת עמודות היעד כפי שציין המשתמש
      const bankHeaders = ["תאריך", "תיאור", "חובה", "זכות"];
      let headerRowIndex = -1;
      
      for (let i = 0; i < Math.min(rawRows.length, 50); i++) {
        if (!rawRows[i]) continue;
        const row = rawRows[i].map(c => String(c || "").trim());
        const matches = bankHeaders.filter(h => row.includes(h));
        if (matches.length >= 3) {
          headerRowIndex = i;
          break;
        }
      }

      if (headerRowIndex === -1) {
        throw new Error("לא נמצאה שורת כותרת מתאימה (תאריך, תיאור, חובה, זכות)");
      }

      const headers = rawRows[headerRowIndex].map(h => String(h || "").trim());
      
      // מיפוי מדויק של אינדקסים
      const dateIdx = headers.indexOf("תאריך");
      const descIdx = headers.indexOf("תיאור");
      const typeIdx = headers.indexOf("סוג פעולה");
      const debitIdx = headers.indexOf("חובה");
      const creditIdx = headers.indexOf("זכות");
      const balanceIdx = headers.indexOf("יתרה"); // קריטי: נזהה כדי להתעלם

      const processed: Transaction[] = [];
      const dataRows = rawRows.slice(headerRowIndex + 1);

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        if (!row || row.length === 0) continue;

        const dateVal = row[dateIdx];
        const actionType = String(row[typeIdx] || "").trim();
        const mainDesc = String(row[descIdx] || "").trim();
        const rawDesc = [actionType, mainDesc].filter(Boolean).join(" - ");
        
        // חשוב: אנחנו קוראים רק מחובה/זכות ומתעלמים מהיתרה
        const creditVal = Math.abs(parseAmount(row[creditIdx]));
        const debitVal = Math.abs(parseAmount(row[debitIdx]));

        if (!dateVal || (creditVal === 0 && debitVal === 0)) continue;
        if (rawDesc.includes('משיכת שיק')) continue;

        let amount = 0;
        let type: Transaction['type'] = 'expense';

        if (creditVal !== 0) {
          amount = creditVal;
          type = 'income';
        } else if (debitVal !== 0) {
          amount = debitVal;
          type = 'expense';
        }

        // הגנה נוספת מפני סכומים לא הגיוניים (למשל אם היתרה נכנסה בטעות)
        if (balanceIdx !== -1 && amount === Math.abs(parseAmount(row[balanceIdx])) && amount > 100000) {
            // אם הסכום זהה ליתרה והוא גדול מאוד, כנראה שיש בעיה במבנה השורה - נדלג
            continue;
        }

        if (amount === 0) continue;

        let category = 'Uncategorized';
        try {
          if (rawDesc.length > 2) {
            const aiResponse = await categorizeBankTransaction({ transactionDescription: rawDesc });
            category = aiResponse.category;
          }
        } catch (e) {
          console.error("AI categorization failed:", e);
        }

        processed.push({
          id: `bank-${Date.now()}-${i}`,
          date: dateVal instanceof Date ? dateVal.toISOString() : new Date().toISOString(),
          amount,
          description: rawDesc,
          type,
          category,
          isProjected: false,
          source: 'bank'
        });
      }

      if (processed.length === 0) {
        toast({ variant: "destructive", title: "לא יובאו תנועות", description: "ודא שהנתונים בעמודות חובה/זכות תקינים." });
      } else {
        onImport(processed, 'bank');
        toast({ title: "סנכרון הושלם", description: `עובדו ${processed.length} תנועות מהבנק.` });
      }
    } catch (error: any) {
      toast({ variant: "destructive", title: "שגיאה בייבוא", description: error.message || "תקלה בעיבוד הקובץ." });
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
