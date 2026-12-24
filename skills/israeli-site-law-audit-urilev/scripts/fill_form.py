#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ממלא את טופס בדיקת הנגישות של נציבות שוויון זכויות (assets/internet-accessibility-form.xlsx).

גיליון אחד לכל תבנית עמוד או מסמך, כמו שהטופס מורה ("יש לשכפל את הגיליון").
עמודה F: תקין / לא תקין / לא רלוונטי (רק שלושת אלה, לפי הטופס).
סעיף שלא נבדק: F נשאר ריק, ובעמודה I (הערות) נכתב "לא נבדק" והסיבה. אסור לסמן "תקין" לסעיף שלא נבדק.

שימוש:
  python3 fill_form.py results.json out.xlsx
results.json:
  {"site": "example.co.il", "checked": "24.12.2026",
   "pages": [{"name": "עמוד הבית", "url": "https://...",
              "rows": {"1.1.1-images": ["לא תקין", "הלוגו בפוטר בלי שם"], "1.2.1-audio": ["לא רלוונטי", ""], ...}}]}
מפתחות השורות: ראו ROWS. שורה שחסרה ב-JSON נרשמת "לא נבדק".
"""
import json, os, sys
from copy import copy
import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill

HERE = os.path.dirname(os.path.abspath(__file__))
FORM = os.path.join(HERE, "..", "assets", "internet-accessibility-form.xlsx")
SHEET = "בדיקת נגישות לאינטרנט"

# מספר שורה בטופס -> מפתח
ROWS = {
    4: "1.1.1-images", 5: "1.1.1-embedded", 6: "1.1.1-timebased", 7: "1.1.1-captcha",
    8: "1.2.1-audio", 9: "1.2.1-video", 10: "1.2.2", 11: "1.2.3", 12: "1.2.5",
    13: "1.3.1-semantic", 14: "1.3.1-css", 15: "1.3.2", 16: "1.3.3",
    17: "1.4.1", 18: "1.4.2", 19: "1.4.3", 20: "1.4.4", 21: "1.4.5",
    22: "2.1.1", 23: "2.1.2", 24: "2.2.1", 25: "2.2.2", 26: "2.3.1",
    27: "2.4.1", 28: "2.4.2", 29: "2.4.3", 30: "2.4.4", 31: "2.4.5", 32: "2.4.6", 33: "2.4.7", 34: "2.4.10",
    35: "3.1.1", 36: "3.1.2", 37: "3.2.1", 38: "3.2.2", 39: "3.2.3", 40: "3.2.4",
    41: "3.3.1+3.3.3", 42: "3.3.2", 43: "3.3.4", 44: "4.1.1", 45: "4.1.2",
}
ALLOWED = {"תקין", "לא תקין", "לא רלוונטי"}
FILL = {"תקין": "FFD9EAD3", "לא תקין": "FFF4CCCC", "לא רלוונטי": "FFEDEDED"}


def main(src, out):
    data = json.load(open(src, encoding="utf-8"))
    wb = openpyxl.load_workbook(FORM)
    base = wb[SHEET]
    for i, p in enumerate(data["pages"]):
        ws = wb.copy_worksheet(base)
        ws.title = (p["name"][:28] or f"עמוד {i+1}").replace("/", "-")
        ws.sheet_view.rightToLeft = True
        ws["B1"] = p["name"]
        ws["D1"] = p["url"]
        ws["I3"] = "הערות"
        ws["I3"].font = copy(base["H3"].font)
        ws["I3"].fill = copy(base["H3"].fill)
        ws.column_dimensions["I"].width = 55
        for r, key in ROWS.items():
            st, note = (p.get("rows", {}).get(key) or ["", "לא נבדק"])
            if st and st not in ALLOWED:
                raise SystemExit(f"{p['name']} {key}: סטטוס לא חוקי '{st}' (מותר: {', '.join(ALLOWED)})")
            c = ws.cell(r, 6, st or None)
            if st:
                c.fill = PatternFill("solid", fgColor=FILL[st])
            c.alignment = Alignment(horizontal="center", vertical="top", wrap_text=True)
            n = ws.cell(r, 9, note or None)
            n.alignment = Alignment(horizontal="right", vertical="top", wrap_text=True)
        ws["A2"] = f"אתר: {data.get('site','')} · תאריך בדיקה: {data.get('checked','')}"
        ws["A2"].font = Font(bold=True)
        ws["D2"] = "הופק באמצעות סקיל של אורי לוינשטיין | urilev.com"
        ws["D2"].hyperlink = "https://urilev.com/"
        ws["D2"].font = Font(color="FF0B57D0", underline="single")
    base.sheet_state = "hidden"  # הגיליון הריק נשאר כמקור, מוסתר
    wb.save(out)
    print("נשמר:", out, "| גיליונות:", len(data["pages"]))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
