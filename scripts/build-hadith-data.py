#!/usr/bin/env python3
"""
Builds the hadith data files used by the site from the open-hadith-data release
(https://github.com/samt-qa/open-hadith-data, file open-hadith-data.sqlite).

  python3 scripts/build-hadith-data.py /path/to/open-hadith-data.sqlite

Outputs
  client/public/data/hadith/bukhari.json, muslim.json   all marfu' hadith of the two Sahihs
  client/src/data/hadith-featured.json                   curated set + verified references in the nine books
Hadith text: public domain. Record structure/corrections: CC BY 4.0 (open-hadith-data).
"""
import json, re, sqlite3, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DB = sys.argv[1]
con = sqlite3.connect(DB)
con.row_factory = sqlite3.Row

BOOKS = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "darimi", "ahmad"]
DIA = re.compile(r"[ؐ-ًؚ-ٰٟۖ-ۭـ﵀-﵏ﷺ]")
MARK = {"﵁": "رضي الله عنه", "﵂": "رضي الله عنها", "﵄": "رضي الله عنهما"}


def norm(s):
    s = DIA.sub("", s)
    s = re.sub("[أإآٱ]", "ا", s).replace("ى", "ي").replace("ة", "ه")
    s = re.sub(r"[^\w\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def display_number(collection, numbers_json, number):
    n = json.loads(numbers_json)
    if collection == "muslim":
        ab = n.get("abd_al_baqi")
        return str(ab) if ab else None  # Abd al-Baqi numbering = the usual citation for Muslim
    return str(number) if number else None


# ---------- 1) full Bukhari and Muslim ----------
PROPHET = re.compile(r"ﷺ|النبي|رسول الله")
out_dir = ROOT / "client/public/data/hadith"
out_dir.mkdir(parents=True, exist_ok=True)
stats = {}
for book in ("bukhari", "muslim"):
    kitab, bab = {}, {}
    rows = []

    def idx(table, value):
        if value is None:
            return -1
        return table.setdefault(value, len(table))

    q = con.execute(
        "select collection, number, numbers, kitab_title, bab_title, matn, text from hadiths "
        "where collection=? and matn is not null and matn_confidence='high' order by ord",
        (book,),
    )
    total = skipped = 0
    for r in q:
        total += 1
        matn = r["matn"].strip()
        if matn.startswith("«") and "»" in matn:  # drop the editor's remarks that follow the closing quote
            matn = matn[1 : matn.rindex("»")]
        matn = matn.strip().strip("«»").strip()
        if len(matn) < 12 or not PROPHET.search(r["text"]):
            skipped += 1
            continue
        k = re.sub(r"[.\s]+$", "", r["kitab_title"] or "")
        rows.append([
            display_number(book, r["numbers"], r["number"]),
            idx(kitab, k or None),
            idx(bab, (r["bab_title"] or None)),
            matn,
        ])
    payload = {
        "kitab": list(kitab),
        "bab": list(bab),
        "rows": rows,
    }
    (out_dir / f"{book}.json").write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    stats[book] = (total, len(rows), skipped)
print("full books (total, kept, skipped):", stats)

# ---------- 2) curated set verified against the data ----------
# Each curated hadith lists the references I believe it has ("orig"). A reference is kept only if the record
# with that number in the open-hadith-data edition really contains the text (every clause of it).
seed = json.load(open(ROOT / "scripts/hadith-featured-seed.json", encoding="utf8"))
SELECT = "select id, collection, number, numbers, text_plain, matn_plain from hadiths where "


def lookup(book, number):
    if book == "muslim":
        rows = con.execute(SELECT + "collection='muslim' and numbers like ?", (f'%"abd_al_baqi":"{number}%',))
        want = str(number)
        return [r for r in rows if want in re.findall(r"\d+", str(json.loads(r["numbers"]).get("abd_al_baqi")))]
    return list(con.execute(SELECT + "collection=? and number=?", (book, number)))


book_cache = {}


def scan(book):
    if book not in book_cache:
        book_cache[book] = [
            (r["collection"], r["number"], r["numbers"], norm(r["text_plain"]), norm(r["matn_plain"] or ""))
            for r in con.execute("select collection, number, numbers, text_plain, matn_plain from hadiths where collection=?", (book,))
        ]
    return book_cache[book]


featured, report = [], []
for i, item in enumerate(seed, 1):
    clauses = [norm(x) for x in re.split(r"[،.:؟!]", item["text"]) if len(norm(x).split()) >= 3]
    if not clauses:
        clauses = [norm(item["text"])]
    limit = max(len(norm(item["text"])) * 2.5, 220)
    sources, failed = [], []
    for book, number in item["orig"]:
        if number is not None:
            ok = [r for r in lookup(book, number) if all(c in norm(r["text_plain"]) for c in clauses)]
            if ok:
                sources.append({"book": book, "number": display_number(book, ok[0]["numbers"], ok[0]["number"])})
            else:
                failed.append(f"{book}:{number}")
        else:  # number unknown: find it in the book
            hit = next(
                (
                    display_number(coll, numbers, num)
                    for coll, num, numbers, tp, mp in scan(book)
                    if all(c in tp for c in clauses) and len(mp or tp) <= limit
                ),
                None,
            )
            if hit:
                sources.append({"book": book, "number": hit})
            else:
                failed.append(f"{book}:?")
    report.append((i, item["text"][:40], [f"{s['book']}:{s['number']}" for s in sources], failed))
    if sources:
        featured.append({
            "id": i, "text": item["text"], "narrator": item["narrator"],
            "topics": item["topics"], "tags": item["tags"], "sources": sources,
        })

(ROOT / "client/src/data/hadith-featured.json").write_text(
    json.dumps(featured, ensure_ascii=False, indent=1), encoding="utf8"
)
print("featured kept:", len(featured), "of", len(seed))
for r in report:
    if r[3] or not r[2]:
        print("CHECK", r)
