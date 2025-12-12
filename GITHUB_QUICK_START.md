# Quick Guide: Upload FitTrack to GitHub

## ✅ Your .gitignore is already set up correctly!

## Steps to Upload:

### 1. Create Repository on GitHub
- Go to [github.com](https://github.com) and sign in
- Click **"+"** → **"New repository"**
- Name: `FitTrack`
- Choose **Private** or **Public**
- **Don't** check "Initialize with README"
- Click **"Create repository"**

### 2. Open Terminal in Your Project Folder

Navigate to your FitTrack folder:
```bash
cd "C:\Users\princ\Dropbox\PC\Desktop\Documents\FitTrack_final\FitTrack"
```

### 3. Initialize Git and Push

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: FitTrack mobile app"

# Connect to GitHub (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/FitTrack.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### 4. If Authentication Required

You may need to use a **Personal Access Token**:
1. GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generate new token (classic)
3. Select scopes: `repo` (full control)
4. Copy the token
5. Use token as password when pushing

---

## That's it! 

Your repository will be at:
```
https://github.com/YOUR_USERNAME/FitTrack
```

Share this link with your professor!

