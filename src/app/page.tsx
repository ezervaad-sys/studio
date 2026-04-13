
"use client";

import { useState, useMemo } from "react";
import { Announcement, CommitteeTask, CommunityEvent } from "@/lib/types";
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
  ExternalLink,
  Lock,
  CheckSquare,
  Clock,
  AlertCircle,
  Plus,
  CheckCircle2,
  CalendarDays
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useCollection, useFirestore, useMemoFirebase, useUser, addDocumentNonBlocking, updateDocumentNonBlocking } from "@/firebase";
import { collection, query, orderBy, limit, doc, where } from "firebase/firestore";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { he } from "date-fns/locale";

export default function DashboardPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const [isLinksOpen, setIsLinksOpen] = useState(false);
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

  const logoImage = PlaceHolderImages.find(img => img.id === 'ezer-logo');

  // Firestore Announcements Subscription
  const announcementsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, "bulletin_board_posts"), 
      orderBy("postDate", "desc"),
      limit(4)
    );
  }, [db, user]);

  const { data: rawAnnouncements, isLoading: isAnnouncementsLoading } = useCollection<Announcement>(announcementsQuery);

  // Firestore Tasks Subscription
  const tasksQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, "committee_tasks"),
      orderBy("createdAt", "desc"),
      limit(5)
    );
  }, [db, user]);

  const { data: tasks, isLoading: isTasksLoading } = useCollection<CommitteeTask>(tasksQuery);

  // Upcoming Events Subscription
  const eventsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, "events"),
      orderBy("startDate", "asc"),
      limit(3)
    );
  }, [db, user]);

  const { data: events, isLoading: isEventsLoading } = useCollection<CommunityEvent>(eventsQuery);

  const announcements = useMemo(() => {
    if (!rawAnnouncements) return [];
    return rawAnnouncements;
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

  const getPriorityColor = (priority: CommitteeTask['priority']) => {
    switch (priority) {
      case 'High': return 'text-red-600 bg-red-100 border-red-200';
      case 'Medium': return 'text-orange-600 bg-orange-100 border-orange-200';
      default: return 'text-blue-600 bg-blue-100 border-blue-200';
    }
  };

  const handleAddTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!db) return;

    const formData = new FormData(e.currentTarget);
    const newTask = {
      title: formData.get("title") as string,
      description: formData.get("description") as string || "",
      priority: formData.get("priority") as any,
      status: "Open",
      createdAt: new Date().toISOString(),
    };

    addDocumentNonBlocking(collection(db, "committee_tasks"), newTask);
    setIsTaskDialogOpen(false);
    toast({
      title: "משימה התווספה",
      description: "המשימה נשמרה בהצלחה ברשימת המטלות של הוועד.",
    });
  };

  const handleCompleteTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!db || !completingTaskId) return;

    const formData = new FormData(e.currentTarget);
    const completionNote = formData.get("completionNote") as string;

    updateDocumentNonBlocking(doc(db, "committee_tasks", completingTaskId), {
      status: "Completed",
      completionNote: completionNote || ""
    });

    setCompletingTaskId(null);
    toast({
      title: "המשימה הושלמה",
      description: "סטטוס המשימה עודכן ל'הושלם'.",
    });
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
      <div className="relative overflow-hidden rounded-2xl bg-white p-8 border-none shadow-sm">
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
      </div>

      {/* Useful Info Collapsible Section */}
      <Collapsible open={isLinksOpen} onOpenChange={setIsLinksOpen} className="w-full space-y-2">
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full flex items-center justify-between p-6 h-auto bg-white hover:bg-muted/10 border-none shadow-sm rounded-xl transition-all">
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
            {isAnnouncementsLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : announcements.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground text-sm">אין הודעות חדשות להצגה.</p>
            ) : (
              <div className="grid gap-4">
                {announcements.map((item) => (
                  <div key={item.id} className={cn("p-4 rounded-lg border-r-4 transition-all relative group", item.urgent ? "bg-red-50 border-expense" : "bg-muted/30 border-primary/40 hover:bg-muted/50")}>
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

        {/* Committee Tasks Section */}
        <Card className="border-none shadow-md border-t-4 border-t-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" />
              אזור ועד - משימות
            </CardTitle>
            
            <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="h-8 w-8 rounded-full border-primary text-primary">
                  <Plus className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]" dir="rtl">
                <form onSubmit={handleAddTask}>
                  <DialogHeader>
                    <DialogTitle>הוספת משימה לוועד</DialogTitle>
                    <DialogDescription>הזן משימה חדשה לטיפול פנימי של הוועד.</DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="title">כותרת המשימה</Label>
                      <Input id="title" name="title" placeholder="למשל: הזמנת קבלן גיזום" required />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="description">תיאור (אופציונלי)</Label>
                      <Textarea id="description" name="description" placeholder="פרטים נוספים..." />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="priority">דחיפות</Label>
                      <Select name="priority" defaultValue="Low">
                        <SelectTrigger><SelectValue placeholder="בחר דחיפות" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Low">נמוכה</SelectItem>
                          <SelectItem value="Medium">בינונית</SelectItem>
                          <SelectItem value="High">גבוהה</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="w-full">שמור משימה</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            {isTasksLoading ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : !tasks || tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
                <CheckSquare className="h-8 w-8 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">אין משימות פתוחות כרגע.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => (
                  <div key={task.id} className="group flex flex-col gap-1.5 p-3 rounded-lg bg-muted/20 border border-transparent hover:border-muted-foreground/10 transition-colors relative">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className={cn("text-xs font-bold leading-tight", task.status === 'Completed' ? "line-through opacity-50" : "")}>
                        {task.title}
                      </h4>
                      <Badge className={cn("text-[8px] px-1.5 py-0", getPriorityColor(task.priority))}>
                        {task.priority === 'High' ? 'דחוף' : task.priority === 'Medium' ? 'בינוני' : 'נמוך'}
                      </Badge>
                    </div>
                    {task.description && (
                      <p className={cn("text-[10px] text-muted-foreground line-clamp-2", task.status === 'Completed' ? "opacity-50" : "")}>
                        {task.description}
                      </p>
                    )}
                    {task.status === 'Completed' && task.completionNote && (
                      <div className="mt-1 p-1.5 rounded bg-actual/10 border border-actual/20 flex items-start gap-1.5">
                        <CheckCircle2 className="h-2.5 w-2.5 text-actual shrink-0 mt-0.5" />
                        <p className="text-[9px] text-actual italic font-medium leading-tight">"{task.completionNote}"</p>
                      </div>
                    )}
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[9px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-2.5 w-2.5" />
                        {new Date(task.createdAt).toLocaleDateString('he-IL')}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={cn("text-[9px] font-bold", task.status === 'Completed' ? "text-actual" : "text-primary")}>
                          {task.status === 'Open' ? 'ממתין' : task.status === 'Completed' ? 'הושלם' : 'בטיפול'}
                        </span>
                        {task.status !== 'Completed' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-actual hover:bg-actual/10 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => setCompletingTaskId(task.id)}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Upcoming Events Dashboard Widget */}
        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="h-5 w-5 text-accent" />
              אירועים קרובים
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/events" className="flex items-center">
                ללוח המלא <ChevronLeft className="mr-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {isEventsLoading ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : !events || events.length === 0 ? (
              <p className="text-center py-4 text-muted-foreground text-xs">אין אירועים קרובים.</p>
            ) : (
              <div className="space-y-4">
                {events.map((event) => (
                  <div key={event.id} className="flex gap-4 p-3 rounded-lg hover:bg-muted/30 transition-colors border border-transparent hover:border-muted-foreground/10">
                    <div className="flex flex-col items-center justify-center bg-primary/10 text-primary rounded-md min-w-[50px] p-2 h-fit">
                      <span className="text-[10px] font-bold">{format(new Date(event.startDate), "MMM", { locale: he })}</span>
                      <span className="text-xl font-black">{format(new Date(event.startDate), "d")}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <h4 className="text-sm font-bold leading-tight">{event.title}</h4>
                      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>{format(new Date(event.startDate), "HH:mm")}</span>
                        {event.location && (
                          <>
                            <span className="mx-1">•</span>
                            <MapPin className="h-3 w-3" />
                            <span className="truncate max-w-[100px]">{event.location}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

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
                 <AlertCircle className="h-5 w-5" />
                 מידע שימושי נוסף
               </CardTitle>
             </CardHeader>
             <CardContent className="relative z-10">
               <p className="text-sm opacity-90 mb-6">כל מה שצריך לדעת על שירותי המועצה, חירום וקישורים חשובים במקום אחד.</p>
               <Button variant="secondary" size="lg" className="w-fit px-8 text-sm font-bold" asChild>
                 <Link href="/useful-info">לכל המידע המלא</Link>
               </Button>
             </CardContent>
             <div className="absolute -right-10 -bottom-10 h-40 w-40 bg-white/10 rounded-full blur-3xl" />
        </Card>
      </div>

      {/* Completion Dialog */}
      <Dialog open={!!completingTaskId} onOpenChange={(open) => !open && setCompletingTaskId(null)}>
        <DialogContent className="sm:max-w-[425px]" dir="rtl">
          <form onSubmit={handleCompleteTask}>
            <DialogHeader>
              <DialogTitle>סיום משימה</DialogTitle>
              <DialogDescription>סמן את המשימה כבוצעה והוסף הערה אם תרצה.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="completionNote">הערת סיום (אופציונלי)</Label>
                <Textarea id="completionNote" name="completionNote" placeholder="למשל: בוצע על ידי קבלן חיצוני, הכל תקין." />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" className="w-full bg-actual hover:bg-actual/90 text-white">סימון כמשימה שבוצעה</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
