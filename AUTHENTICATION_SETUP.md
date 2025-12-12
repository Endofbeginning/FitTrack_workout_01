# Authentication Setup & Testing Guide

## ✅ What's Already Set Up

1. **Database Schema** - All tables created with RLS policies
2. **Auth Services** - Sign up, login, logout implemented
3. **UI Screens** - Login and Signup screens ready
4. **Protected Routes** - AuthGuard redirects unauthenticated users

## 🔧 Important: Email Confirmation Settings

By default, Supabase requires users to confirm their email before they can log in. For **development/testing**, you should disable this:

### Steps to Disable Email Confirmation (Development Only):

1. Go to **Supabase Dashboard** → **Authentication** → **Providers**
2. Click on **Email** provider
3. Scroll down to **"Confirm email"** section
4. **Toggle OFF** "Enable email confirmations"
5. Click **Save**

⚠️ **Important**: Re-enable this in production for security!

## 🧪 Testing Authentication

### Step 1: Sign Up First

1. Open your app
2. Click **"SignUp"** at the bottom
3. Enter:
   - Email: `test@example.com` (or any email)
   - Password: `password123` (at least 6 characters)
   - Display Name: `Test User` (optional)
4. Click **"SIGN UP"**
5. You should see "Account created successfully!"
6. You'll be redirected to the home screen

### Step 2: Verify in Supabase

1. Go to **Supabase Dashboard** → **Authentication** → **Users**
2. You should see your new user
3. Go to **Table Editor** → **users** table
4. You should see the user profile (created by trigger or app code)

### Step 3: Test Login

1. **Logout** from the app (if logged in)
2. Go to **Login** screen
3. Enter the same email and password
4. Click **"LOGIN"**
5. You should be redirected to the home screen

## 🐛 Troubleshooting

### "Invalid email or password"
- **Solution**: Make sure you signed up first
- Check if email confirmation is disabled (see above)
- Verify credentials in Supabase Dashboard → Authentication → Users

### "User not found"
- **Solution**: Sign up first, then try logging in
- Check Supabase Dashboard to see if user exists

### Login button does nothing
- **Check browser console** (F12) for errors
- Verify Supabase credentials in `app.json`
- Check network tab for API errors

### Stuck on login screen after signup
- This might be an AuthGuard issue
- Try refreshing the app
- Check if session is being created (Supabase Dashboard → Authentication → Users)

## 📝 Common Issues

1. **Email Confirmation Required**
   - Disable it in Supabase Dashboard (see above)
   - Or check your email and click confirmation link

2. **Profile Not Created**
   - Make sure you ran `supabase/triggers.sql`
   - Or check app code fallback in `auth-service.ts`

3. **Navigation Not Working**
   - Check browser console for errors
   - Verify `AuthGuard` is working correctly
   - Try hard refresh (Ctrl+Shift+R)

## ✅ Success Checklist

- [ ] Email confirmation disabled (for development)
- [ ] Signed up successfully
- [ ] User appears in Supabase Dashboard
- [ ] User profile created in `users` table
- [ ] Can log in with credentials
- [ ] Redirects to home screen after login
- [ ] Can log out
- [ ] Redirects to login after logout

## 🚀 Next Steps

Once authentication works:
1. Connect home screen to fetch real user data
2. Connect profile screen to load/save user profile
3. Implement GPS tracking
4. Connect run history to Supabase

