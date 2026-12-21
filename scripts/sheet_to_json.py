"""Convert the published Google Sheet CSV (form responses) into people.json.

Usage: python3 scripts/sheet_to_json.py people.csv people.json

Only the form questions listed in PUBLIC_COLUMNS are copied. Everything else
in the sheet (Timestamp, Personal email, Phone, "Where you'd love to work",
the Approved column, any notes) never reaches the public site.
"""

import csv
import json
import re
import sys
import unicodedata

# public key -> how the form question (sheet column header) starts, lower-case.
PUBLIC_COLUMNS = {
    "name": "name",
    "role": "current or last role",
    "cities": "city",
    "titles": "titles you want",
    "link": "reel, portfolio or linkedin",
    # To also publish the "Where you'd love to work" answers, uncomment:
    # "dream": "where you'd love to work",
}

REQUIRED = ["name", "role"]
LIST_FIELDS = {"cities": 10, "titles": 3}  # field -> max items kept

# Optional column you add to the sheet. If present, only "yes" rows are published.
APPROVAL_COLUMN = "approved"


def clean(value):
    value = "".join(c for c in (value or "") if unicodedata.category(c) != "Cf")
    return value.replace("\u2019", "'").strip()


def split_list(value, limit):
    parts = [p.strip() for p in re.split(r"[,;\n]+", value) if p.strip()]
    return parts[:limit]


def main(csv_path, json_path):
    with open(csv_path, newline="", encoding="utf-8-sig") as f:
        head = f.read(512).lower()
        if "<!doctype html" in head or "<html" in head:
            sys.exit("ERROR: download returned a web page, not CSV. Is the sheet published as CSV?")
        f.seek(0)

        reader = csv.reader(f)
        headers = [clean(h) for h in next(reader, [])]
        lowered = [h.lower() for h in headers]

        def find(prefix):
            for index, header in enumerate(lowered):
                if header == prefix or header.startswith(prefix):
                    return index
            return None

        columns = {key: find(prefix) for key, prefix in PUBLIC_COLUMNS.items()}
        missing = [PUBLIC_COLUMNS[key] for key in REQUIRED if columns.get(key) is None]
        if missing:
            sys.exit("ERROR: sheet is missing required columns starting with: " + ", ".join(missing))
        approval = find(APPROVAL_COLUMN)

        people = []
        for row in reader:
            def cell(index):
                return clean(row[index]) if index is not None and index < len(row) else ""

            if not cell(columns["name"]):
                continue
            if approval is not None and cell(approval).lower() != "yes":
                continue

            person = {}
            for key, index in columns.items():
                value = cell(index)
                person[key] = split_list(value, LIST_FIELDS[key]) if key in LIST_FIELDS else value
            people.append(person)

    # An empty list is a valid result (nobody approved, or the last person asked
    # to be removed), so it is written out rather than keeping stale profiles.

    with open(json_path, "w", encoding="utf-8") as out:
        json.dump(people, out, ensure_ascii=False, indent=2)
        out.write("\n")

    print(f"Wrote {len(people)} people to {json_path}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("Usage: python3 scripts/sheet_to_json.py people.csv people.json")
    main(sys.argv[1], sys.argv[2])
