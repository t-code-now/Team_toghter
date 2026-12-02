#!/usr/bin/env python3
"""בונה את database.rules.json מתוך ביטויים קצרים שחוזרים על עצמם.
הרצה: python3 tools/build-rules.py   (ואחריה: cd tests && npm run test:rules)"""
import json, pathlib

C = "root.child('classes').child($code)"
SES = f"{C}.child('sessions').child(auth.uid)"
SID = f"{SES}.child('sid').val()"
# תלמיד מחובר: יש לו כניסה, והקוד שבכניסה עדיין שייך לו (איפוס קוד או הסרה מבטלים מיד)
VALID = f"auth != null && {SES}.child('pin').isString() && {C}.child('pinIndex').child({SES}.child('pin').val()).val() === {SID}"
TEACHER = f"auth != null && {C}.child('teachers').child(auth.uid).val() === true"
GOOGLE = "auth.token.firebase.sign_in_provider !== 'anonymous'"
MYGID = f"{C}.child('groupOf').child({SID}).val()"
IN_GROUP = f"{VALID} && {MYGID} === $gid"   # בתוך groups/$gid, tasks/$gid וכו'
OWN = lambda var: f"{VALID} && {SID} === {var}"
STR = lambda node, n: f"{node}.isString() && {node}.val().length <= {n}"
NUM = lambda node: f"{node}.isNumber() && {node}.val() >= 0 && {node}.val() <= 100"
TAG = STR("newData.child('tag')", 40)
TEXT = STR("newData.child('text')", 140)
SCORE = NUM("newData.child('score')")
TASK_T = STR("newData.child('t')", 80)
NOTE_T = STR("newData.child('text')", 80)
PAIR = f"{VALID} && {C}.child('game').child('pairs').child($pid).child('m').child({SID}).exists()"

rules = {"rules": {
  "teacherIndex": {"$uid": {".read": "auth != null && auth.uid === $uid", ".write": f"auth != null && auth.uid === $uid && {GOOGLE}"}},
  "classes": {"$code": {
    # המורה של הכיתה קורא/ת וכותב/ת הכול
    ".read": TEACHER, ".write": TEACHER,
    "meta": {
      ".read": "auth != null",
      ".write": f"auth != null && !data.exists() && {GOOGLE} && newData.parent().child('teachers').child(auth.uid).val() === true",
      ".validate": f"newData.hasChildren(['name']) && newData.child('name').isString() && newData.child('name').val().length > 0 && newData.child('name').val().length <= 40",
    },
    "teachers": {"$uid": {".write": f"auth != null && auth.uid === $uid && {GOOGLE} && !{C}.child('meta').exists()", ".validate": "newData.val() === true"}},
    "content": {".read": VALID, ".write": f"auth != null && !data.exists() && newData.parent().child('teachers').child(auth.uid).val() === true && !{C}.child('meta').exists()"},
    "students": {".read": VALID, "$sid": {".validate": "newData.hasChildren(['name']) && newData.child('name').isString() && newData.child('name').val().length > 0 && newData.child('name').val().length <= 30"}},
    "pins": {"$sid": {".validate": "newData.isString() && newData.val().matches(/^[0-9]{4}$/)"}},
    "pinIndex": {"$pin": {".read": "auth != null", ".validate": "newData.isString() && $pin.matches(/^[0-9]{4}$/)"}},
    "sessions": {"$uid": {
      ".read": "auth != null && auth.uid === $uid", ".write": "auth != null && auth.uid === $uid",
      ".validate": f"newData.hasChildren(['sid', 'pin']) && newData.child('pin').isString() && {C}.child('pinIndex').child(newData.child('pin').val()).val() === newData.child('sid').val()"}},

    # ---- תודות: נמען/ת וחברי הצוות שלו/ה קוראים; כל תודה נכתבת פעם אחת ----
    "inbox": {"$to": {
      ".read": f"{VALID} && ({SID} === $to || ({MYGID} !== null && {C}.child('groupOf').child($to).val() === {MYGID}))",
      "$tid": {
        ".write": f"{VALID} && !data.exists() && {SID} === newData.child('from').val()",
        ".validate": f"newData.hasChildren(['id', 'from', 'to', 'tag', 'at']) && newData.child('id').val() === $tid && newData.child('to').val() === $to && newData.child('from').val() !== $to && {C}.child('students').child($to).exists() && {C}.child('students').child(newData.child('from').val()).exists() && {TAG} && (!newData.child('text').exists() || ({TEXT})) && newData.child('at').val() <= now"}}},
    "outbox": {"$from": {
      ".read": OWN("$from"),
      "$tid": {".write": f"{OWN('$from')} && !data.exists()",
               ".validate": "newData.child('id').val() === $tid && newData.child('from').val() === $from && newData.parent().parent().parent().child('inbox').child(newData.child('to').val()).child($tid).exists()"}}},

    # ---- שלב 1: אבחון ----
    "profiles": {"$sid": {".read": OWN("$sid"), ".write": OWN("$sid"),
      ".validate": "newData.hasChildren(['scores'])",
      "scores": {"$k": {".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 100 && $k.matches(/^(research|creative|writing|organize|systems|logic|lead)$/)"}},
      "sup": {".validate": "newData.isString()"}, "at": {".validate": "newData.val() <= now"},
      # ניסיון בתפקידים: רק המורה מעדכן/ת (בפתיחת פרויקט חדש)
      "xp": {"$k": {".validate": f"{TEACHER} && newData.isNumber() && newData.val() >= 0 && newData.val() <= 1000 && $k.matches(/^(research|creative|writing|organize)$/)"}},
      "$other": {".validate": False}}},

    # ---- שלב 2: קבוצות (המורה כותב/ת) ----
    "groups": {".read": VALID},
    "groupOf": {".read": VALID},
    "history": {},
    "archive": {},

    # ---- שלב 3: משחק החימום ----
    "game": {".read": VALID},
    "play": {"$pid": {".read": PAIR, ".write": PAIR}},
    "results": {"$sid": {
      ".read": f"{VALID} && ({SID} === $sid || ({MYGID} !== null && {C}.child('groupOf').child($sid).val() === {MYGID}))",
      "$gameId": {".write": OWN("$sid"), ".validate": f"newData.hasChildren(['score']) && {SCORE}"}}},

    # ---- שלב 4: פרויקט (רק חברי הקבוצה) ----
    "tasks": {"$gid": {".read": IN_GROUP, "$tid": {".write": IN_GROUP,
      ".validate": f"newData.hasChildren(['t', 'col']) && {TASK_T} && newData.child('col').val().matches(/^(todo|doing|review|done)$/)"
                   # משימה עוברת ל"בוצע" רק עם משוב של חבר/ה אחר/ת
                   f" && (newData.child('col').val() !== 'done' || data.child('col').val() === 'done' || (newData.child('fb').child('from').val() === {SID} && newData.child('owner').val() !== {SID}))"}}},
    "decisions": {"$gid": {".read": IN_GROUP, "$did": {".write": IN_GROUP}}},
    "deliver": {"$gid": {".read": IN_GROUP, "$i": {".write": IN_GROUP, ".validate": "newData.val() === true && $i.matches(/^[0-9]{1,2}$/)"}}},
    "parking": {"$gid": {".read": IN_GROUP, "$nid": {".write": f"{IN_GROUP} && !data.exists()", ".validate": f"newData.child('from').val() === {SID} && {NOTE_T}"}}},

    # ---- שלבים 5–6: שיקוף ואתגר ----
    "notes": {"$sid": {".read": OWN("$sid")}},
    "reflection": {"$sid": {".read": OWN("$sid"), ".write": OWN("$sid")}},
    "challenge": {"$sid": {".read": OWN("$sid"), ".write": OWN("$sid"), ".validate": "newData.hasChildren(['kind', 'title'])"}},
    "$other": {".validate": False},
  }},
}}

out = pathlib.Path(__file__).resolve().parent.parent / 'database.rules.json'
out.write_text(json.dumps(rules, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('wrote', out, len(out.read_text()), 'bytes')
