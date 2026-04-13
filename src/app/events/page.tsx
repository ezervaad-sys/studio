
"use client";

import { useState, useMemo } from "react";
import { CommunityEvent } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  CalendarDays, 
  MapPin, 
  Clock, 
  Plus, 
  Trash2, 
  Loader2, 
  Info,
  PartyPopper,
  Users,
  Music,
  Tent
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  useCollection, 
  useDoc,
  useFirestore, 
  useMemoFirebase,
  addDocumentNonBlocking,
  deleteDocumentNonBlocking,
  useUser
} from "@/firebase";
import { collection, query, orderBy, doc } from "firebase/firestore";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function EventsCalendarPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Identity logic: Only committee members can manage events
  const profileRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: profile } = useDoc(profileRef);
  const isCommitteeMember = profile?.role === 'CommunityLeader' || profile?.role === 'Admin';

  // Firestore Subscription for Events
  const eventsQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, "events"), orderBy("startDate", "asc"));
  }, [db]);

  const { data: events, isLoading } = useCollection<CommunityEvent>(eventsQuery);

  const getCategoryIcon = (category: CommunityEvent['category']) => {
    switch (category) {
      case 'Holiday': return <Tent className="h-4 w-4" />;
      case 'Culture': return <Music className="h-4 w-4" />;
      case 'Meeting': return <Users className="h-4 w-4" />;
      case 'Youth': return <PartyPopper className="h-4 w-4" />;
      default: return <CalendarDays className="h-4 w-4" />;
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'Holiday': return 'חג ומועד';
      case 'Culture': return 'תרבות ופנאי';
      case 'Meeting': return 'מפגש ועד/קהילה';
      case 'Youth': return 'נוער וילדים';
      default: return 'כללי';
    }
  };

  const handleAddEvent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !db || !isCommitteeMember) return;

    const formData = new FormData(e.currentTarget);
    const newEvent = {
      title: formData.get("title") as string,
      description: formData.get("description") as string || "",
      startDate: formData.get("startDate") as string,
      endDate: formData.get("endDate") as string || null,
      location: formData.get("location") as string || "מרכז כפרי עזר",
      category: formData.get("category") as any,
      authorId: user.uid,
      createdAt: new Date().toISOString(),
    };

    addDocumentNonBlocking(collection(db, "events"), newEvent);
    setIsDialogOpen(false);
    toast({ title: "אירוע התווסף", description: "האירוע נשמר בהצלחה בלוח השנה." });
  };

  const handleDeleteEvent = (id: string) => {
    if (db && isCommitteeMember) {
      deleteDocumentNonBlocking(doc(db, "events", id));
      toast({ title: "אירוע נמחק", description: "האירוע הוסר מלוח השנה." });
    }
  };

  return (
    <div className="flex flex-col gap-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
            <CalendarDays className="h-8 w-8 text-accent" />
            לוח אירועים
          </h1>
          <p className="text-muted-foreground">כל מה שקורה במרכז כפרי עזר - תרבות, חגים ופעילויות קהילתיות.</p>
        </div>

        {isCommitteeMember && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-accent hover:bg-accent/90 text-white w-fit">
                <Plus className="ml-2 h-4 w-4" />
                הוסף אירוע חדש
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]" dir="rtl">
              <form onSubmit={handleAddEvent}>
                <DialogHeader>
                  <DialogTitle>הוספת אירוע חדש לקהילה</DialogTitle>
                  <DialogDescription>מלא את פרטי האירוע שיוצג לכל התושבים בלוח האירועים.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="title">שם האירוע</Label>
                    <Input id="title" name="title" placeholder="למשל: הדלקת נרות קהילתית" required />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="description">תיאור האירוע</Label>
                    <Textarea id="description" name="description" placeholder="ספר על האירוע..." />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="startDate">תאריך ושעת התחלה</Label>
                      <Input id="startDate" name="startDate" type="datetime-local" required />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="endDate">תאריך ושעת סיום</Label>
                      <Input id="endDate" name="endDate" type="datetime-local" />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="location">מיקום</Label>
                    <Input id="location" name="location" placeholder="למשל: מועדון היישוב" />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="category">קטגוריה</Label>
                    <Select name="category" defaultValue="General">
                      <SelectTrigger><SelectValue placeholder="בחר קטגוריה" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="General">כללי</SelectItem>
                        <SelectItem value="Holiday">חג ומועד</SelectItem>
                        <SelectItem value="Culture">תרבות ופנאי</SelectItem>
                        <SelectItem value="Youth">נוער וילדים</SelectItem>
                        <SelectItem value="Meeting">מפגש ועד/קהילה</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="w-full">פרסם אירוע</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">טוען אירועים...</p>
        </div>
      ) : !events || events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-4 bg-white rounded-xl shadow-sm border border-dashed">
          <CalendarDays className="h-12 w-12 opacity-20" />
          <p className="text-lg">אין אירועים קרובים בלוח השנה.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <Card key={event.id} className="overflow-hidden border-none shadow-md hover:shadow-xl transition-all group flex flex-col">
              <CardHeader className="pb-4 bg-muted/20 relative">
                {isCommitteeMember && (
                  <div className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="destructive" size="icon" className="h-7 w-7 rounded-full" onClick={() => handleDeleteEvent(event.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                <div className="flex items-center gap-2 mb-2">
                   <Badge variant="outline" className="bg-white/80 backdrop-blur-sm gap-1 text-[10px] font-bold">
                    {getCategoryIcon(event.category)}
                    {getCategoryLabel(event.category)}
                   </Badge>
                </div>
                <CardTitle className="text-xl font-bold">{event.title}</CardTitle>
                <CardDescription className="line-clamp-2 mt-2">{event.description}</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 flex-1 space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  <span className="font-medium">
                    {format(new Date(event.startDate), 'dd/MM/yyyy')}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4 text-primary" />
                  <span>
                    {format(new Date(event.startDate), "HH:mm")}
                    {event.endDate && ` - ${format(new Date(event.endDate), "HH:mm")}`}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span>{event.location}</span>
                </div>
              </CardContent>
              <CardFooter className="pt-4 border-t bg-muted/5">
                <Button variant="ghost" className="w-full text-xs font-bold text-primary">
                  פרטים נוספים
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
