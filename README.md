<div dir="rtl">

<a href="https://urilev.com/"><img src="logo.jpg" alt="אורי לוינשטיין, urilev.com" width="300"></a>

# בדיקת אתר מול החוק הישראלי: סקיל ל-Claude

**נבנה על ידי אורי לוינשטיין**, Digital Marketer & AI Expert | [urilev.com](https://urilev.com/)

הסקיל סורק אתר, מתקן את הקוד באישור שלכם, ומפיק דוח PDF, הצהרת נגישות וטופס בדיקה ממולא של נציבות שוויון זכויות (Excel).

## מה נבדק

- נגישות לפי ת"י 5568: אתרים (חלק 1) ומסמכים להורדה (חלק 2)
- כל שורות טופס הבדיקה של הנציבות, כולל שני סעיפים שלא חובה בתקן עצמו (1.2.5, 3.1.2)
- הדמיית קריאה של קורא מסך לעיוורים
- הגנת הפרטיות (תיקון 13)
- דיוור (חוק הספאם)
- עוגיות וכלי מעקב
- ביטול עסקה באתרים שמוכרים לצרכנים

## התקנה

**באפליקציה או באתר של Claude:** מורידים את [קובץ הסקיל](https://github.com/uritron/israeli-site-law-audit-urilev/raw/main/israeli-site-law-audit-urilev.skill) ומעלים אותו בהגדרות הסקילים.

**ב-Claude Code:** מעתיקים את התיקייה `skills/israeli-site-law-audit-urilev` אל `~/.claude/skills`.

מילוי טופס הנציבות דורש Python עם הספרייה `openpyxl`.

## הפעלה

כותבים ל-Claude: "בדוק את האתר example.co.il מול החוק".

כלי עבודה, לא תחליף לייעוץ משפטי. ההדמיה אינה מחליפה בדיקה ב-NVDA או ב-VoiceOver.

</div>
