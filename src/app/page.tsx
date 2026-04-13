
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
  ExternalLink,
  Lock,
  CheckSquare,
  Clock,
  Plus,
  CheckCircle2,
  CalendarDays,
  Users,
  Home,
  MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useCollection, useFirestore, useMemoFirebase, useUser, addDocumentNonBlocking, updateDocumentNonBlocking } from "@/firebase";
import { collection, query, orderBy, limit, doc } from "firebase/firestore";
import Image from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

  const logoImage = PlaceHolderImages.find(img => img.id === 'ezer-logo');

  // Firestore Announcements Subscription
  const announcementsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, "bulletin_board_posts"), 
      orderBy("postDate", "desc"),
      limit(5)
    );
  }, [db, user]);

  const { data: announcements, isLoading: isAnnouncementsLoading } = useCollection<Announcement>(announcementsQuery);

  // Firestore Tasks Subscription
  const tasksQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, "committee_tasks"),
      orderBy("createdAt", "desc"),
      limit(10)
    );
  }, [db, user]);

  const { data: tasks, isLoading: isTasksLoading } = useCollection<CommitteeTask>(tasksQuery);

  // Upcoming Events Subscription
  const eventsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, "events"),
      orderBy("startDate", "asc"),
      limit(5)
    );
  }, [db, user]);

  const { data: events, isLoading: isEventsLoading } = useCollection<CommunityEvent>(eventsQuery);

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
    { title: "מוקד המועצה (106)", icon: Phone, href: "tel:088509106", color: "bg-blue-50 text-blue-600", description: "דיווח על תקלות ומידע 24/7" },
    { title: "פתיחת קריאה במוקד", icon: ClipboardList, href: "https://www.beer-tuvia.org.il/331/", color: "bg-green-50 text-green-600", description: "מערכת הפניות הדיגיטלית" },
    { title: "הפקת אישור תושב", icon: FileText, href: "https://eprmuni.co.il/#/residentConfirmSimple", color: "bg-purple-50 text-purple-600", description: "הפקת אישור רשמי מקוון" },
    { title: "פסולת אלקטרונית", icon: Trash2, href: "https://mai.org.il/", color: "bg-orange-50 text-orange-600", description: "הזמנת פינוי פסולת" },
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

      {/* Main Navigation Tabs */}
      <Tabs defaultValue="useful-info" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto bg-white p-2 border-none shadow-sm rounded-xl">
          <TabsTrigger value="useful-info" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Info className="h-4 w-4" />
            <span className="hidden sm:inline">מידע שימושי וקישורים</span>
            <span className="sm:hidden">מידע</span>
          </TabsTrigger>
          <TabsTrigger value="about" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Home className="h-4 w-4" />
            <span className="hidden sm:inline">על היישוב</span>
            <span className="sm:hidden">אודות</span>
          </TabsTrigger>
          <TabsTrigger value="youth" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">ילדים ונוער</span>
            <span className="sm:hidden">נוער</span>
          </TabsTrigger>
          <TabsTrigger value="contact" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white">
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">פנייה לוועד</span>
            <span className="sm:hidden">פנייה</span>
          </TabsTrigger>
          {/* משימת ועד בצד שמאל - בסוף הרשימה ב-RTL */}
          <TabsTrigger value="committee" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white border-r md:border-r-slate-100">
            <Lock className="h-4 w-4" />
            <span className="hidden sm:inline">מידע לשימוש הוועד</span>
            <span className="sm:hidden">ועד</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="useful-info" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickLinks.map((link, idx) => (
              <a 
                key={idx} 
                href={link.href} 
                target="_blank"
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
        </TabsContent>

        <TabsContent value="about" className="mt-4">
          <Card className="border-none shadow-sm">
            <CardContent className="pt-6 flex flex-col md:flex-row gap-6">
              <div className="relative h-64 w-full md:w-1/3 rounded-xl overflow-hidden">
                <Image src="https://picsum.photos/seed/ezer-about/600/400" alt="עזר" fill className="object-cover" />
              </div>
              <div className="flex-1 space-y-4">
                <h3 className="text-2xl font-bold text-primary">מרכז כפרי עזר</h3>
                <p className="text-muted-foreground leading-relaxed">
                  מרכז כפרי עזר הוקם בשנת 1966 כמרכז שירותים לישובי הסביבה במועצה האזורית באר טוביה. הישוב ממוקם בלב אזור חקלאי ומתאפיין באווירה קהילתית חמה ושירותים איכותיים לתושביו.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  הישוב מציע מערכת חינוך עשירה, מועדון חברים פעיל, צרכנייה, שירותי דואר וביטחון שוטף. הקהילה בעזר מורכבת ומשלבת תושבים ותיקים לצד משפחות צעירות, מה שיוצר מרקם חיים תוסס ומגוון.
                </p>
                <Button variant="outline" className="gap-2" asChild>
                  <Link href="/about">קרא עוד על היסטוריית הישוב <ChevronLeft className="h-4 w-4" /></Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="youth" className="mt-4">
          <Card className="border-none shadow-sm">
            <CardContent className="pt-6 grid md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-accent flex items-center gap-2">
                  <PartyPopper className="h-5 w-5" />
                  פעילויות נוער וילדים
                </h3>
                <p className="text-sm text-muted-foreground">
                  הנוער בעזר נהנה מפעילות חברתית ענפה, הכוללת את תנועת הנוער "בני המושבים", פעילויות במרכז הנוער היישובי, ואירועים מיוחדים לאורך כל השנה.
                </p>
                <ul className="space-y-2">
                  <li className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    פעולה תנועתית: ימי שלישי ושבת
                  </li>
                  <li className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    מועדון נוער פתוח: ימי שני וחמישי
                  </li>
                </ul>
              </div>
              <div className="relative h-48 rounded-xl overflow-hidden border border-muted">
                 <Image src="https://picsum.photos/seed/youth1/600/400" alt="נוער עזר" fill className="object-cover" />
                 <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                   <Badge className="bg-white text-primary hover:bg-white/90">ללוח אירועי הנוער</Badge>
                 </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contact" className="mt-4">
          <Card className="border-none shadow-sm bg-muted/30">
            <CardContent className="pt-6 text-center space-y-4">
              <div className="p-4 bg-white rounded-full w-fit mx-auto shadow-sm">
                <MessageSquare className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-lg font-bold">צריכים עזרה או רוצים להציע שיפור?</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                ועד הישוב כאן בשבילכם. ניתן לפתוח פנייה בנושאי ביטחון, תשתיות, גינון או כל נושא אחר שמטריד אתכם.
              </p>
              <Button size="lg" className="bg-primary hover:bg-primary/90" asChild>
                <Link href="/inquiries">פתיחת פנייה חדשה לוועד</Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="committee" className="mt-4">
          <Card className="border-none shadow-md border-t-4 border-t-primary">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-primary" />
                משימות ועד פתוחות
              </CardTitle>
              <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <Plus className="h-4 w-4" /> משימה חדשה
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
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : !tasks || tasks.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground text-sm">אין משימות פתוחות כרגע.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {tasks.map((task) => (
                    <div key={task.id} className="group flex flex-col gap-2 p-4 rounded-lg bg-white border border-muted hover:border-primary/20 transition-all relative shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className={cn("text-sm font-bold", task.status === 'Completed' ? "line-through opacity-50" : "")}>
                          {task.title}
                        </h4>
                        <Badge className={cn("text-[10px]", getPriorityColor(task.priority))}>
                          {task.priority === 'High' ? 'דחוף' : task.priority === 'Medium' ? 'בינוני' : 'נמוך'}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between mt-auto pt-2">
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {format(new Date(task.createdAt), 'dd/MM/yyyy')}
                        </span>
                        {task.status !== 'Completed' && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 text-xs text-actual hover:bg-actual/10 gap-1"
                            onClick={() => setCompletingTaskId(task.id)}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            סיום משימה
                          </Button>
                        )}
                      </div>
                      {task.status === 'Completed' && task.completionNote && (
                        <p className="text-[10px] text-muted-foreground mt-1 italic border-r-2 border-muted pr-2">
                          הערה: {task.completionNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Announcements and Events Section */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Updates and Announcements */}
        <Card className="md:col-span-2 border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-xl font-bold">
              <Megaphone className="h-6 w-6 text-accent" />
              עדכונים והודעות
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/bulletin" className="flex items-center gap-1">
                לכל ההודעות <ChevronLeft className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {isAnnouncementsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : announcements?.length === 0 ? (
              <p className="text-center py-12 text-muted-foreground">אין הודעות חדשות להצגה.</p>
            ) : (
              <div className="grid gap-4">
                {announcements?.map((item) => (
                  <div key={item.id} className={cn("p-4 rounded-xl border-r-4 transition-all relative group shadow-sm bg-white", item.urgent ? "border-expense bg-red-50/30" : "border-primary/40 hover:bg-muted/30")}>
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-3">
                        <span className={cn("p-2 rounded-lg", getCategoryColor(item.category))}>
                          {getCategoryIcon(item)}
                        </span>
                        <h3 className="font-bold text-base">{item.title}</h3>
                      </div>
                      {item.urgent && (
                        <Badge variant="destructive" className="animate-pulse gap-1">
                          <Bell className="h-3 w-3" /> דחוף
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 pr-12">{item.content}</p>
                    <div className="flex items-center mt-3 pt-3 border-t border-muted/50">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        פורסם ב: {format(new Date(item.postDate || ''), 'dd/MM/yyyy')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Events Calendar Widget */}
        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-xl font-bold">
              <CalendarDays className="h-6 w-6 text-primary" />
              לוח אירועים
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/events" className="flex items-center gap-1">
                הכל <ChevronLeft className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {isEventsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : !events || events.length === 0 ? (
              <p className="text-center py-12 text-muted-foreground text-sm">אין אירועים קרובים.</p>
            ) : (
              <div className="space-y-4">
                {events.map((event) => (
                  <div key={event.id} className="flex gap-4 p-4 rounded-xl bg-white border border-muted hover:border-primary/20 transition-all shadow-sm">
                    <div className="flex flex-col items-center justify-center bg-primary/10 text-primary rounded-lg min-w-[54px] p-2 h-fit">
                      <span className="text-[10px] font-bold uppercase">{format(new Date(event.startDate), "MMM", { locale: he })}</span>
                      <span className="text-2xl font-black">{format(new Date(event.startDate), "d")}</span>
                    </div>
                    <div className="flex flex-col gap-1 justify-center">
                      <h4 className="text-sm font-bold leading-tight line-clamp-1">{event.title}</h4>
                      <div className="flex flex-col gap-1 text-[10px] text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3 w-3" />
                          <span>{format(new Date(event.startDate), "HH:mm")}</span>
                        </div>
                        {event.location && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3 w-3" />
                            <span className="truncate max-w-[120px]">{event.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button variant="outline" className="w-full mt-6 text-xs font-bold border-primary text-primary" asChild>
              <Link href="/events">מעבר ללוח המלא</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Task Completion Dialog */}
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
