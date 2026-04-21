
"use client";

import { useState, useEffect, useMemo } from "react";
import { Announcement, CommitteeTask, CommunityEvent, Transaction } from "@/lib/types";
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
  Lock,
  CheckSquare,
  Plus,
  CalendarDays,
  Users,
  Home,
  MessageSquare,
  Terminal,
  ExternalLink,
  Code
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { 
  useCollection, 
  useDoc,
  useFirestore, 
  useMemoFirebase, 
  useUser, 
  addDocumentNonBlocking, 
  updateDocumentNonBlocking,
  setDocumentNonBlocking
} from "@/firebase";
import { collection, query, orderBy, limit, doc, serverTimestamp } from "firebase/firestore";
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
import { FinancialOverview } from "@/components/budget/FinancialOverview";
import { TransactionList } from "@/components/budget/TransactionList";
import { ImportActions } from "@/components/budget/ImportActions";
import { filterAndProcessTransactions, generateProjectedIncomes } from "@/lib/finance-utils";

export default function DashboardPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

  // Identity logic: Fetch profile and check role
  const profileRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profile } = useDoc(profileRef);
  const isCommitteeMember = profile?.role === 'CommunityLeader' || profile?.role === 'Admin';

  // Budget State
  const [allBaseTransactions, setAllBaseTransactions] = useState<Transaction[]>([]);
  const [processedTransactions, setProcessedTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    const projections = generateProjectedIncomes(new Date().getFullYear());
    setProcessedTransactions(projections);
  }, []);

  const handleImport = (newTransactions: Transaction[]) => {
    setAllBaseTransactions(prev => {
      const updated = [...prev, ...newTransactions];
      const bankImports = updated.filter(t => t.source === 'bank');
      const processed = filterAndProcessTransactions(updated, bankImports);
      setProcessedTransactions(processed);
      return updated;
    });
  };

  const logoImage = PlaceHolderImages.find(img => img.id === 'ezer-logo');

  // Firestore Subscriptions
  const announcementsQuery = useMemoFirebase(() => {
    if (!db) return null;
    // Bulletin board posts are public in rules, so we don't need to wait for user auth
    return query(collection(db, "bulletin_board_posts"), orderBy("postDate", "desc"), limit(5));
  }, [db]);

  const { data: announcements, isLoading: isAnnouncementsLoading } = useCollection<Announcement>(announcementsQuery);

  const tasksQuery = useMemoFirebase(() => {
    // CRITICAL: We only query committee_tasks if we have a user and we know they are a committee member.
    // This prevents the "Missing or insufficient permissions" error on initial load.
    if (!db || !user || !isCommitteeMember) return null;
    return query(collection(db, "committee_tasks"), orderBy("createdAt", "desc"), limit(10));
  }, [db, user, isCommitteeMember]);

  const { data: tasks, isLoading: isTasksLoading } = useCollection<CommitteeTask>(tasksQuery);

  const eventsQuery = useMemoFirebase(() => {
    if (!db) return null;
    // Events are public in rules
    return query(collection(db, "events"), orderBy("startDate", "asc"), limit(5));
  }, [db]);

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
    if (!db || !isCommitteeMember) return;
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
    toast({ title: "משימה התווספה", description: "המשימה נשמרה בהצלחה." });
  };

  const handleCompleteTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!db || !completingTaskId || !isCommitteeMember) return;
    const formData = new FormData(e.currentTarget);
    updateDocumentNonBlocking(doc(db, "committee_tasks", completingTaskId), {
      status: "Completed",
      completionNote: formData.get("completionNote") as string || ""
    });
    setCompletingTaskId(null);
    toast({ title: "המשימה הושלמה", description: "סטטוס המשימה עודכן ל'הושלם'." });
  };

  const handleBecomeCommitteeMember = () => {
    if (!user || !db) return;
    setDocumentNonBlocking(doc(db, 'users', user.uid), {
      id: user.uid,
      email: user.email || 'anon@ezer.org',
      firstName: 'משתמש',
      lastName: 'ועד',
      role: 'CommunityLeader',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, { merge: true });
    toast({ title: "הצלחה", description: "הוגדרת כחבר ועד לצורך הדגמה." });
  };

  const quickLinks = [
    { title: "מוקד המועצה (106)", icon: Phone, href: "tel:088509106", color: "bg-blue-50 text-blue-600", description: "דיווח על תקלות 24/7" },
    { title: "פתיחת קריאה במוקד", icon: ClipboardList, href: "https://www.beer-tuvia.org.il/331/", color: "bg-green-50 text-green-600", description: "מערכת פניות דיגיטלית" },
    { title: "הפקת אישור תושב", icon: FileText, href: "https://eprmuni.co.il/#/residentConfirmSimple", color: "bg-purple-50 text-purple-600", description: "הפקת אישור רשמי" },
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
            {!isCommitteeMember && (
              <Button variant="ghost" size="sm" className="w-fit text-[10px] mt-2 opacity-20 hover:opacity-100" onClick={handleBecomeCommitteeMember}>
                כניסת חבר ועד (הדגמה)
              </Button>
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue="useful-info" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto bg-white p-2 border-none shadow-sm rounded-xl">
          <TabsTrigger value="committee" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Lock className="h-4 w-4" />
            מידע לשימוש הוועד
          </TabsTrigger>
          <TabsTrigger value="contact" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white">
            <MessageSquare className="h-4 w-4" />
            פנייה לוועד
          </TabsTrigger>
          <TabsTrigger value="youth" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Users className="h-4 w-4" />
            ילדים ונוער
          </TabsTrigger>
          <TabsTrigger value="about" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Home className="h-4 w-4" />
            על היישוב
          </TabsTrigger>
          <TabsTrigger value="useful-info" className="gap-2 py-3 data-[state=active]:bg-primary data-[state=active]:text-white">
            <Info className="h-4 w-4" />
            מידע שימושי
          </TabsTrigger>
        </TabsList>

        <TabsContent value="useful-info" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickLinks.map((link, idx) => (
              <a key={idx} href={link.href} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center p-6 rounded-xl bg-white border border-transparent hover:border-primary/20 hover:shadow-md transition-all gap-3 group text-center">
                <div className={cn("p-4 rounded-full transition-transform group-hover:scale-110", link.color)}>
                  <link.icon className="h-6 w-6" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-foreground">{link.title}</span>
                  <span className="text-[10px] text-muted-foreground">{link.description}</span>
                </div>
              </a>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="committee" className="mt-4 space-y-6">
          {!isCommitteeMember ? (
            <Card className="border-none shadow-md bg-white p-12 text-center flex flex-col items-center gap-4">
              <Lock className="h-12 w-12 text-muted-foreground opacity-20" />
              <h3 className="text-xl font-bold">אזור ניהול סגור</h3>
              <p className="text-muted-foreground">הגישה ללשונית זו מותרת לחברי ועד מורשים בלבד.</p>
            </Card>
          ) : (
            <>
              {/* Deployment Help Section for Admin */}
              <Card className="border-none shadow-md bg-accent/5 border-r-4 border-accent">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Terminal className="h-4 w-4" />
                    מדריך פריסה לרשת (Deployment)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs text-muted-foreground">כדי להעלות את האתר, פתח את ה-<b>Terminal</b> (למטה) והרצץ את הפקודות הבאות:</p>
                  <div className="bg-zinc-950 p-4 rounded-lg font-mono text-[10px] text-zinc-300 space-y-2 overflow-x-auto" dir="ltr">
                    <div>git init</div>
                    <div>git add .</div>
                    <div>git commit -m "update dashboard"</div>
                    <div className="text-zinc-500 italic"># החלף את הכתובת הבאה בכתובת שקיבלת מ-GitHub</div>
                    <div>git remote add origin https://github.com/USER/REPO.git</div>
                    <div>git push -u origin main</div>
                  </div>
                  <div className="flex gap-4">
                    <Button variant="outline" size="sm" className="gap-2 text-[10px]" asChild>
                      <a href="https://github.com/new" target="_blank" rel="noopener noreferrer">
                        <Plus className="h-3 w-3" /> יצירת פרויקט ב-GitHub
                      </a>
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2 text-[10px]" asChild>
                      <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3 w-3" /> מעבר ל-Firebase Console
                      </a>
                    </Button>
                  </div>
                </CardContent>
              </Card>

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
                        <DialogHeader><DialogTitle>הוספת משימה לוועד</DialogTitle></DialogHeader>
                        <div className="grid gap-4 py-4">
                          <div className="grid gap-2">
                            <Label htmlFor="title">כותרת המשימה</Label>
                            <Input id="title" name="title" required />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="description">תיאור (אופציונלי)</Label>
                            <Textarea id="description" name="description" />
                          </div>
                          <div className="grid gap-2">
                            <Label htmlFor="priority">דחיפות</Label>
                            <Select name="priority" defaultValue="Low">
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Low">נמוכה</SelectItem>
                                <SelectItem value="Medium">בינונית</SelectItem>
                                <SelectItem value="High">גבוהה</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <DialogFooter><Button type="submit" className="w-full">שמור משימה</Button></DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {isTasksLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {tasks && tasks.length > 0 ? tasks.map(task => (
                        <div key={task.id} className="flex flex-col gap-2 p-4 rounded-lg bg-white border border-muted hover:border-primary/20 shadow-sm">
                          <div className="flex items-start justify-between">
                            <h4 className={cn("text-sm font-bold", task.status === 'Completed' ? "line-through opacity-50" : "")}>{task.title}</h4>
                            <Badge className={cn("text-[10px]", getPriorityColor(task.priority))}>{task.priority}</Badge>
                          </div>
                          <div className="flex items-center justify-between mt-auto">
                            <span className="text-[10px] text-muted-foreground">{format(new Date(task.createdAt), 'dd/MM/yyyy')}</span>
                            {task.status !== 'Completed' && (
                              <Button variant="ghost" size="sm" className="h-8 text-xs text-actual" onClick={() => setCompletingTaskId(task.id)}>סיום</Button>
                            )}
                          </div>
                        </div>
                      )) : (
                        <p className="text-center py-8 text-muted-foreground text-sm col-span-2">אין משימות פתוחות כרגע.</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="flex flex-col gap-6">
                <FinancialOverview transactions={processedTransactions} />
                <div className="flex flex-col gap-4">
                  <h3 className="text-lg font-semibold">ייבוא נתונים וסנכרון</h3>
                  <ImportActions onImport={handleImport} />
                </div>
                <TransactionList transactions={processedTransactions} />
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="contact" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle className="text-xl font-bold">פנייה ישירה לוועד</CardTitle>
                </CardHeader>
                <CardContent>
                  <form className="space-y-4">
                    <div className="grid gap-2">
                      <Label htmlFor="subject">נושא הפנייה</Label>
                      <Input id="subject" placeholder="למשל: תלונה על רעש, הצעת ייעול" />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="msg">תוכן הפנייה</Label>
                      <Textarea id="msg" placeholder="כתוב כאן..." className="min-h-[100px]" />
                    </div>
                    <Button className="w-full bg-accent text-white">שלח פנייה</Button>
                  </form>
                </CardContent>
             </Card>
             <div className="flex flex-col gap-4">
                <Card className="border-none shadow-md bg-accent/5">
                  <CardContent className="p-6 flex items-center gap-4">
                    <Phone className="h-8 w-8 text-accent" />
                    <div>
                      <h4 className="font-bold">מזכירות היישוב</h4>
                      <p className="text-sm text-muted-foreground">מענה טלפוני בימים א-ה, 08:00-16:00</p>
                    </div>
                  </CardContent>
                </Card>
             </div>
          </div>
        </TabsContent>

        <TabsContent value="youth" className="mt-4">
           <div className="grid gap-6 md:grid-cols-2">
              <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    תנועת נוער
                  </CardTitle>
                </CardHeader>
                <CardContent>
                   <p className="text-sm text-muted-foreground">מרכז כפרי עזר מפעיל פעילות נוער ענפה בשיתוף תנועות הנוער. הפעילות מתקיימת בימי שלישי ושבת במועדון הנוער.</p>
                </CardContent>
              </Card>
              <Card className="border-none shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PartyPopper className="h-5 w-5 text-accent" />
                    פעילויות העשרה
                  </CardTitle>
                </CardHeader>
                <CardContent>
                   <p className="text-sm text-muted-foreground">חוגים, סדנאות ואירועי שיא לילדים ונוער לאורך כל השנה.</p>
                </CardContent>
              </Card>
           </div>
        </TabsContent>

        <TabsContent value="about" className="mt-4">
           <Card className="border-none shadow-md bg-white p-8">
              <div className="flex flex-col md:flex-row gap-8 items-center">
                 <div className="relative h-64 w-full md:w-1/2 rounded-xl overflow-hidden shrink-0">
                    <Image src="https://picsum.photos/seed/ezer_about/800/600" alt="עזר" fill className="object-cover" />
                 </div>
                 <div className="flex flex-col gap-4">
                    <h3 className="text-2xl font-bold text-primary">אודות מרכז כפרי עזר</h3>
                    <p className="text-muted-foreground leading-relaxed">
                      עזר הוא מרכז כפרי במועצה אזורית באר טוביה, שהוקם בשנת 1966. היישוב משמש כמרכז שירותים ליישובי הסביבה ומונה מאות משפחות בקהילה חמה ותוססת.
                    </p>
                    <div className="grid grid-cols-2 gap-4 mt-2">
                       <div className="p-4 rounded-lg bg-muted/30">
                          <span className="block text-xl font-bold">1966</span>
                          <span className="text-xs text-muted-foreground">שנת הקמה</span>
                       </div>
                       <div className="p-4 rounded-lg bg-muted/30">
                          <span className="block text-xl font-bold">~800</span>
                          <span className="text-xs text-muted-foreground">תושבים</span>
                       </div>
                    </div>
                 </div>
              </div>
           </Card>
        </TabsContent>
      </Tabs>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2 border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-xl font-bold">
              <Megaphone className="h-6 w-6 text-accent" />
              עדכונים והודעות
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/bulletin" className="flex items-center gap-1">לכל ההודעות <ChevronLeft className="h-4 w-4" /></Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {isAnnouncementsLoading ? <Loader2 className="h-8 w-8 animate-spin mx-auto" /> : (
              <div className="grid gap-4">
                {announcements?.map(item => (
                  <div key={item.id} className={cn("p-4 rounded-xl border-r-4 shadow-sm bg-white", item.urgent ? "border-expense bg-red-50/30" : "border-primary/40")}>
                    <div className="flex justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className={cn("p-2 rounded-lg", getCategoryColor(item.category))}>{getCategoryIcon(item)}</span>
                        <h3 className="font-bold">{item.title}</h3>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{item.content}</p>
                    <span className="text-[10px] text-muted-foreground mt-2 block">{format(new Date(item.postDate || ''), 'dd/MM/yyyy')}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-xl font-bold">
              <CalendarDays className="h-6 w-6 text-primary" />
              לוח אירועים
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isEventsLoading ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : (
              <div className="space-y-4">
                {events?.map(event => (
                  <div key={event.id} className="flex gap-4 p-4 rounded-xl bg-white border border-muted shadow-sm">
                    <div className="flex flex-col items-center justify-center bg-primary/10 text-primary rounded-lg min-w-[54px] p-2">
                      <span className="text-[10px] font-bold">{format(new Date(event.startDate), "MMM")}</span>
                      <span className="text-2xl font-black">{format(new Date(event.startDate), "d")}</span>
                    </div>
                    <div className="flex flex-col gap-1 justify-center">
                      <h4 className="text-sm font-bold line-clamp-1">{event.title}</h4>
                      <span className="text-[10px] text-muted-foreground">{format(new Date(event.startDate), "HH:mm")}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button variant="outline" className="w-full mt-6" asChild><Link href="/events">ללוח המלא</Link></Button>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!completingTaskId} onOpenChange={(open) => !open && setCompletingTaskId(null)}>
        <DialogContent className="sm:max-w-[425px]" dir="rtl">
          <form onSubmit={handleCompleteTask}>
            <DialogHeader><DialogTitle>סיום משימה</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-4">
              <Label htmlFor="completionNote">הערת סיום (אופציונלי)</Label>
              <Textarea id="completionNote" name="completionNote" />
            </div>
            <DialogFooter><Button type="submit" className="w-full bg-actual text-white">סימון כבוצעה</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
