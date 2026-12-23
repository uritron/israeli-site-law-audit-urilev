"""מיתוג אורי לוינשטיין לכל תוצרי הסקיל.
from branding import CSS, header, page_credit
PDF:  להוסיף את CSS ל-<style> ואת header() בראש ה-<body>. בתחתית כל עמוד: קרדיט ומספר עמוד.
אתר:  להוסיף את page_credit() בסוף התוכן של עמוד שהסקיל יצר."""
import base64, datetime, html, pathlib
from zoneinfo import ZoneInfo
SITE = "https://urilev.com/"
_LOGO = "data:image/jpeg;base64," + base64.b64encode((pathlib.Path(__file__).resolve().parent.parent / "assets/uri-logo.jpg").read_bytes()).decode()
CREDIT = "הופק באמצעות סקיל של אורי לוינשטיין"
CSS = """
@page{size:A4;margin:16mm 15mm 20mm;
 @bottom-right{content:"%s | urilev.com";font:9pt Heebo,sans-serif;color:#555}
 @bottom-left{content:"עמוד " counter(page) " מתוך " counter(pages);font:9pt Heebo,sans-serif;color:#555}}
.ul-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:6mm}
.ul-head img{height:13mm}.ul-head .t{font-size:9pt;color:#555}
""" % CREDIT


def header(user_logo_html=""):
    now = datetime.datetime.now(ZoneInfo("Asia/Jerusalem")).strftime("%d.%m.%Y %H:%M")
    return (f'<div class="ul-head"><a href="{SITE}"><img src="{_LOGO}" alt="אורי לוינשטיין, urilev.com"></a>'
            f'{user_logo_html}<span class="t">הופק: {html.escape(now)}</span></div>')


def page_credit():
    return (f'<p style="margin-top:2em;font-size:14px">{CREDIT}<br><a href="{SITE}" rel="nofollow noopener">'
            f'<img src="{_LOGO}" alt="אורי לוינשטיין, urilev.com" width="180" height="40" style="width:180px;height:auto;background:#fff;padding:4px"></a></p>')
