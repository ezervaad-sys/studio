
"use client";

import { useMemo } from "react";
import { Transaction, Announcement } from "@/lib/types";
import { generateProjectedIncomes } from "@/lib/finance-utils";
import { FinancialOverview } from "@/components/budget/FinancialOverview";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Megaphone, 
  ChevronLeft, 
  ShieldAlert, 
  Construction, 
  PartyPopper, 
  Info, 
  Sprout, 
  Droplets, 
  Zap, 
  Trash2,
  Bell,
  Loader2,
  Clock,
  MapPin
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useCollection, useFirestore, useMemoFirebase, useUser } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function DashboardPage() {
  const db = useFirestore();
  const { user } = useUser();

  const logoImage = PlaceHolderImages.find(img => img.id === 'ezer-logo');

  // Budget data
  const transactions = useMemo(() => {
    return generateProjectedIncomes(new Date().getFullYear());
  }, []);

  // Firestore Announcements Subscription
  const announcementsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, "bulletin_board_posts"), 
      orderBy("postDate", "desc"),
      limit(10)
    );
  }, [db, user]);

  const { data: rawAnnouncements, isLoading } = useCollection<Announcement>(announcementsQuery);

  const announcements = useMemo(() => {
    if (!rawAnnouncements) return [];
    const now = new Date();
    return rawAnnouncements.filter(item => {
      if (item.expirationDate) {
        const expiration = new Date(item.expirationDate);
        const cleanupTime = new Date(expiration.getTime() + 24 * 60 * 60 * 1000);
        if (now > cleanupTime) return false;
      }
      return true;
    }).slice(0, 5);
  }, [rawAnnouncements]);

  const getCategoryIcon = (item: Announcement) => {
    const title = item.title.toLowerCase();
    const content = item.content.toLowerCase();
    
    if (title.includes('גזם') || title.includes('גינון') || content.includes('גזם')) return <Sprout className="h-4 w-4" />;
    if (title.includes('מים') || content.includes('מים')) return <Droplets className="h-4 w-4" />;
    if (title.includes('חשמל') || content.includes('חשמל')) return <Zap className="h-4 w-4" />;
    if (title.includes('אשפה') || title.includes('פסולת')) return <Trash2 className="h-4 w-4" />;

    switch (item.category) {
      case 'Security': return <ShieldAlert className="h-4 w-4" />;
      case 'Infrastructure': return <Construction className="h-4 w-4" />;
      case 'Event': return <PartyPopper className="h-4 w-4" />;
      default: return <Info className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category: Announcement['category']) => {
    switch (category) {
      case 'Security': return 'text-red-600 bg-red-100';
      case 'Infrastructure': return 'text-orange-600 bg-orange-100';
      case 'Event': return 'text-purple-600 bg-purple-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  return (
    <div className="flex flex-col gap-8" dir="rtl">
      {/* Hero Section with Prominent Logo */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-primary/10 via-background to-accent/5 border p-8 shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          {/* Logo Container - Adjusted for full display */}
          <div className="relative h-40 w-56 shrink-0 overflow-hidden rounded-xl border-2 border-white/50 shadow-lg bg-white/80 backdrop-blur-sm p-2">
            <Image 
              src={logoImage?.imageUrl || "https://picsum.photos/seed/ezer-logo/400/300"} 
              alt={logoImage?.description || "לוגו יישוב עזר"} 
              fill 
              className="object-contain"
              priority
              data-ai-hint="village logo"
            />
          </div>
          <div className="flex flex-col text-center md:text-right gap-2">
            <div className="flex items-center justify-center md:justify-start gap-2 text-accent font-bold">
              <MapPin className="h-4 w-4" />
              <span>מועצה אזורית באר טוביה</span>
            </div>
            <h1 className="text-4xl font-black tracking-tight text-primary md:text-5xl">יישוב עזר</h1>
            <p className="text-lg text-muted-foreground font-medium max-w-xl">
              ברוכים הבאים למערכת "עזר קישור" - הבית הדיגיטלי לניהול התקציב, הפניות והקהילה של יישוב עזר.
            </p>
          </div>
        </div>
        <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-accent/5 blur-3xl" />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold tracking-tight text-foreground/80 flex items-center gap-2">
          סקירה פיננסית שנתית
        </h2>
        <p className="text-sm text-muted-foreground">מעקב אחר הכנסות מול הוצאות בזמן אמת.</p>
      </div>

      <FinancialOverview transactions={transactions} />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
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
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : announcements.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground text-sm">אין עדכונים חדשים להצגה.</p>
            ) : (
              announcements.map((item) => (
                <div 
                  key={item.id} 
                  className={cn(
                    "p-4 rounded-lg border-r-4 transition-all relative group overflow-hidden",
                    item.urgent ? "bg-red-50 border-expense" : "bg-muted/30 border-primary/40 hover:bg-muted/50"
                  )}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className={cn("p-1.5 rounded-md", getCategoryColor(item.category))}>
                        {getCategoryIcon(item)}
                      </span>
                      <h3 className="font-bold text-sm">{item.title}</h3>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {item.urgent && (
                        <div className="flex items-center gap-1 text-expense animate-pulse">
                          <Bell className="h-3.5 w-3.5" />
                          <span className="text-[10px] font-bold">דחוף</span>
                        </div>
                      )}
                      {item.expirationDate && (
                        <div className="flex items-center gap-1 text-orange-600">
                          <Clock className="h-3 w-3" />
                          <span className="text-[9px] font-bold">בתוקף עד {new Date(item.expirationDate).toLocaleDateString('he-IL')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 pr-8">{item.content}</p>
                  <div className="flex items-center justify-between mt-3">
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(item.postDate || '').toLocaleDateString('he-IL')}
                    </span>
                    <Link href="/bulletin" className="text-[10px] text-primary font-bold hover:underline opacity-0 group-hover:opacity-100 transition-opacity">
                      קרא עוד
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-none shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">סטטוס פניות תושבים</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-8">
             <div className="relative h-32 w-32 mb-4">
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
