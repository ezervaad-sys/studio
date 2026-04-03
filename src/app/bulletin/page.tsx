"use client";

import { useState } from "react";
import { Announcement } from "@/lib/types";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Megaphone, Calendar, ShieldAlert, Hammer, Info, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

const mockAnnouncements: Announcement[] = [
  {
    id: '1',
    title: 'ערב קהילתי בנושא תכנון עתידי',
    content: 'תושבים יקרים, אנו מזמינים אתכם לערב פתוח שבו נציג את תוכנית הפיתוח של השטחים הירוקים ביישוב. הנוכחות חשובה!',
    date: '2024-03-25',
    urgent: false,
    category: 'Event'
  },
  {
    id: '2',
    title: 'הפסקת מים יזומה - רחוב האורן',
    content: 'עקב עבודות תשתית דחופות, תתבצע הפסקת מים ברחוב האורן ביום שני הקרוב בין השעות 08:00 ל-12:00.',
    date: '2024-03-18',
    urgent: true,
    category: 'Infrastructure'
  },
  {
    id: '3',
    title: 'הנחיות ביטחון חדשות',
    content: 'לאור המצב, צוות הביטחון מרענן את ההנחיות. אנא וודאו כי כל האורחים נרשמים מראש במוקד.',
    date: '2024-03-15',
    urgent: true,
    category: 'Security'
  },
  {
    id: '4',
    title: 'רישום לחוגי הקיץ',
    content: 'הרישום לחוגי הקיץ לילדים נפתח! פרטים נוספים באתר המתנ"ס ובמזכירות.',
    date: '2024-03-10',
    urgent: false,
    category: 'General'
  }
];

export default function BulletinBoardPage() {
  const [items] = useState<Announcement[]>(mockAnnouncements);

  const getCategoryIcon = (category: Announcement['category']) => {
    switch (category) {
      case 'Security': return <ShieldAlert className="h-4 w-4" />;
      case 'Infrastructure': return <Hammer className="h-4 w-4" />;
      case 'Event': return <Calendar className="h-4 w-4" />;
      default: return <Info className="h-4 w-4" />;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-primary">לוח מודעות היישוב</h1>
          <p className="text-sm text-muted-foreground">כל העדכונים וההודעות הרשמיות של ועד היישוב.</p>
        </div>
        <Button className="bg-accent hover:bg-accent/90 text-white">
          <Plus className="ml-2 h-4 w-4" />
          הוסף מודעה
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Card key={item.id} className={cn(
            "flex flex-col overflow-hidden border-none shadow-md transition-all hover:scale-[1.02]",
            item.urgent ? "ring-2 ring-expense ring-offset-2" : ""
          )}>
            <CardHeader className={cn(
              "pb-3",
              item.urgent ? "bg-expense/5" : "bg-primary/5"
            )}>
              <div className="flex justify-between items-start mb-2">
                <Badge variant={item.urgent ? "destructive" : "secondary"} className="text-[10px]">
                  <span className="flex items-center gap-1">
                    {getCategoryIcon(item.category)}
                    {item.category === 'General' ? 'כללי' : item.category === 'Security' ? 'ביטחון' : item.category === 'Event' ? 'אירוע' : 'תשתית'}
                  </span>
                </Badge>
                <span className="text-[10px] text-muted-foreground font-medium">{item.date}</span>
              </div>
              <CardTitle className="text-base font-bold leading-tight">{item.title}</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 flex-1">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {item.content}
              </p>
            </CardContent>
            <CardFooter className="pt-0 pb-4">
              <Button variant="ghost" size="sm" className="text-xs text-primary px-0 hover:bg-transparent hover:underline">
                קרא עוד...
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}

import { cn } from "@/lib/utils";
