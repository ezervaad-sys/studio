"use client";

import { useState, useEffect } from "react";
import { Transaction, Announcement } from "@/lib/types";
import { filterAndProcessTransactions, generateProjectedIncomes } from "@/lib/finance-utils";
import { FinancialOverview } from "@/components/budget/FinancialOverview";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Megaphone, AlertCircle, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    // Initial data load
    const projections = generateProjectedIncomes(new Date().getFullYear());
    setTransactions(projections);

    // Mock Announcements
    setAnnouncements([
      {
        id: '1',
        title: 'הודעה חשובה בנושא הביטחון',
        content: 'חל שינוי בשעות השמירה בשער היישוב החל מיום ראשון הקרוב. נא להתעדכן...',
        date: '2024-03-15',
        urgent: true,
        category: 'Security'
      },
      {
        id: '2',
        title: 'איסוף גזם - עדכון תקופתי',
        content: 'איסוף הגזם יתבצע בימי שלישי בלבד. נא לא להוציא גזם לאחר יום זה.',
        date: '2024-03-12',
        urgent: false,
        category: 'Infrastructure'
      }
    ]);
  }, []);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-primary">שלום, ועד עזר</h1>
        <p className="text-muted-foreground">סקירה כללית של מצב היישוב והתקציב להיום.</p>
      </div>

      <FinancialOverview transactions={transactions} />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-accent" />
              חדשות ועדכונים אחרונים
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/bulletin" className="flex items-center">
                הכל <ChevronLeft className="mr-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {announcements.map((item) => (
              <div 
                key={item.id} 
                className={cn(
                  "p-4 rounded-lg border-r-4 transition-all",
                  item.urgent ? "bg-red-50 border-expense" : "bg-blue-50/50 border-primary"
                )}
              >
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-bold text-sm">{item.title}</h3>
                  {item.urgent && <AlertCircle className="h-4 w-4 text-expense" />}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{item.content}</p>
                <span className="text-[10px] text-muted-foreground mt-2 block">{item.date}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-none shadow-md">
          <CardHeader>
            <CardTitle>סטטוס פניות תושבים</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-8">
             <div className="relative h-32 w-32 mb-4">
               {/* Simplified circular progress visual */}
               <svg className="h-full w-full" viewBox="0 0 100 100">
                 <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
                 <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(var(--primary))" strokeWidth="8" strokeDasharray="210 283" strokeLinecap="round" />
               </svg>
               <div className="absolute inset-0 flex flex-col items-center justify-center">
                 <span className="text-2xl font-bold">12</span>
                 <span className="text-[10px] text-muted-foreground">פניות החודש</span>
               </div>
             </div>
             <div className="grid grid-cols-3 gap-4 w-full text-center text-xs">
               <div>
                 <span className="block font-bold text-expense">4</span>
                 <span className="text-muted-foreground">פתוחות</span>
               </div>
               <div>
                 <span className="block font-bold text-projected">2</span>
                 <span className="text-muted-foreground">בטיפול</span>
               </div>
               <div>
                 <span className="block font-bold text-actual">6</span>
                 <span className="text-muted-foreground">הסתיימו</span>
               </div>
             </div>
             <Button variant="outline" className="mt-6 w-full text-xs" asChild>
               <Link href="/inquiries">נהל פניות</Link>
             </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";
