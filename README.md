# Ezer Link - Rural Center Management System

A digital community and budget management platform for the Ezer Rural Center.

## 🚀 How to Deploy (Live on the Internet)

This application is built to work seamlessly with **Firebase App Hosting**, which allows for fast deployment directly from GitHub.

### Step 1: Push your code to GitHub
1. Create a new repository on [GitHub](https://github.com/).
2. Initialize and push your code:
   ```bash
   git init
   git add .
   git commit -m "initial commit"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

### Step 2: Set up Firebase App Hosting
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your project.
3. In the left menu, under "Build", select **App Hosting**.
4. Click "Get Started" and connect your GitHub account.
5. Select the repository you just created and the `main` branch.
6. Configure your Backend name and complete the setup.

### Step 3: Configure Secrets (Environment Variables)
For the AI (Genkit/Gemini) features to work in the live environment, you must set your API key:
1. In the App Hosting dashboard in the Firebase Console, go to the **Settings** tab.
2. Under the **Environment variables** section, add a new variable:
   - **Key:** `GEMINI_API_KEY`
   - **Value:** Your Gemini API key (get it from [Google AI Studio](https://aistudio.google.com/)).
3. Firebase will securely store this using Cloud Secret Manager.

### Step 4: Access your Site
Once the build process is complete, Firebase will provide a public URL (e.g., `https://your-app.web.app`). Your site is now live!

## 🛠 Tech Stack
- **Framework:** Next.js 15 (App Router)
- **Database:** Firebase Firestore
- **Auth:** Firebase Authentication
- **AI:** Genkit + Gemini 2.5 Flash
- **Styling:** Tailwind CSS + ShadCN UI
