
"use client";

import { useState, useMemo, useEffect } from "react";
import { Announcement } from "@/lib/types";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Megaphone, 
  Calendar, 
  ShieldAlert, 
  Info, 
  Plus, 
  Search, 
  X, 
  Bell, 
  Construction, 
  PartyPopper,
  Sprout,
  Droplets,
  Zap,
  Trash2,
  Loader2,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { 
  useCollection, 
  useFirestore, 
  useMemoFirebase,
  addDocumentNonBlocking,
  deleteDocumentNonBlocking,
  useUser
} from "@/firebase";
import { collection, doc, query, orderBy } from "firebase/firestore";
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
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

export default function BulletinBoardPage() {
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Firestore Subscription
  const announcementsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, "bulletin_board_posts"), orderBy("postDate", "desc"));
  }, [db, user]);

  const { data: announcements, isLoading } = useCollection<Announcement>(announcementsQuery);

  // Auto-cleanup logic: Delete posts 24h after their expirationDate
  useEffect(() => {
    if (announcements && user && db) {
      const now = new Date();
      announcements.forEach(post => {
        if (post.expirationDate) {
          const expiration = new Date(post.expirationDate);
          // 24 hours after expiration
          const cleanupTime = new Date(expiration.getTime() + 24 * 60 * 60 * 1000);
          
          if (now > cleanupTime) {
            deleteDocumentNonBlocking(doc(db, "bulletin_board_posts", post.id));
          }
        }
      });
    }
  }, [announcements, user, db]);

  const filteredItems = useMemo(() => {
    if (!announcements) return [];
    const now = new Date();
    
    return announcements.filter(item => {
      // Client-side filtering for expired posts (even before cleanup)
      if (item.expirationDate) {
        const expiration = new Date(item.expirationDate);
        const cleanupTime = new Date(expiration.getTime() + 24 * 60 * 60 * 1000);
        if (now > cleanupTime) return false;
      }

      const matchesSearch = item.title.includes(searchTerm) || item.content.includes(searchTerm);
      const matchesCategory = activeCategory === "All" || item.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, activeCategory, announcements]);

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

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'Security': return 'ביטחון';
      case 'Infrastructure': return 'תשתית';
      case 'Event': return 'אירוע';
      case 'General': return 'כללי';
      default: return 'הכל';
    }
  };

  const handleAddAnnouncement = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      toast({ variant: "destructive", title: "שגיאה", description: "עליך להיות מחובר כדי לפרסם הודעה." });
      return;
    }

    const formData = new FormData(e.currentTarget);
    
    const newPost = {
      title: formData.get("title") as string,
      content: formData.get("content") as string,
      category: formData.get("category") as any,
      urgent: formData.get("urgent") === "true",
      expirationDate: formData.get("expirationDate") as string || null,
      postDate: new Date().toISOString(),
      status: "Published",
      authorId: user.uid,
      isPinned: false
    };

    if (db) {
      addDocumentNonBlocking(collection(db, "bulletin_board_posts"), newPost);
      setIsDialogOpen(false);
      toast({ title: "הודעה פורסמה", description: "ההודעה התווספה ללוח המודעות בהצלחה." });
    }
  };

  const handleDelete = (id: string) => {
    if (db) {
      deleteDocumentNonBlocking(doc(db, "bulletin_board_posts", id));
      toast({ title: "הודעה נמחקה", description: "ההודעה הוסרה מלוח המודעות." });
    }
  };

  return (
    <div className="flex flex-col gap-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
            <Megaphone className="h-8 w-8 text-accent" />
            לוח מודעות היישוב
          </h1>
          <p className="text-muted-foreground">כל העדכונים וההודעות הרשמיות של ועד היישוב לתושבים.</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-accent hover:bg-accent/90 text-white w-fit">
              <Plus className="ml-2 h-4 w-4" />
              הוסף מודעה חדשה
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]" dir="rtl">
            <form onSubmit={handleAddAnnouncement}>
              <DialogHeader>
                <DialogTitle>פרסום מודעה חדשה</DialogTitle>
                <DialogDescription>מלא את פרטי ההודעה שתוצג לכל תושבי היישוב.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="title">כותרת המודעה</Label>
                  <Input id="title" name="title" placeholder="למשל: עדכון בנושא איסוף גזם" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="content">תוכן ההודעה</Label>
                  <Textarea id="content" name="content" placeholder="פרט כאן את תוכן המודעה..." required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="category">קטגוריה</Label>
                    <Select name="category" defaultValue="General">
                      <SelectTrigger><SelectValue placeholder="בחר קטגוריה" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="General">כללי</SelectItem>
                        <SelectItem value="Security">ביטחון</SelectItem>
                        <SelectItem value="Infrastructure">תשתית</SelectItem>
                        <SelectItem value="Event">אירוע</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="urgent">דחיפות</Label>
                    <Select name="urgent" defaultValue="false">
                      <SelectTrigger><SelectValue placeholder="בחר דחיפות" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="false">רגיל</SelectItem>
                        <SelectItem value="true">דחוף 🔥</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="expirationDate">תוקף המודעה (תמחק יום לאחר מכן)</Label>
                  <Input id="expirationDate" name="expirationDate" type="date" />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full bg-primary">פרסם הודעה</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center">
        <div className="relative w-full md:max-w-sm">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="חפש מודעות..." 
            className="pr-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <Tabs defaultValue="All" className="w-full md:w-auto" onValueChange={setActiveCategory}>
          <TabsList className="bg-muted/50">
            <TabsTrigger value="All">הכל</TabsTrigger>
            <TabsTrigger value="Security">ביטחון</TabsTrigger>
            <TabsTrigger value="Infrastructure">תשתית</TabsTrigger>
            <TabsTrigger value="Event">אירועים</TabsTrigger>
            <TabsTrigger value="General">כללי</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">טוען הודעות...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-4">
          <Info className="h-12 w-12 opacity-20" />
          <p className="text-lg">לא נמצאו מודעות.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <Card key={item.id} className={cn(
              "flex flex-col overflow-hidden border-none shadow-md transition-all hover:shadow-xl group relative",
              item.urgent ? "ring-2 ring-expense ring-offset-2" : ""
            )}>
              {item.urgent && (
                <div className="absolute top-4 left-4 z-20 animate-pulse">
                  <Badge variant="destructive" className="flex items-center gap-1 shadow-lg">
                    <Bell className="h-3 w-3" /> דחוף
                  </Badge>
                </div>
              )}
              
              <div className="absolute top-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="destructive" size="icon" className="h-8 w-8 rounded-full shadow-lg" onClick={() => handleDelete(item.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="relative h-48 w-full overflow-hidden">
                <Image 
                  src={`https://picsum.photos/seed/${item.id}/600/400`} 
                  alt={item.title}
                  fill
                  className="object-cover transition-transform group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-3 right-3">
                  <Badge variant="secondary" className={cn("text-xs backdrop-blur-md border-none", getCategoryColor(item.category))}>
                    <span className="flex items-center gap-1.5 font-bold">
                      {getCategoryIcon(item)}
                      {getCategoryLabel(item.category)}
                    </span>
                  </Badge>
                </div>
              </div>
              
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(item.postDate || '').toLocaleDateString('he-IL')}
                  </span>
                  {item.expirationDate && (
                    <span className="text-[10px] text-orange-600 font-bold flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      בתוקף עד: {new Date(item.expirationDate).toLocaleDateString('he-IL')}
                    </span>
                  )}
                </div>
                <CardTitle className="text-lg font-bold leading-tight group-hover:text-primary transition-colors flex items-start gap-2">
                   <span className={cn("p-1.5 rounded-md shrink-0 mt-0.5", getCategoryColor(item.category))}>
                    {getCategoryIcon(item)}
                   </span>
                  {item.title}
                </CardTitle>
              </CardHeader>
              
              <CardContent className="pt-0 flex-1">
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{item.content}</p>
              </CardContent>
              
              <CardFooter className="pt-4 pb-4 border-t bg-muted/5">
                <Button variant="ghost" size="sm" className="w-full text-xs text-primary font-semibold hover:bg-primary/5">
                  קרא עוד ופרטים נוספים
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
