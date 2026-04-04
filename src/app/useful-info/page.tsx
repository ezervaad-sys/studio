
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Phone, 
  ExternalLink,
  Info, 
  Trash2,
  MapPin,
  ClipboardList,
  FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UsefulInfoPage() {
  const councilItems = [
    {
      title: "מוקד המועצה באר טוביה (106)",
      description: "דיווח על תקלות וקבלת מידע שוטף מהמועצה 24/7.",
      value: "08-8509106",
      icon: Phone,
      action: {
        label: "חייג עכשיו",
        href: "tel:088509106",
        icon: Phone
      }
    },
    {
      title: "פתיחת פנייה מקוונת במועצה",
      description: "מערכת הפניות הדיגיטלית של המועצה האזורית באר טוביה.",
      icon: ClipboardList,
      action: {
        label: "פתח פנייה",
        href: "https://www.beer-tuvia.org.il/331/",
        icon: ExternalLink
      }
    },
    {
      title: "הפקת אישור תושב",
      description: "הפקת אישור תושב רשמי מהמועצה האזורית באר טוביה באופן מקוון.",
      icon: FileText,
      action: {
        label: "הפק אישור",
        href: "https://eprmuni.co.il/#/residentConfirmSimple",
        icon: ExternalLink
      }
    },
    {
      title: "איסוף פסולת אלקטרונית",
      description: "מידע על מועדי איסוף והזמנת פינוי לפסולת אלקטרונית ביישוב.",
      icon: Trash2,
      action: {
        label: "הזמן פינוי",
        href: "https://mai.org.il/%D7%94%D7%96%D7%9E%D7%A0%D7%AA-%D7%90%D7%99%D7%A1%D7%95%D7%A3/?cityName=%D7%91%D7%90%D7%A8+%D7%98%D7%95%D7%91%D7%99%D7%94",
        icon: ExternalLink
      }
    }
  ];

  return (
    <div className="flex flex-col gap-8" dir="rtl">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
          <Info className="h-8 w-8 text-accent" />
          מידע שימושי לתושב
        </h1>
        <p className="text-muted-foreground">פרטי קשר וקישורים מהירים לשירותי המועצה.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-4">
        {councilItems.map((item, idx) => (
          <Card key={idx} className="border-none shadow-md overflow-hidden transition-all hover:shadow-lg flex flex-col">
            <CardHeader className="bg-muted/30 border-b py-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <item.icon className="h-6 w-6" />
                </div>
                <CardTitle className="text-xl leading-tight">{item.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 flex-1 flex flex-col justify-between gap-6">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {item.description}
              </p>
              
              {item.value && (
                <div className="flex items-center gap-2 text-lg font-bold text-primary" dir="ltr">
                  {item.value}
                </div>
              )}

              <Button className="w-full bg-accent hover:bg-accent/90 text-white gap-2" asChild>
                <a href={item.action.href} target={item.action.href.startsWith('http') ? "_blank" : undefined} rel="noopener noreferrer">
                  <item.action.icon className="h-4 w-4" />
                  {item.action.label}
                </a>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-sm bg-primary/5 border border-primary/20 mt-4">
        <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-right">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <MapPin className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold">אתר המועצה האזורית באר טוביה</h3>
              <p className="text-sm text-muted-foreground">למידע נוסף, תשלומים וחדשות המועצה.</p>
            </div>
          </div>
          <Button variant="outline" className="border-primary text-primary hover:bg-primary/5" asChild>
            <a href="https://www.beer-tuvia.org.il/" target="_blank" rel="noopener noreferrer">
              מעבר לאתר הרשמי
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
