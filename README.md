# Tally Mongo Sync Connector

A production-ready local Node.js tool that reads data from TallyPrime (running on the same Windows machine) via its XML HTTP gateway and upserts it into MongoDB Atlas.

No cloud hosting. No dashboard. No internet exposure of Tally.

---

## Architecture

```
Windows PC
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│  TallyPrime ──HTTP XML──► Node.js Connector ──HTTPS──► MongoDB Atlas
│  (localhost:9000)          (this project)                (cloud)  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Data flow (one sync run)

1. `sync.js` parses CLI flags and calls a job (`dailySync` or `fullSync`).
2. `syncService` connects to MongoDB Atlas, ensures indexes exist, starts a sync log.
3. For each entity type the service calls a **fetcher** → fetcher posts XML to Tally → gets raw XML back.
4. A **parser** converts raw XML into plain JS objects.
5. A **repository** issues a MongoDB `bulkWrite` with `upsert: true`.
6. Sync log is updated with counts and status.

### Why edits to old ledgers/stock items/vouchers get reflected

| Entity | Strategy |
|---|---|
| **Ledgers** | All ledger masters are re-fetched every sync. Each ledger is matched by its Tally `GUID` (stable even after renames). `$set` replaces all fields, so edits to the name, parent group, opening balance, GST details etc. land in the same MongoDB document with no duplicate. |
| **Stock items** | Same as ledgers — full re-fetch, GUID-keyed upsert. |
| **Vouchers** | Re-fetched for a configurable date window (7 days back for `--daily`, entire FY for `--full`). Each voucher is keyed by its Tally `GUID`. Line entries for touched vouchers are deleted and re-inserted so changed line counts don't leave stale rows. |

---

## Folder structure

```
tally-mongo-sync-connector/
├── sync.js                          ← CLI entry point
├── health.js                        ← Standalone health check
├── package.json
├── .env.example
├── .gitignore
└── src/
    ├── config/
    │   └── index.js                 ← Loads .env, exports typed config
    ├── logging/
    │   └── logger.js                ← Winston console + rotating file logs
    ├── utils/
    │   ├── argParser.js             ← Minimal CLI flag parser
    │   ├── dateUtils.js             ← Financial year, Tally date format
    │   ├── retry.js                 ← Exponential back-off retry wrapper
    │   └── xmlUtils.js              ← fast-xml-parser wrapper + helpers
    ├── tally/
    │   ├── client.js                ← Axios HTTP client for Tally XML gateway
    │   ├── xmlTemplates.js          ← XML request builders for each entity
    │   ├── parsers/
    │   │   ├── companyParser.js
    │   │   ├── ledgerParser.js
    │   │   ├── groupParser.js
    │   │   ├── stockItemParser.js
    │   │   └── voucherParser.js
    │   └── fetchers/
    │       ├── companyFetcher.js
    │       ├── groupFetcher.js
    │       ├── ledgerFetcher.js
    │       ├── stockItemFetcher.js
    │       └── voucherFetcher.js
    ├── mongodb/
    │   ├── client.js                ← MongoDB Atlas connection singleton
    │   ├── indexes.js               ← Ensure all indexes on startup
    │   └── repositories/
    │       ├── companyRepo.js
    │       ├── ledgerRepo.js
    │       ├── groupRepo.js
    │       ├── stockItemRepo.js
    │       ├── voucherRepo.js
    │       └── syncLogRepo.js
    ├── services/
    │   ├── syncService.js           ← Orchestrates the full sync pipeline
    │   └── healthService.js         ← Tally + MongoDB connectivity checks
    ├── jobs/
    │   ├── dailySync.js             ← --daily mode wrapper
    │   └── fullSync.js              ← --full mode wrapper
    └── mock/
        ├── mockData.js              ← Sample companies/ledgers/vouchers
        └── mockClient.js            ← Drop-in replacement for real fetchers
```

---

## MongoDB collections and indexes

| Collection | Purpose | Unique key |
|---|---|---|
| `companies` | Company master | `tallyGuid` or `name` |
| `ledgers` | All ledger masters | `tallyGuid` (GUID-first), fallback `{companyName, name}` |
| `groups` | Account groups | `tallyGuid`, fallback `{companyName, name}` |
| `stockItems` | Stock item masters | `tallyGuid`, fallback `{companyName, name}` |
| `vouchers` | Voucher headers | `tallyGuid`, fallback `{companyName, voucherType, voucherNumber, date}` |
| `voucherEntries` | Flat line entries | Keyed by `voucherGuid` (replaced on re-sync) |
| `syncLogs` | Sync job history | `_id` (auto) |
| `settings` | Last sync time etc. | `key` |

---

## Windows setup

### Prerequisites

- Node.js 18+ — https://nodejs.org
- TallyPrime with XML gateway enabled (see Tally config below)
- MongoDB Atlas account with a free M0 cluster

### 1. Enable TallyPrime XML gateway

In TallyPrime:

1. Go to **F12 Configure → Advanced Configuration**
2. Under **TDL Configuration** → **Enable ODBC Server**: Yes
3. Set **Port**: 9000 (default)
4. Restart TallyPrime

Alternatively via `tally.ini` in the Tally application folder:

```ini
[Connectivity]
TallyPort=9000
```

### 2. Install the connector

```cmd
cd "C:\path\to\tally-mongo-sync-connector"
npm install
```

### 3. Configure environment

```cmd
copy .env.example .env
notepad .env
```

Fill in:

```env
MONGODB_URI=mongodb+srv://youruser:yourpassword@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=tally_sync
TALLY_HOST=localhost
TALLY_PORT=9000
```

### 4. Test connectivity

```cmd
node sync.js --health
```

Expected output:
```
  Tally   ✓  reachable at http://localhost:9000
  MongoDB ✓  connected to tally_sync
Health: ALL OK
```

### 5. Run first full sync

```cmd
node sync.js --full
```

### 6. Run daily end-of-day sync

```cmd
node sync.js --daily
```

### 7. Test without TallyPrime (mock mode)

```cmd
node sync.js --daily --mock
```

---

## CLI reference

```
node sync.js --health                          Check connectivity
node sync.js --daily                           Sync last 7 days of vouchers + all masters
node sync.js --full                            Sync full financial year
node sync.js --daily --mock                    Use built-in sample data
node sync.js --daily --from=2024-04-01 --to=2024-06-30   Custom date range
```

---

## Windows Task Scheduler — nightly auto-sync

### Option A: schtasks command (run once in cmd as Administrator)

```cmd
schtasks /create ^
  /tn "TallyMongoSync-Daily" ^
  /tr "\"C:\Program Files\nodejs\node.exe\" \"C:\path\to\tally connector\sync.js\" --daily" ^
  /sc DAILY ^
  /st 22:30 ^
  /ru SYSTEM ^
  /f
```

Change `22:30` to your preferred end-of-day time.

### Option B: batch file wrapper (recommended for logging)

Create `run-sync.bat` next to `sync.js`:

```bat
@echo off
cd /d "C:\path\to\tally connector"
"C:\Program Files\nodejs\node.exe" sync.js --daily
```

Then schedule it:

```cmd
schtasks /create ^
  /tn "TallyMongoSync-Daily" ^
  /tr "\"C:\path\to\tally connector\run-sync.bat\"" ^
  /sc DAILY ^
  /st 22:30 ^
  /ru SYSTEM ^
  /f
```

### Verify the scheduled task

```cmd
schtasks /query /tn "TallyMongoSync-Daily" /fo LIST
```

### Delete the task if needed

```cmd
schtasks /delete /tn "TallyMongoSync-Daily" /f
```

---

## XML request templates

### Ledger masters (Object export — includes GUID)

```xml
<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Export Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <EXPORTDATA>
      <REQUESTDESC>
        <STATICVARIABLES>
          <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
        </STATICVARIABLES>
        <REQUESTOBJECT>
          <OBJECTTYPE>Ledger</OBJECTTYPE>
        </REQUESTOBJECT>
      </REQUESTDESC>
    </EXPORTDATA>
  </BODY>
</ENVELOPE>
```

### Stock item masters

```xml
<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Export Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <EXPORTDATA>
      <REQUESTDESC>
        <STATICVARIABLES>
          <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
        </STATICVARIABLES>
        <REQUESTOBJECT>
          <OBJECTTYPE>Stock Item</OBJECTTYPE>
        </REQUESTOBJECT>
      </REQUESTDESC>
    </EXPORTDATA>
  </BODY>
</ENVELOPE>
```

### Vouchers (Day Book with date range)

```xml
<?xml version="1.0" encoding="utf-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Export Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <EXPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Day Book</REPORTNAME>
        <STATICVARIABLES>
          <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
          <SVFROMDATE>20240401</SVFROMDATE>
          <SVTODATE>20241231</SVTODATE>
        </STATICVARIABLES>
      </REQUESTDESC>
    </EXPORTDATA>
  </BODY>
</ENVELOPE>
```

---

## Upsert strategy — detailed explanation

### Masters (ledgers, stock items, groups)

```
Every sync run → full re-fetch of ALL masters

For each record:
  if tallyGuid exists:
    filter = { tallyGuid: record.guid }          ← stable, survives renames
  else:
    filter = { companyName, name }               ← fallback composite key

MongoDB op: bulkWrite → updateOne(filter, $set, upsert:true)

$set replaces every field → edits to name, parent, balance, GST details
      all land on the SAME document, no duplicate created.
```

### Vouchers

```
Sync fetches vouchers for a date window (daily=7 days, full=FY).

For each voucher:
  if tallyGuid exists:
    filter = { tallyGuid }
  else:
    filter = { companyName, voucherType, voucherNumber, date }

Header: bulkWrite → updateOne($set, upsert:true)
Entries:
  1. deleteMany({ voucherGuid: { $in: [...guids in batch] } })
  2. insertMany(fresh entries)
  → Handles cases where an edited voucher changes the number of lines.
```

---

## Environment variables reference

| Variable | Default | Description |
|---|---|---|
| `MONGODB_URI` | required | MongoDB Atlas connection string |
| `MONGODB_DB_NAME` | `tally_sync` | Database name |
| `TALLY_HOST` | `localhost` | TallyPrime host |
| `TALLY_PORT` | `9000` | TallyPrime XML gateway port |
| `TALLY_PROTOCOL` | `http` | Protocol (always http for local) |
| `TALLY_TIMEOUT_MS` | `30000` | Request timeout in ms |
| `SYNC_MODE` | `daily` | Default mode when no flag given |
| `VOUCHER_SYNC_FROM_DATE` | (auto) | Override voucher from date (YYYY-MM-DD) |
| `VOUCHER_SYNC_TO_DATE` | (auto) | Override voucher to date (YYYY-MM-DD) |
| `DAILY_VOUCHER_LOOKBACK_DAYS` | `7` | Days to look back in daily mode |
| `SYNC_LOG_LEVEL` | `info` | Winston log level |
| `LOG_DIR` | `logs` | Log file directory |
| `ENABLE_MOCK_MODE` | `false` | Use mock data without real Tally |

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `ECONNREFUSED localhost:9000` | TallyPrime is not running or XML gateway not enabled |
| `MongoServerError: bad auth` | Check MONGODB_URI credentials |
| `MongoNetworkTimeoutError` | Check Atlas IP allowlist — add `0.0.0.0/0` for home IP |
| Ledger edits not appearing | Ensure you run `--daily` or `--full` after editing in Tally; masters are always fully re-fetched |
| Old vouchers not updated | Increase `DAILY_VOUCHER_LOOKBACK_DAYS` or run `--full` |
| Duplicate key error | Run `node sync.js --health` first; index on the duplicate field may need dropping if seeded incorrectly |

---

## Logs

Logs are written to `logs/` (configurable via `LOG_DIR`):

- `sync-YYYY-MM-DD.log` — all log lines
- `error-YYYY-MM-DD.log` — errors only
- Files rotate daily, kept for 30 days, older files gzip-compressed

Each sync run also writes a document to the `syncLogs` collection in MongoDB for audit purposes.
