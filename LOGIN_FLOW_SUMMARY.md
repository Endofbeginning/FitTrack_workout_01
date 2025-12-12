# Login Flow Summary

## ✅ Current Setup

### Authentication Flow

1. **New User Signup:**
   - User fills signup form → `signUp()` called
   - Account created in Supabase Auth
   - User profile created in `users` table (via trigger or app code)
   - Session created (if email confirmation disabled)
   - Auth state updates → AuthGuard redirects to `/(tabs)` → **Home screen**

2. **Existing User Login:**
   - User enters credentials → `signIn()` called
   - Supabase authenticates → Session created
   - Auth state updates → AuthGuard redirects to `/(tabs)` → **Home screen**

### Navigation Flow

- **Unauthenticated users** → Redirected to `/login`
- **Authenticated users on login/signup** → Redirected to `/(tabs)` (Home)
- **Home screen** → First tab (`index.tsx`) in tabs layout

## 🔍 How It Works

### AuthGuard Component
- Watches `user` state from `useAuth()`
- If `user` exists and on `/login` or `/signup` → Redirects to `/(tabs)`
- If no `user` and trying to access `/(tabs)` → Redirects to `/login`

### Auth Context
- Manages `user` and `session` state
- Updates immediately after `signIn()` or `signUp()` success
- Listens to Supabase auth state changes

### Login Screen
- Calls `signIn()` with email/password
- On success → Updates auth state → `router.replace('/(tabs)')`
- AuthGuard also watches and redirects as backup

### Signup Screen
- Calls `signUp()` with email/password/displayName
- On success → Updates auth state → `router.replace('/(tabs)')`
- AuthGuard also watches and redirects as backup

## 🧪 Testing Checklist

### Test 1: New User Signup
- [ ] Go to signup screen
- [ ] Enter email, password, display name
- [ ] Click "SIGN UP"
- [ ] Should see success message (briefly)
- [ ] Should redirect to Home screen automatically
- [ ] User profile appears in Supabase `users` table

### Test 2: Existing User Login
- [ ] Logout (if logged in)
- [ ] Go to login screen
- [ ] Enter correct email and password
- [ ] Click "LOGIN"
- [ ] Should redirect to Home screen automatically
- [ ] No error messages

### Test 3: Wrong Credentials
- [ ] Enter wrong email or password
- [ ] Click "LOGIN"
- [ ] Should show error: "Invalid email or password"
- [ ] Stay on login screen

### Test 4: Protected Routes
- [ ] While logged out, try to access `/(tabs)` directly
- [ ] Should redirect to `/login` automatically

## 🐛 Troubleshooting

### Issue: Login doesn't redirect
**Check:**
1. Browser console for errors (F12)
2. Supabase Dashboard → Authentication → Users (verify user exists)
3. Email confirmation disabled? (Settings → Authentication → Providers → Email)

### Issue: Stuck on login screen
**Solutions:**
1. Check if `user` state is updating (add console.log in AuthContext)
2. Verify Supabase credentials in `app.json`
3. Check network tab for API errors
4. Try hard refresh (Ctrl+Shift+R)

### Issue: Redirects but shows blank screen
**Solutions:**
1. Verify `app/(tabs)/index.tsx` exists and renders correctly
2. Check browser console for React errors
3. Verify tabs layout is configured correctly

## 📝 Key Files

- `app/login.tsx` - Login screen UI and logic
- `app/signup.tsx` - Signup screen UI and logic
- `contexts/auth-context.tsx` - Auth state management
- `components/auth-guard.tsx` - Protected route navigation
- `services/auth-service.ts` - Supabase auth API calls
- `app/(tabs)/index.tsx` - Home screen (first screen after login)

## ✅ Success Criteria

- New users can sign up and immediately see Home screen
- Existing users can log in and see Home screen
- Wrong credentials show error message
- Protected routes redirect to login when not authenticated
- Auth state persists across page refreshes

