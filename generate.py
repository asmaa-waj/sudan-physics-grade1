"""Drafts lessons from pages/*.txt (made by prepare.py) and rebuilds lessons.js.
Edit PLAN, then run: python generate.py
Review each file in drafts/ by hand; rerunning keeps your edits.
Note: lessons.js is overwritten with the lessons listed in PLAN."""
import json, pathlib
from anthropic import Anthropic

OFFSET = 1  # PDF page = printed page + OFFSET
PLAN = [  # (lesson title, first printed page, last printed page)
    ("العلم والمنهج العلمي وطبيعة الفيزياء", 9, 12),
    ("القياس والكميات الفيزيائية", 13, 15),
    ("أدوات القياس والوحدات المعيارية", 16, 20),
    ("اشتقاق القوانين وصياغتها رياضياً", 20, 24),
    ("تمثيل الحركة", 27, 31),
    ("الموقع والزمن والإزاحة", 32, 40),
    ("منحنى الموقع - الزمن", 40, 44),
    ("السرعة المتجهة", 45, 50),
    ("معادلة الحركة المنتظمة", 51, 56),
    ("التسارع", 63, 73),
    ("الحركة بتسارع ثابت", 73, 83),
    ("القوة وقانون نيوتن الأول", 89, 95),
    ("قانون نيوتن الثاني", 95, 99),
    ("القوة المعيقة وقانون نيوتن الثالث", 100, 102),
    ("الشد والمصاعد والقوة العمودية", 102, 109),
    ("المتجهات", 112, 117),
    ("الاحتكاك", 117, 121),
    ("المستوى المائل", 122, 123),
    ("المقذوفات", 125, 130),
    ("الحركة الدائرية المنتظمة", 131, 139),
    ("السرعة المتجهة النسبية", 140, 143),
    ("الجاذبية وقانون الجذب العام", 144, 148),
    ("الكتلة وقوانين كبلر", 148, 152),
    ("الأقمار الصناعية", 152, 154),
    ("نظرية أينشتاين في الجاذبية", 155, 157),
]
ONLY = [7]  # lesson numbers to build; add more after checking the first

def obj(**props):
    return {"type": "object", "properties": props, "required": list(props)}

def arr(items):
    return {"type": "array", "items": items}

S = {"type": "string"}
SCHEMA = obj(
    title=S,
    prerequisites=arr(S),
    steps=arr(obj(title=S, text=S, svg=S)),
    quiz=arr(obj(question=S, options=arr(S), answer={"type": "integer"}, why=S)),
    vocabulary=arr(obj(en=S, ar=S)),
)

PROMPT = """Create a physics lesson in simple Arabic titled "{title}", using only the book text below.
- prerequisites: what the student must already know
- steps: 3 to 6 short explanation steps. svg is a simple, accurate, self-contained SVG
  (with the xmlns attribute) or an empty string
- quiz: 5 questions; answer is the zero-based index of the correct option
- vocabulary: English equivalents of the new terms in this lesson, with the Arabic term
- write equations in LaTeX between $ signs

Book text:
{text}"""

client = Anthropic()
drafts = pathlib.Path("drafts"); drafts.mkdir(exist_ok=True)
lessons = []
for number, (title, first, last) in enumerate(PLAN, start=1):
    file = drafts / f"{number:03}.json"
    if number not in ONLY and not file.exists():
        continue
    if not file.exists():
        text = "\n".join(pathlib.Path(f"pages/{p + OFFSET:04}.txt").read_text(encoding="utf-8")
                         for p in range(first, last + 1))
        reply = client.messages.create(
            model="claude-sonnet-5-5", max_tokens=16000,
            tools=[{"name": "save_lesson", "description": "Save the lesson", "input_schema": SCHEMA}],
            tool_choice={"type": "auto"},
            messages=[{"role": "user", "content": PROMPT.format(title=title, text=text)
                       + "\n\nReturn the result by calling save_lesson."}])
        data = next((b.input for b in reply.content if b.type == "tool_use"), None)
        if data is None or reply.stop_reason == "max_tokens":
            raise SystemExit(f"Lesson {number} was incomplete, run again")
        file.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    lessons.append(json.loads(file.read_text(encoding="utf-8")))

pathlib.Path("lessons.js").write_text(
    "const LESSONS = " + json.dumps(lessons, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
print("lessons.js updated:", len(lessons))
