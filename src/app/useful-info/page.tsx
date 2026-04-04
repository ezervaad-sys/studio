
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Phone, 
  ShieldAlert, 
  Stethoscope, 
  Trash2, 
  Mail, 
  Info, 
  Clock, 
  ExternalLink,
  MapPin,
  Flame,
  User,
  Zap,
  Droplets
} from "lucide-react";
import { Button } from "@/components/ui/button";

const infoCategories = [
  {
    title: "מוקדי חירום וביטחון",
    icon: ShieldAlert,
    color: "text-red-600 bg-red-50",
    items: [
      { label: "רבש\"ץ היישוב", value: "050-1234567", icon: Phone },
      { label: "מוקד מועצה באר טוביה (106)", value: "08-8509106", icon: Phone },
      { label: "משטרה", value: "100", icon: ShieldAlert },
      { label: "מד\"א", value: "101", icon: Stethoscope },
      { label: "כיבוי אש", value: "102", icon: Flame },
    ]
  },
  {
    title: "שירותי קהילה ומזכירות",
    icon: Info,
    color: "text-blue-600 bg-blue-50",
    items: [
      { label: "מזכירות היישוב", value: "08-1234567", icon: User },
      { label: "דואר עזר", value: "א'-ה' 08:00-10:00", icon: Mail },
      { label: "מרפאת כללית (מושב עזר)", value: "08-9876543", icon: Stethoscope },
      { label: "ספרייה קהילתית", value: "ימי ג' 16:00-18:00", icon: Clock },
    ]
  },
  {
    title: "תשתיות ותחזוקה",
    icon: Zap,
    color: "text-orange-600 bg-orange-50",
    items: [
      { label: "חברת חשמל (מוקד 103)", value: "103", icon: Zap },
      { label: "דיווח על תקלות מים", value: "08-8509106", icon: Droplets },
      { label: "אחראי גינון", value: "052-9876543", icon: MapPin },
    ]
  },
  {
    title: "ימי פינוי אשפה ומיחזור",
    icon: Trash2,
    color: "text-green-600 bg-green-50",
    items: [
      { label: "אשפה ביתית", value: "ימי ראשון ורביעי", icon: Trash2 },
      { label: "פינוי גזם", value: "יום שני (פעם בשבועיים)", icon: Trash2 },
      { label: "קרטונייה", value: "מרכז היישוב - פתוח תמיד", icon: MapPin },
    ]
  }
];

export default function UsefulInfoPage() {
  return (
    <div className="flex flex-col gap-8" dir="rtl">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
          <Info className="h-8 w-8 text-accent" />
          מידע שימושי לתושב
        </h1>
        <p className="text-muted-foreground">כל מספרי הטלפון, השירותים והמידע החשוב במקום אחד.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {infoCategories.map((category, idx) => (
          <Card key={idx} className="border-none shadow-md overflow-hidden transition-all hover:shadow-lg">
            <CardHeader className={`${category.color} border-b py-4`}>
              <CardTitle className="text-lg flex items-center gap-2">
                <category.icon className="h-5 w-5" />
                {category.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {category.items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-muted/50 text-muted-foreground">
                        <item.icon className="h-4 w-4" />
                      </div>
                      <span className="font-medium text-sm">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-primary" dir="ltr">{item.value}</span>
                      {item.value.startsWith('0') || item.value.length === 3 ? (
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-accent hover:text-accent/80 hover:bg-accent/10" asChild>
                          <a href={`tel:${item.value.replace('-', '')}`}>
                            <Phone className="h-4 w-4" />
                          </a>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-sm bg-accent/5 border border-accent/20">
        <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-accent/20 flex items-center justify-center text-accent">
              <ExternalLink className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold">אתר המועצה האזורית באר טוביה</h3>
              <p className="text-sm text-muted-foreground">למידע נוסף, תשלומים ופניות מקוונות למועצה.</p>
            </div>
          </div>
          <Button className="bg-accent hover:bg-accent/90 text-white" asChild>
            <a href="https://www.beer-tuvia.org.il/" target="_blank" rel="noopener noreferrer">
              מעבר לאתר המועצה
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
