
"use client";

import { useState, useMemo } from "react";
import { Announcement } from "@/lib/types";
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
  Phone,
  ClipboardList,
  FileText,
  MapPin,
  ChevronDown,
  ChevronUp,
  ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useCollection, useFirestore, useMemoFirebase, useUser } from "@/firebase";
import { collection, query, orderBy, limit } from "firebase/firestore";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export default function DashboardPage() {
  const db = useFirestore();
  const { user } = useUser();
  const [isLinksOpen, setIsLinksOpen] = useState(false);

  const logoImage = PlaceHolderImages.find(img => img.id === 'ezer-logo');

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
    }).slice(0, 4);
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

  const quickLinks = [
    { title: "מוקד המועצה (106)", icon: Phone, href: "tel:088509106", color: "bg-blue-50 text-blue-600", description: "דיווח על תקלות וקבלת מידע 24/7" },
    { title: "פתיחת קריאה במוקד", icon: ClipboardList, href: "https://www.beer-tuvia.org.il/331/", color: "bg-green-50 text-green-600", description: "מערכת הפניות הדיגיטלית של המועצה" },
    { title: "הפקת אישור תושב", icon: FileText, href: "https://eprmuni.co.il/#/residentConfirmSimple", color: "bg-purple-50 text-purple-600", description: "הפקת אישור רשמי באופן מקוון" },
    { title: "פסולת אלקטרונית", icon: Trash2, href: "https://mai.org.il/%D7%94%D7%96%D7%9E%D7%A0%D7%AA-%D7%90%D7%99%D7%A1%D7%95%D7%A3/?cityName=%D7%91%D7%90%D7%A8+%D7%98%D7%95%D7%91%D7%99%D7%94", color: "bg-orange-50 text-orange-600", description: "הזמנת פינוי פסולת אלקטרונית" },
  ];

  return (
    <div className="flex flex-col gap-8" dir="rtl">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-white p-8 border-none">
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          <div className="relative h-48 w-72 shrink-0">
            <Image 
              src={logoImage?.imageUrl || "https://i.postimg.cc/zf65JD5T/logo11.jpg"} 
              alt={logoImage?.description || "לוגו מרכז כפרי עזר"} 
              fill 
              className="object-contain"
              priority
            />
          </div>
          <div className="flex flex-col text-center md:text-right gap-2">
            <div className="flex items-center justify-center md:justify-start gap-2 text-accent font-bold">
              <MapPin className="h-4 w-4" />
              <span>מועצה אזורית באר טוביה</span>
            </div>
            <h1 className="text-4xl font-black tracking-tight text-primary md:text-5xl">מרכז כפרי עזר</h1>
            <p className="text-lg text-muted-foreground font-medium max-w-xl">
              ברוכים הבאים למערכת "עזר קישור" - המרכז הדיגיטלי לתושבי מרכז כפרי עזר.
            </p>
          </div>
        </div>
        <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-accent/5 blur-3xl" />
      </div>

      {/* Useful Info Collapsible Section */}
      <Collapsible
        open={isLinksOpen}
        onOpenChange={setIsLinksOpen}
        className="w-full space-y-2"
      >
        <CollapsibleTrigger asChild>
          <Button 
            variant="outline" 
            className="w-full flex items-center justify-between p-6 h-auto bg-white hover:bg-muted/10 border-none shadow-sm rounded-xl transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-accent/10 text-accent">
                <Info className="h-6 w-6" />
              </div>
              <div className="flex flex-col items-start">
                <span className="text-lg font-bold text-foreground">מידע שימושי וקישורים מהירים</span>
                <span className="text-xs text-muted-foreground">לחץ כאן לפתיחת מוקדי המועצה ושירותים נוספים</span>
              </div>
            </div>
            {isLinksOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 animate-in fade-in-0 slide-in-from-top-2 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {quickLinks.map((link, idx) => (
              <a 
                key={idx} 
                href={link.href} 
                target={link.href.startsWith('http') ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center p-6 rounded-xl bg-white border border-transparent hover:border-primary/20 hover:shadow-md transition-all gap-3 group text-center"
              >
                <div className={cn("p-4 rounded-full transition-transform group-hover:scale-110", link.color)}>
                  <link.icon className="h-6 w-6" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-foreground">{link.title}</span>
                  <span className="text-[10px] text-muted-foreground">{link.description}</span>
                </div>
                <ExternalLink className="h-3 w-3 text-muted-foreground/50 opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Latest Announcements */}
        <Card className="md:col-span-2 border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Megaphone className="h-5 w-5 text-accent" />
              עדכונים והודעות
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/bulletin" className="flex items-center">
                לכל ההודעות <ChevronLeft className="mr-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : announcements.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground text-sm">אין הודעות חדשות להצגה.</p>
            ) : (
              <div className="grid gap-4">
                {announcements.map((item) => (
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
                      {item.urgent && (
                        <div className="flex items-center gap-1 text-expense animate-pulse">
                          <Bell className="h-3.5 w-3.5" />
                          <span className="text-[10px] font-bold">דחוף</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 pr-8">{item.content}</p>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(item.postDate || '').toLocaleDateString('he-IL')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Resident Inquiry Status */}
        <div className="flex flex-col gap-6">
          <Card className="border-none shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">סטטוס פניות תושבים</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-6">
               <div className="relative h-28 w-28 mb-4">
                 <svg className="h-full w-full" viewBox="0 0 100 100">
                   <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
                   <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(var(--primary))" strokeWidth="8" strokeDasharray="210 283" strokeLinecap="round" />
                 </svg>
                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                   <span className="text-2xl font-bold">12</span>
                   <span className="text-[10px] text-muted-foreground">פניות החודש</span>
                 </div>
               </div>
               <div className="grid grid-cols-3 gap-2 w-full text-center text-[10px]">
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
                   <span className="text-muted-foreground">סגורות</span>
                 </div>
               </div>
               <Button variant="outline" className="mt-6 w-full text-xs gap-2" asChild>
                 <Link href="/inquiries">
                   פתיחת פנייה לוועד
                   <ChevronLeft className="h-3 w-3" />
                 </Link>
               </Button>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md bg-accent text-accent-foreground overflow-hidden relative">
             <CardHeader className="relative z-10">
               <CardTitle className="text-lg flex items-center gap-2">
                 <Info className="h-5 w-5" />
                 מידע שימושי נוסף
               </CardTitle>
             </CardHeader>
             <CardContent className="relative z-10">
               <p className="text-xs opacity-90 mb-4">כל מה שצריך לדעת על שירותי המועצה, חירום וקישורים חשובים במקום אחד.</p>
               <Button variant="secondary" size="sm" className="w-full text-xs font-bold" asChild>
                 <Link href="/useful-info">לכל המידע</Link>
               </Button>
             </CardContent>
             <div className="absolute -right-4 -bottom-4 h-24 w-24 bg-white/10 rounded-full blur-2xl" />
          </Card>
        </div>
      </div>
    </div>
  );
}

