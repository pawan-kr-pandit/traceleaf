# Traceleaf 2.0

**Compare a folder with a trusted copy, entirely in your browser.** Traceleaf uses SHA-256 to show which files changed, appeared or disappeared. It reads files locally and exports the results as JSON.

[Quick start](#quick-start) · [Sample results](#sample-results) · [How it works](#how-it-works) · [Tests](#tests) · [Author](#author)

![Traceleaf showing a sample folder comparison with one file in each of four categories](preview.png)

## Quick start

1. [Download the ZIP](https://github.com/pawan-kr-pandit/traceleaf/archive/refs/heads/main.zip) and extract it.
2. Open `index.html` in desktop Chrome or Edge. No installation or build step is required.
3. Select **Try sample comparison** to explore the results without selecting any personal files.

## What's new in 2.0

- Drop one folder onto either panel in desktop Chrome or Edge, or use the folder buttons. Progress tracks completed files.
- Switch between light and dark mode. The chart shows totals for the entire comparison. Search and status filters narrow the list only.
- Choose **Print / Save PDF** and select **Save as PDF** in the browser print dialog. PDF and JSON include all paths and hashes, even when results are filtered.
- Review the last ten comparisons in this page. History keeps timestamps and counts in memory only. Clear history or reload to remove it.
- Import existing v1 snapshots without conversion. Keep `index.html`, `style.css` and `app.js` together when extracting.

[Release history](CHANGELOG.md) · [Comparison logic](app.js)

## Sample results

The built-in demo compares two versions of a small project folder.

| File | Result | What happened |
| --- | --- | --- |
| `notes.txt` | **Changed** | The text changed from `draft` to `final`. |
| `new.csv` | **Added** | This path appears only in the current folder. |
| `old.csv` | **Removed** | This path appears only in the snapshot. |
| `index.html` | **Unchanged** | The path and file hash match. |

The two CSV files contain identical bytes. Traceleaf reports an addition and a removal because it compares files by relative path. It cannot tell whether someone renamed a file.

## Check your own folder

**Before making changes**

1. Under **Trusted snapshot**, select **Choose folder** and pick a non-empty folder you trust.
2. Select **Save snapshot**. Keep `traceleaf-snapshot.json` outside the folder so it won't appear as a new file during the next scan.

**When you want to compare**

1. Select **Import JSON** and open the saved snapshot.
2. Under **Current folder**, choose the folder at the same directory level. The outer folder name can differ.
3. Filter by status and expand a file to inspect its previous and current hashes.
4. Select **Export JSON** to save `traceleaf-report.json`. The report includes every result, even when a filter is active.

> **Keep the snapshot separate from the report.** The snapshot is the reference for your next check. The report records what changed in one comparison.

## How it works

The [JavaScript implementation](app.js) uses the browser File API to read one file at a time. The Web Crypto API computes a SHA-256 hash of each file's contents. Traceleaf stores each relative path and hash in a map, then compares the combined set of paths from both scans.

### Scope and privacy

- **Local processing.** Files stay in the browser. Exports contain relative paths and hashes, so keep them private.
- **Trust.** Snapshots are unsigned. Keep a trusted copy somewhere it cannot be modified alongside the files. A matching hash does not establish that a file is safe.
- **Coverage.** Each scan checks only files the browser provides. It ignores empty directories, timestamps and permissions. Avoid editing files while a scan is running.
- **Purpose.** Traceleaf checks for changes on demand. It does not monitor folders continuously or detect malware.

| Limit | Maximum |
| --- | ---: |
| Files per scan | 5,000 |
| Individual file size | 64 MiB |
| Relative path length | 1,024 characters |
| Imported snapshot size | 32 MiB |

## Tests

The [browser test suite](tests.html) checks a known SHA-256 value, all four comparison states, valid snapshot imports and rejection of duplicate paths, malformed hashes and empty snapshots. It also exercises directory batches, nested paths, snapshot compatibility, the dashboard, search and session cleanup.

On Windows, open PowerShell in the extracted folder. With Python 3 installed, run the following command to serve the test page locally.

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Open [the local test page](http://127.0.0.1:8000/tests.html) and look for twelve `PASS` lines. Press **Ctrl+C** in PowerShell to stop the server.

For a manual check, take a snapshot of a test folder, edit one text file and compare again. Expect one **Changed** result and no additions or removals.

## Author

**Pawan Kr. Pandit**  
Computer Science Student, Kalinga University, Raipur

[GitHub](https://github.com/pawan-kr-pandit) · [LinkedIn](https://www.linkedin.com/in/pawan-kumar-pandit-651954302/)

