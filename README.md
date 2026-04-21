
# עזר קישור (Ezer Link) - Rural Center Management System

A digital community and budget management platform for the Ezer Rural Center.

## 🚀 How to Deploy (Live on the Internet)

This application is built to work seamlessly with **Firebase App Hosting**. Follow these steps to go live:

### Step 1: Find the Terminal in the Web Editor
1. Look at the **bottom of your screen**. There is a panel with tabs.
2. Click on the tab labeled **Terminal**.
3. *If you don't see it:* Click the **Menu** (☰ icon, top left) -> **Terminal** -> **New Terminal**.

### Step 2: Create a Repository on GitHub
1. Log in to [GitHub](https://github.com/).
2. Click the **"+"** icon (top right) and select **New repository**.
3. Name it (e.g., `ezer-link`), keep it **Public** or **Private**, and click **Create repository**.
4. Copy the **Repository URL** (e.g., `https://github.com/your-username/ezer-link.git`).

### Step 3: Push your code
Type (or copy-paste) these commands into the **Terminal** at the bottom of this editor:

```bash
# Initialize Git
git init

# Add all files
git add .

# Save the changes
git commit -m "initial deployment"

# Link to GitHub (Replace <your-repo-url> with the URL from Step 2)
git remote add origin <your-repo-url>

# Push the code
git push -u origin main
```

### Step 4: Set up Firebase App Hosting
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your project.
3. In the left menu, under "Build", select **App Hosting**.
4. Click **Get Started** and connect your GitHub account.
5. Select the repository you just created (`ezer-link`) and the `main` branch.
6. Complete the setup. Firebase will now start building your site.

### Step 5: Configure the AI Secret
For the AI categorization to work on the live site:
1. In the **App Hosting** dashboard in Firebase, go to the **Settings** tab.
2. Under **Environment variables**, click **Add Variable**.
3. **Key:** `GEMINI_API_KEY`
4. **Value:** Your Gemini API key (from [Google AI Studio](https://aistudio.google.com/)).
5. Save and trigger a new rollout if prompted.

## 🛠 Tech Stack
- **Framework:** Next.js 15 (App Router)
- **Database:** Firebase Firestore
- **Auth:** Firebase Authentication
- **AI:** Genkit + Gemini 2.5 Flash
- **Styling:** Tailwind CSS + ShadCN UI
