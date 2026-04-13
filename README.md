# Ezer Link - Rural Center Management System

A digital community and budget management platform for the Ezer Rural Center.

## 🚀 How to Deploy (Live on the Internet)

This application is built to work seamlessly with **Firebase App Hosting**, which connects directly to a GitHub repository and deploys your site automatically.

### Step 1: Create a Repository on GitHub
1. Log in to [GitHub](https://github.com/).
2. Click the **"+"** icon in the top right and select **New repository**.
3. Give it a name (e.g., `ezer-link`), set it to **Public** or **Private**, and click **Create repository**.
4. Copy the **Repository URL** (it looks like `https://github.com/your-username/ezer-link.git`).

### Step 2: Push your code from your computer
Open your terminal (Command Prompt or Terminal) in the root folder of this project and run these commands:

1. **Initialize Git:**
   ```bash
   git init
   ```
2. **Add all files:**
   ```bash
   git add .
   ```
3. **Save the changes (Commit):**
   ```bash
   git commit -m "initial deployment"
   ```
4. **Link to GitHub:** (Replace `<your-repo-url>` with the URL you copied in Step 1)
   ```bash
   git remote add origin <your-repo-url>
   ```
5. **Push the code:**
   ```bash
   git push -u origin main
   ```

### Step 3: Set up Firebase App Hosting
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your project.
3. In the left menu, under "Build", select **App Hosting**.
4. Click **Get Started** and connect your GitHub account.
5. Select the repository you just created (`ezer-link`) and the `main` branch.
6. Complete the setup. Firebase will now start building your site.

### Step 4: Configure the AI Secret (Crucial)
For the AI categorization to work on the live site:
1. In the **App Hosting** dashboard in Firebase, go to the **Settings** tab.
2. Under **Environment variables**, click **Add Variable**.
3. **Key:** `GEMINI_API_KEY`
4. **Value:** Your Gemini API key (from [Google AI Studio](https://aistudio.google.com/)).
5. Save and trigger a new rollout if prompted.

### Step 5: Access your Site
Once the build is finished, Firebase will provide a public URL (e.g., `https://ezer-link.web.app`). Your community system is now live!

## 🛠 Tech Stack
- **Framework:** Next.js 15 (App Router)
- **Database:** Firebase Firestore
- **Auth:** Firebase Authentication
- **AI:** Genkit + Gemini 2.5 Flash
- **Styling:** Tailwind CSS + ShadCN UI
