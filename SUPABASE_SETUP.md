# הוראות הגדרה של Supabase להרשמה ואישור מייל

## 1. הגדרת Email Confirmation ב-Supabase Dashboard

1. היכנס ל-Supabase Dashboard
2. לך ל-Authentication → Settings
3. ב-"Email Auth" סעיף:
   - ודא ש-"Enable email confirmations" מופעל (Enabled)
   - ודא ש-"Secure email change" מופעל (אם רלוונטי)

## 2. הגדרת Email Templates

1. לך ל-Authentication → Email Templates
2. בדוק שהתבנית "Confirm signup" מוגדרת נכון
3. התבנית צריכה לכלול קישור לאישור:
   ```
   {{ .ConfirmationURL }}
   ```

## 3. בדיקת Database Trigger

1. לך ל-SQL Editor ב-Supabase Dashboard
2. הרץ את השאילתה הבאה כדי לבדוק שהטריגר קיים:
   ```sql
   SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';
   ```

3. אם הטריגר לא קיים, הרץ מחדש את הקוד מ-`supabase/schema.sql`:
   ```sql
   -- Function to automatically create profile on user signup
   CREATE OR REPLACE FUNCTION public.handle_new_user()
   RETURNS TRIGGER AS $$
   BEGIN
     INSERT INTO public.profiles (id, email)
     VALUES (NEW.id, NEW.email);
     RETURN NEW;
   END;
   $$ LANGUAGE plpgsql SECURITY DEFINER;

   -- Trigger to create profile on user signup
   DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
   CREATE TRIGGER on_auth_user_created
     AFTER INSERT ON auth.users
     FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
   ```

## 4. בדיקת RLS Policies

הטריגר `handle_new_user()` רץ כ-SECURITY DEFINER, כך שהוא עוקף RLS. אבל כדאי לוודא שיש policy ל-SELECT:

```sql
-- בדוק שה-policies קיימות
SELECT * FROM pg_policies WHERE tablename = 'profiles';
```

## 5. הגדרת Site URL ב-Environment Variables

בפרויקט Next.js, וודא שיש משתנה סביבה (אם צריך):
```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

או ב-production:
```
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
```

## 6. הגדרת Redirect URLs ב-Supabase

1. לך ל-Authentication → URL Configuration
2. הוסף ל-"Redirect URLs":
   - `http://localhost:3000/auth/callback` (לפיתוח)
   - `https://yourdomain.com/auth/callback` (לייצור)

## 7. בדיקה שהמייל נשלח

אחרי הרשמה, המשתמש צריך:
1. לקבל מייל באימייל שלו
2. ללחוץ על הקישור במייל
3. להיות מועבר ל-`/auth/callback?code=...`
4. להיות מחובר אוטומטית ומועבר ל-`/dashboard`

## פתרון בעיות

### אם המייל לא נשלח:
- בדוק ש-"Enable email confirmations" מופעל
- בדוק את ה-Email templates
- בדוק את ה-logs ב-Supabase Dashboard → Logs → Auth

### אם הפרופיל לא נוצר:
- בדוק שהטריגר קיים (ראו סעיף 3)
- בדוק את ה-logs ב-Supabase Dashboard → Logs → Postgres Logs
- נסה להריץ את השאילתה הבאה אחרי הרשמה:
  ```sql
  SELECT * FROM profiles WHERE id = 'USER_ID_HERE';
  ```

### אם יש בעיה ב-callback:
- בדוק שה-URL `/auth/callback` נגיש
- בדוק שה-Redirect URLs מוגדרים נכון ב-Supabase
- בדוק את ה-console logs בדפדפן

