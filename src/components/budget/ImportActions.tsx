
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

  const parseAmount = (val: any): number => {
    if (val === undefined || val === null || val === "") return 0;
    if (typeof val === 'number') return val;
    
    let str = String(val).trim();
    if (!str || str === "0" || str === "-" || str === "0.00") return 0;

    const isNegative = str.includes('(') || str.includes('-');
    
    // ניקוי סימני מטבע ורווחים
    let cleaned = str.replace(/[₪$\s,]/g, '');
    
    // זיהוי פורמט עשרוני ישראלי/אירופאי (נקודה לאלפים, פסיק לעשרוני) לעומת אמריקאי
    if (cleaned.includes('.') && cleaned.includes(',')) {
      const lastComma = cleaned.lastIndexOf(',');
      const lastDot = cleaned.lastIndexOf('.');
      if (lastComma > lastDot) {
        // פורמט אמריקאי: 1,000.50 -> ניקוי פסיק
        cleaned = cleaned.replace(/,/g, '');
      } else {
        // פורמט אירופאי: 1.000,50 -> ניקוי נקודה והפיכת פסיק לנקודה
        cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      }
    } else if (cleaned.includes(',')) {
      // אם יש רק פסיק, נבדוק אם הוא משמש כנקודה עשרונית
      const parts = cleaned.split(',');
      if (parts[1] && parts[1].length <= 2) {
        cleaned = cleaned.replace(',', '.');
      } else {
        cleaned = cleaned.replace(',', '');
      }
    }

    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : (isNegative ? -Math.abs(num) : Math.abs(num));
  };

  const parseHebrewDate = (val: any): string => {
    if (val instanceof Date) return val.toISOString();
    if (!val) return new Date().toISOString();
    
    const str = String(val).trim();
    const parts = str.split(/[\/\-\.]/);
    if (parts.length === 3) {
      const day = parseInt(parts[0]);
      const month = parseInt(parts[1]) - 1;
      let year = parseInt(parts[2]);
      if (year < 100) year += 2000;
      const d = new Date(year, month, day);
      if (!isNaN(d.getTime())) return d.toISOString();
    }
    
    const d = new Date(str);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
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
      const mapped: Transaction[] = [];
      
      rawRows.forEach((row, i) => {
        if (!row || row.length < 2) return;
        const amount = Math.abs(parseAmount(row.find(c => typeof c === 'number' || (typeof c === 'string' && /[\d]/.test(c)))));
        if (amount === 0) return;
        const description = row.find(c => typeof c === 'string' && c.length > 3) || "הוצאה כללית";

        mapped.push({
          id: `var-${Date.now()}-${i}`,
          date: new Date().toISOString(),
          amount,
          description: String(description),
          category: 'Variable Expense',
          type: 'expense',
          isProjected: false,
          source: 'variable_sheet'
        });
      });

      onImport(mapped, 'variable');
      toast({ title: "הייבוא הושלם", description: `יובאו ${mapped.length} שורות מהקובץ.` });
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
      // מילות מפתח לזיהוי כותרות
      const targetKeywords = ["תאריך", "תיאור", "חובה", "זכות"];
      // מילות מפתח לסינון שורות לא רלוונטיות
      const ignoreKeywords = ["יתרת פתיחה", "יתרה קודמת", "סיכום", "יתרה ליום", "יתרה מצטברת", "עברה מיתרה", "משיכת שיק"];
      
      let headerRowIndex = -1;
      
      for (let i = 0; i < Math.min(rawRows.length, 100); i++) {
        const row = (rawRows[i] || []).map(c => String(c || "").trim());
        const matchCount = targetKeywords.filter(k => row.some(cell => cell === k || cell.includes(k))).length;
        if (matchCount >= 3) {
          headerRowIndex = i;
          break;
        }
      }

      if (headerRowIndex === -1) {
        throw new Error("לא נמצאה שורת הכותרות המבוקשת (תאריך, תיאור, חובה, זכות)");
      }

      const headers = rawRows[headerRowIndex].map(h => String(h || "").trim());
      // זיהוי אינדקסים מדויקים
      const dateIdx = headers.findIndex(h => h === "תאריך");
      const descIdx = headers.findIndex(h => h === "תיאור");
      const typeIdx = headers.findIndex(h => h === "סוג פעולה");
      const debitIdx = headers.findIndex(h => h === "חובה");
      const creditIdx = headers.findIndex(h => h === "זכות");
      const balanceIdx = headers.findIndex(h => h === "יתרה");

      const processed: Transaction[] = [];
      const dataRows = rawRows.slice(headerRowIndex + 1);

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        if (!row || row.length === 0) continue;

        const dateVal = row[dateIdx];
        const actionType = typeIdx !== -1 ? String(row[typeIdx] || "").trim() : "";
        const mainDesc = descIdx !== -1 ? String(row[descIdx] || "").trim() : "";
        const rawDesc = [actionType, mainDesc].filter(Boolean).join(" - ");
        
        // 1. סינון לפי מילות מפתח בתיאור (יתרת פתיחה וכו')
        if (ignoreKeywords.some(keyword => rawDesc.includes(keyword))) continue;

        const creditVal = Math.abs(parseAmount(row[creditIdx]));
        const debitVal = Math.abs(parseAmount(row[debitIdx]));
        const balanceVal = balanceIdx !== -1 ? Math.abs(parseAmount(row[balanceIdx])) : null;

        // 2. בדיקה קריטית: אם אין ערך בחובה או בזכות - דלג
        if (creditVal === 0 && debitVal === 0) continue;
        
        // 3. הגנה מפני יתרה: אם הסכום זהה ליתרה (והיתרה אינה 0), זהו סימן מחשיד
        // אך אנחנו נסמוך בעיקר על כך שלקחנו רק מעמודות חובה/זכות.
        
        let amount = 0;
        let type: Transaction['type'] = 'expense';

        if (creditVal > 0) {
          amount = creditVal;
          type = 'income';
        } else if (debitVal > 0) {
          amount = debitVal;
          type = 'expense';
        }

        if (amount === 0) continue;

        let category = 'Uncategorized';
        try {
          if (rawDesc.length > 1) {
            const aiResponse = await categorizeBankTransaction({ transactionDescription: rawDesc });
            category = aiResponse.category;
          }
        } catch (e) {
          console.error("AI categorization failed:", e);
        }

        processed.push({
          id: `bank-${Date.now()}-${i}`,
          date: parseHebrewDate(dateVal),
          amount,
          description: rawDesc,
          type,
          category,
          isProjected: false,
          source: 'bank'
        });
      }

      if (processed.length === 0) {
        toast({ 
          variant: "destructive", 
          title: "לא יובאו תנועות", 
          description: "לא נמצאו פעולות תקינות. וודא שהקובץ אינו מכיל רק יתרות פתיחה/סיכום." 
        });
      } else {
        onImport(processed, 'bank');
        toast({ title: "סנכרון הושלם", description: `עובדו ${processed.length} תנועות מהבנק בהצלחה.` });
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
