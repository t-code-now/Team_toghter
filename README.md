# צוות+ (Team+)

אפליקציית ווב לכיתות ד׳–ט׳ שבונה עבודת צוות על בסיס חוזקות.
אתר סטטי (GitHub Pages) עם Firebase לכניסה ולסנכרון בזמן אמת.

## מה יש כאן

| נתיב | מה זה |
|---|---|
| `index.html` | האפליקציה לתלמידים: כניסה עם קוד כיתה + קוד אישי, ותודות |
| `teacher.html` | האפליקציה למורים: כיתות, תלמידים וקודים, תודות ועריכת תוכן |
| `js/` | הקוד. `store-firebase.js` מדבר עם Firebase, `store-demo.js` הוא מצב ההדגמה |
| `database.rules.json` | כללי האבטחה של מסד הנתונים: מי רשאי לקרוא ולכתוב מה |
| `design/` | מסכי הדוגמה של כל המחזור, ומערכת העיצוב (`DESIGN-SYSTEM.md`) |
| `tests/` | בדיקות לכללי האבטחה |

**שלב הפיתוח הנוכחי: 1. חיבור.** קוד אישי, תודות מסומנות, ועריכת תוכן ממסך המורה.

## מצב הדגמה

בלי הגדרות Firebase, או עם `?demo` בכתובת, האפליקציה עובדת עם נתוני דוגמה ששמורים רק בדפדפן.
מצב ההדגמה לא נוגע בנתוני כיתה אמיתיים.
- תלמיד: קוד כיתה `K7M2`, קוד אישי `1234`.
- מורה: `teacher.html?demo`.
- אפשר לפתוח מורה ותלמיד בשתי לשוניות באותו דפדפן, והן מסתנכרנות.

להרצה במחשב (צריך שרת מקומי, כי הקוד משתמש במודולים):
```bash
python3 -m http.server 8000
```
ואז לפתוח `http://localhost:8000/?demo`.

## הקמת Firebase (פעם אחת)

1. ב־[Firebase Console](https://console.firebase.google.com) יוצרים פרויקט חדש.
2. **Authentication ← Sign-in method:** מפעילים **Google** (למורים) ו־**Anonymous** (לתלמידים, כניסה טכנית בלי חשבון).
3. **Realtime Database ← Create database:** בוחרים מיקום **europe-west1**, ומתחילים ב־locked mode.
4. **Realtime Database ← Rules:** מדביקים את כל התוכן של `database.rules.json` ולוחצים Publish.
5. **Project settings ← Your apps ← Web (`</>`):** רושמים אפליקציה, ומעתיקים את `firebaseConfig` לקובץ `js/config.js`.
   הערכים האלה לא סודיים. מה שמגן על הנתונים הוא כללי האבטחה משלב 4.
6. **Authentication ← Settings ← Authorized domains:** מוסיפים את הדומיין של האתר, למשל `t-code-now.github.io`.

## פרסום ב־GitHub Pages

ב־GitHub: **Settings ← Pages ← Build and deployment**: Source = Deploy from a branch, Branch = `main`, Folder = `/ (root)`.
אחרי דקה האתר זמין בכתובת `https://<owner>.github.io/<repo>/`. מסך המורים: `.../teacher.html`.

## אבטחה ופרטיות

- נשמרים רק שמות פרטיים ונתוני פעילות. לתלמידים אין מייל או סיסמה.
- תלמיד שמזין קוד אישי נכון מקבל כניסה טכנית אנונימית. הכללים מאפשרים לו לקרוא ולכתוב רק את הנתונים שלו.
- הקודים האישיים גלויים רק למורה. איפוס קוד או הסרת תלמיד מבטלים מיד את הגישה, גם למי שכבר מחובר.
- נתונים לפי תלמיד (מי קיבל כמה תודות) מוצגים רק למורה.
- **מגבלה ידועה:** קוד אישי בן 4 ספרות אפשר לנחש בניסיונות חוזרים. זה המחיר של כניסה בלי חשבון.
  כדאי להפעיל בהמשך [Firebase App Check](https://firebase.google.com/docs/app-check), שמגביל גישה לאתר עצמו.

## בדיקות

כללי האבטחה נבדקים מול Firebase Emulator (צריך Node.js ו־Java):
```bash
cd tests && npm install && npm run test:rules
```
כל שינוי ב־`database.rules.json` צריך לעבור את הבדיקות האלה (כרגע 43).

במחשב המפתח אפשר להריץ את האפליקציה מול האמולטור עם `?emulator` בכתובת (עובד רק ב־localhost).
