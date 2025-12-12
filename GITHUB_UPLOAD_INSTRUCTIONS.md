# How to Upload FitTrack to GitHub

## Step 1: Create a GitHub Account and Repository

1. Go to [github.com](https://github.com) and sign in (or create an account)
2. Click the **"+"** icon in the top right → **"New repository"**
3. Repository name: `FitTrack` (or `fittrack` or `fit-track-app`)
4. Description: "Cross-platform mobile fitness tracker for runners"
5. Choose: **Private** (recommended for academic projects) or **Public**
6. **DO NOT** check "Initialize with README" (you already have files)
7. Click **"Create repository"**

## Step 2: Create .gitignore File

Create a `.gitignore` file in your project root to exclude unnecessary files:

```gitignore
# Dependencies
node_modules/
.expo/
.expo-shared/

# Build outputs
dist/
build/
*.log

# Environment variables
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Expo
.expo/
.expo-shared/
```

## Step 3: Initialize Git (if not already done)

Open terminal/command prompt in your project folder and run:

```bash
# Check if git is already initialized
git status

# If error says "not a git repository", initialize it:
git init
```

## Step 4: Add and Commit Files

```bash
# Add all files (except those in .gitignore)
git add .

# Check what will be committed
git status

# Commit with a message
git commit -m "Initial commit: FitTrack mobile app"
```

## Step 5: Connect to GitHub and Push

After creating the repository on GitHub, you'll see a page with commands. Use these:

```bash
# Add the remote repository (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/FitTrack.git

# Rename main branch if needed (GitHub uses 'main' by default)
git branch -M main

# Push your code to GitHub
git push -u origin main
```

**If you get authentication errors:**
- You may need to use a Personal Access Token instead of password
- See GitHub's guide: https://docs.github.com/en/authentication

## Step 6: Verify Upload

1. Go to your repository on GitHub: `https://github.com/YOUR_USERNAME/FitTrack`
2. You should see all your files
3. Verify `node_modules` is NOT there (it's in .gitignore)

## Sharing with Your Professor

Once uploaded, share the repository link:
```
https://github.com/YOUR_USERNAME/FitTrack
```

Your professor can then:
1. Clone the repository: `git clone https://github.com/YOUR_USERNAME/FitTrack.git`
2. Or download as ZIP from GitHub
3. Run `npm install` and `npm start`

---

## Alternative: Using GitHub Desktop (Easier GUI Method)

If you prefer a graphical interface:

1. **Download GitHub Desktop:** https://desktop.github.com/
2. **Sign in** with your GitHub account
3. **File → New Repository**
   - Name: `FitTrack`
   - Local path: Choose your project folder
   - **DO NOT** initialize with README
4. **Add a .gitignore** (create the file as shown in Step 2 above)
5. **Commit** all files with message "Initial commit"
6. **Publish** repository to GitHub
7. Choose **Private** or **Public**

---

## Quick Command Reference

```bash
# Initialize git (if needed)
git init

# Create .gitignore (copy the content from above)
# Then:
git add .
git commit -m "Initial commit: FitTrack mobile app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/FitTrack.git
git push -u origin main
```

---

## Troubleshooting

### "fatal: remote origin already exists"
```bash
# Remove existing remote
git remote remove origin
# Then add again with correct URL
git remote add origin https://github.com/YOUR_USERNAME/FitTrack.git
```

### "Authentication failed"
- Use Personal Access Token instead of password
- Generate token: GitHub Settings → Developer settings → Personal access tokens → Generate new token
- Use token as password when pushing

### "refusing to merge unrelated histories"
```bash
git pull origin main --allow-unrelated-histories
```

### Want to update files later?
```bash
git add .
git commit -m "Update: description of changes"
git push
```

