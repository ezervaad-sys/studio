"use client";

import { useState } from "react";
import { Inquiry } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Send, CheckCircle2, Clock, PlayCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const mockInquiries: Inquiry[] = [
  {
    id: '1',
    residentName: 'ישראל ישראלי',
    email: 'israel@example.com',
    subject: 'תאורת רחוב מקולקלת',
    message: 'הפנס ליד הבית שלי (בית 42) לא עובד כבר שלושה ימים. אשמח לתיקון.',
    status: 'pending',
    date: '2024-03-20'
  },
  {
    id: '2',
    residentName: 'מרים כהן',
    email: 'miriam@example.com',
    subject: 'בקשה להוספת ספסל בגן השעשועים',
    message: 'גן השעשועים החדש נהדר, אבל חסרים מקומות ישיבה להורים.',
    status: 'in-progress',
    date: '2024-03-18'
  }
];

export default function InquiriesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Inquiry[]>(mockInquiries);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    setTimeout(() => {
      setIsSubmitting(false);
      toast({
        title: "פנייתך התקבלה",
        description: "אנו נטפל בפנייה ונעדכן אותך בהקדם.",
      });
      // Clear form logic here
    }, 1500);
  };

  const getStatusBadge = (status: Inquiry['status']) => {
    switch (status) {
      case 'pending': return <Badge variant="outline" className="bg-red-50 text-expense border-expense gap-1"><Clock className="h-3 w-3" />ממתין</Badge>;
      case 'in-progress': return <Badge variant="outline" className="bg-yellow-50 text-projected border-projected gap-1"><PlayCircle className="h-3 w-3" />בטיפול</Badge>;
      case 'resolved': return <Badge variant="outline" className="bg-green-50 text-actual border-actual gap-1"><CheckCircle2 className="h-3 w-3" />הושלם</Badge>;
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-primary">פניות תושבים</h1>
          <p className="text-sm text-muted-foreground">מרכז תקשורת ישיר בין תושבי עזר לוועד היישוב.</p>
        </div>

        <Card className="border-none shadow-md overflow-hidden">
          <CardHeader className="bg-primary/5">
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              פנייה חדשה לוועד
            </CardTitle>
            <CardDescription>מלא את הפרטים ונחזור אליך בהקדם האפשרי.</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">שם מלא</Label>
                  <Input id="name" placeholder="ישראל ישראלי" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">דוא"ל</Label>
                  <Input id="email" type="email" placeholder="israel@gmail.com" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">נושא הפנייה</Label>
                <Input id="subject" placeholder="למשל: תשתית, ביטחון, הצעות שיפור" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">תוכן ההודעה</Label>
                <Textarea id="message" placeholder="פרט כאן את פנייתך..." className="min-h-[120px]" required />
              </div>
              <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-white" disabled={isSubmitting}>
                {isSubmitting ? "שולח..." : "שלח פנייה לוועד"}
                <Send className="mr-2 h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <h2 className="text-lg font-bold">הפניות שלי</h2>
        <div className="space-y-4">
          {items.map((inquiry) => (
            <Card key={inquiry.id} className="border-none shadow-md">
              <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                <div className="flex flex-col gap-1">
                  <CardTitle className="text-base font-bold">{inquiry.subject}</CardTitle>
                  <span className="text-[10px] text-muted-foreground">{inquiry.date}</span>
                </div>
                {getStatusBadge(inquiry.status)}
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2 italic">
                  "{inquiry.message}"
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
