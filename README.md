# Traceleaf

A manual file integrity checker for small local folders. It uses JavaScript, the browser File API and Web Crypto. No server, installer, analytics or file uploads.

![Sample results](preview.png)

## Quick start

1. Open index.html in current desktop Chrome or Edge. Choose **Try sample comparison** for one result of each kind.
2. Choose a trusted, non-empty folder under Trusted snapshot. Confirm the browser's folder selection prompt. Download the JSON snapshot and store it separately in a trusted location.
3. Reopen the app, import that JSON and select the current folder at the same level.
4. Filter results or expand a path to compare hashes. Export report saves every result, independent of the filter. Clear session discards the in-memory comparison.

## How the comparison works

SHA-256 hashes the bytes of each file. Two maps keyed by relative path identify added, removed, changed and unchanged files. The root name is ignored. Renaming a file counts as removal and addition. File order does not matter. Sorting paths takes O(n log n) time in addition to reading all bytes.

## Limits and privacy

Only files exposed by the browser are included. Empty directories, permissions and timestamps are ignored. Maximum 5,000 files, 64 MiB per file, 1,024 characters per path and 32 MiB per imported snapshot. Files are read sequentially. Avoid changing files during a scan.

Exports include relative paths and hashes. Keep them private. Snapshots are unsigned. An altered baseline can hide edits, and an identical hash does not establish whether the original was trustworthy. This tool does not detect malware or continuously monitor files.

## Verification

From this folder run `py -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/tests.html in Chrome or Edge to run the built-in checks. For a manual check, compare a folder with itself, then edit a text file and repeat. Expect a single Changed result. Use fictional examples for demonstrations.

## Author

**Pawan Kr. Pandit**  
Computer Science Student, Kalinga University, Raipur

[GitHub](https://github.com/pawan-kr-pandit) · [LinkedIn](https://www.linkedin.com/in/pawan-kumar-pandit-651954302/)
