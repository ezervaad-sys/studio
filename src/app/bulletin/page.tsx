
"use client";

import { useState, useMemo } from "react";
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
  Trash2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import Image from "next/image";

const mockAnnouncements: (Announcement & { imageUrl: string })[] = [
  {
    id: '1',
    title: 'ערב קהילתי בנושא תכנון עתידי',
    content: 'תושבים יקרים, אנו מזמינים אתכם לערב פתוח שבו נציג את תוכנית הפיתוח של השטחים הירוקים ביישוב. הנוכחות חשובה!',
    date: '2024-03-25',
    urgent: false,
    category: 'Event',
    imageUrl: 'https://picsum.photos/seed/event1/600/400'
  },
  {
    id: '2',
    title: 'הפסקת מים יזומה - רחוב האורן',
    content: 'עקב עבודות תשתית דחופות, תתבצע הפסקת מים ברחוב האורן ביום שני הקרוב בין השעות 08:00 ל-12:00.',
    date: '2024-03-18',
    urgent: true,
    category: 'Infrastructure',
    imageUrl: 'https://picsum.photos/seed/water1/600/400'
  },
  {
    id: '5',
    title: 'איסוף גזם ופסולת גינון',
    content: 'תושבים יקרים, איסוף הגזם השבועי יתקיים ביום שלישי. נא להוציא את הגזם בערב שלפני בתוך שקים או בערימות מסודרות.',
    date: '2024-03-20',
    urgent: false,
    category: 'Infrastructure',
    imageUrl: 'https://picsum.photos/seed/garden1/600/400'
  },
  {
    id: '3',
    title: 'הנחיות ביטחון חדשות',
    content: 'לאור המצב, צוות הביטחון מרענן את ההנחיות. אנא וודאו כי כל האורחים נרשמים מראש במוקד.',
    date: '2024-03-15',
    urgent: true,
    category: 'Security',
    imageUrl: 'https://picsum.photos/seed/sec1/600/400'
  },
  {
    id: '4',
    title: 'רישום לחוגי הקיץ',
    content: 'הרישום לחוגי הקיץ לילדים נפתח! פרטים נוספים באתר המתנ"ס ובמזכירות.',
    date: '2024-03-10',
    urgent: false,
    category: 'General',
    imageUrl: 'https://picsum.photos/seed/gen1/600/400'
  }
];

export default function BulletinBoardPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const filteredItems = useMemo(() => {
    return mockAnnouncements.filter(item => {
      const matchesSearch = item.title.includes(searchTerm) || item.content.includes(searchTerm);
      const matchesCategory = activeCategory === "All" || item.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, activeCategory]);

  const getCategoryIcon = (item: Announcement) => {
    const title = item.title.toLowerCase();
    const content = item.content.toLowerCase();
    
    // מנגנון זיהוי אייקון לפי מילות מפתח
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
        <Button className="bg-accent hover:bg-accent/90 text-white w-fit">
          <Plus className="ml-2 h-4 w-4" />
          הוסף מודעה (מנהל)
        </Button>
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
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm("")}
              className="absolute left-3 top-1/2 -translate-y-1/2"
            >
              <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
            </button>
          )}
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

      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-4">
          <Info className="h-12 w-12 opacity-20" />
          <p className="text-lg">לא נמצאו מודעות העונות על החיפוש שלך.</p>
          <Button variant="outline" onClick={() => {setSearchTerm(""); setActiveCategory("All");}}>אפס פילטרים</Button>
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
                    <Bell className="h-3 w-3" />
                    דחוף
                  </Badge>
                </div>
              )}
              
              <div className="relative h-48 w-full overflow-hidden">
                <Image 
                  src={item.imageUrl} 
                  alt={item.title}
                  fill
                  className="object-cover transition-transform group-hover:scale-110"
                  data-ai-hint={item.category.toLowerCase()}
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
                    {item.date}
                  </span>
                </div>
                <CardTitle className="text-lg font-bold leading-tight group-hover:text-primary transition-colors flex items-start gap-2">
                   <span className={cn("p-1.5 rounded-md shrink-0 mt-0.5", getCategoryColor(item.category))}>
                    {getCategoryIcon(item)}
                   </span>
                  {item.title}
                </CardTitle>
              </CardHeader>
              
              <CardContent className="pt-0 flex-1">
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                  {item.content}
                </p>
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
