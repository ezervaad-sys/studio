# עזר קישור - ניהול מרכז כפרי עזר

מערכת דיגיטלית לניהול קהילה ותקציב עבור מרכז כפרי עזר.

## 🚀 איך להעלות את האפליקציה לאוויר (Deployment)

האפליקציה בנויה לעבודה עם **Firebase App Hosting**, המאפשר פריסה מהירה ישירות מ-GitHub.

### שלב 1: העלאת הקוד ל-GitHub
1. צרו מאגר (Repository) חדש ב-GitHub.
2. העלו את הקוד שלכם למאגר:
   ```bash
   git init
   git add .
   git commit -m "initial commit"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

### שלב 2: הגדרה ב-Firebase Console
1. היכנסו ל-[Firebase Console](https://console.firebase.google.com/).
2. בחרו בפרויקט שלכם.
3. בתפריט הצדדי, תחת "Build", בחרו ב-**App Hosting**.
4. לחצו על "Get Started" וחברו את חשבון ה-GitHub שלכם.
5. בחרו את המאגר שיצרתם ואת הענף (branch) הראשי (`main`).
6. הגדירו שם ל-Backend שלכם והמשיכו בתהליך.

### שלב 3: הגדרת מפתחות סודיים (Secrets)
כדי שהבינה המלאכותית (Genkit/Gemini) תעבוד בשרת, עליכם להגדיר את ה-API Key:
1. בתוך דף ה-App Hosting ב-Firebase Console, עברו ללשונית **Settings**.
2. תחת סעיף **Environment variables**, הוסיפו משתנה חדש:
   - **Key:** `GEMINI_API_KEY`
   - **Value:** המפתח שלכם (ניתן להשיג ב-Google AI Studio).
3. Firebase ישמור את המפתח בצורה מאובטחת ב-Cloud Secret Manager.

### שלב 4: צפייה באתר
לאחר סיום תהליך הבנייה (Build), Firebase יספק לכם כתובת URL (למשל `https://your-app.web.app`). האתר כעת באוויר ונגיש לכולם!

## 🛠 טכנולוגיות
- **Framework:** Next.js 15 (App Router)
- **Database:** Firebase Firestore
- **Auth:** Firebase Authentication
- **AI:** Genkit + Gemini 2.5 Flash
- **Styling:** Tailwind CSS + ShadCN UI
