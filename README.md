# Team Talent Directory

A searchable directory of team members who are open to new roles. It is a plain
static site (HTML, CSS, JavaScript) hosted free on GitHub Pages. People sign up
through a Google Form, and the site refreshes itself from the Google Sheet every hour.

    Google Form  ->  Google Sheet  ->  GitHub Action (hourly)  ->  people.json  ->  the site

## Set it up

### 1. Connect the form's sheet

The site is built around the existing "C&P crew" Google Form. What happens to each answer:

| Form question | On the public site? |
| --- | --- |
| Name | Yes |
| Current or last role | Yes |
| City (choose all that apply) | Yes, and it powers the city filter |
| Titles you want (up to three) | Yes, shown as "Looking for" |
| Reel, portfolio or LinkedIn | Yes, as a button (first web address found in the answer) |
| Personal email | **No** |
| Phone (optional) | **No** |
| Where you'd love to work | **No** (can be switched on in `scripts/sheet_to_json.py`) |

If you rename a question in the form, update the matching line in
`PUBLIC_COLUMNS` at the top of `scripts/sheet_to_json.py`.

Already set up in the "C&P crew" responses spreadsheet:

- The form is linked to it (tab `Form Responses 1`).
- An `Approved` column sits at the end of that tab. Type `Yes` next to a person
  to put them on the site; leave it blank to keep them off.
- A `Public` tab pulls in only Name, Role, City, Titles and Link, and only for
  approved rows. It finds columns by their header text, so adding or
  reordering form questions does not break it (renaming one does).

Still to do:

1. Add a required consent checkbox to the form saying the person's name,
   role, city, target titles and link will appear on a public web page. Only
   approve people who have agreed.
2. In the spreadsheet: File > Share > Publish to web > choose the **Public**
   tab (not "Entire document") > **Comma-separated values (.csv)** > Publish.
   Copy the link. Publishing "Entire document" or the responses tab would
   expose personal emails and phone numbers.

### 2. Put the site on GitHub

1. Create a new **public** GitHub repository and upload everything in this folder
   (including the hidden `.github` folder).
2. Settings > Pages > Source: **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Settings > Secrets and variables > Actions > **Variables** > New repository
   variable: name `SHEET_CSV_URL`, value = the CSV link from step 1.
4. Actions tab > "Update directory data" > **Run workflow** to do the first sync.
   After that it runs every hour.

Your site is at `https://<your-username>.github.io/<repo-name>/`.

### 3. Make it yours

Edit `config.js`: site name, headline, the Join link (your form URL) and the
update/removal link. Colours are the variables at the top of `style.css`.

## Preview on your computer

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. (Opening `index.html` directly will not load
the data; it needs to be served.)

`people.json` ships with made-up sample people. To regenerate it from the sample
sheet:

```bash
python3 scripts/sheet_to_json.py sample-sheet.csv people.json
```

## Files

- `index.html`, `style.css`, `script.js` — the page
- `config.js` — your text and links
- `people.json` — the data the page shows (overwritten by the hourly sync)
- `scripts/sheet_to_json.py` — sheet CSV to `people.json`
- `.github/workflows/update-data.yml` — the hourly sync
- `sample-sheet.csv` — example of the sheet layout
