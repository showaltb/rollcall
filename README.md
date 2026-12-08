# Rollcall

This project imports registered adult Scouting leaders and generates mailing lists.

The member data, positions, and mailing list configuration is stored in the
a SQLite database.

Members and position assignments are taken from a Safeguarding Youth Training
export, which is exported from my.scouting.org under "Training Manager" by
selecting your district as the org level and then clicking "Report" under the
"Safeguarding Youth Training" section. Click the "Export CSV" button to download
the file to import.

You should periodically export this data an run `sh import-adults.sh
<filename.csv>` to add new members to the database and update positions.

## Setup

Create a `.env` file with your database URL. Example:

```sh
DATABASE_URL="file:./db/mydistrict.db"
```

Install dependencies with pnpm:

```sh
pnpm install
pnpm db:generate
pnpm db:push
```

Prisma and runtime scripts read `DATABASE_URL` from `.env`.

## Web admin pages

The web app now includes editable table pages for:

- Adults (`/adults`)
- Positions (`/positions`)
- Mailing lists (`/mailing-lists`)
- Mailing list export (`/mailing-list-export`)

Each page supports adding, editing, and deleting rows for its table, plus
managing associations in join tables directly from the detail panel.

Delete operations enforce referential integrity in the app layer: base rows
cannot be deleted while referenced by join-table rows.

The mailing list export page allows selecting one or more mailing lists and
generating recipient addresses in email-client format, with editable output and
a one-click copy action.

The Reports page lists adults who are excluded from mailing list exports,
including their names and email addresses.

Adults can be marked to exclude them from every mailing list export.

## Scripts

Run scripts with pnpm:

| Script                 | Command                                     | Description                                                                          |
| ---------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------ |
| Web development server | `pnpm dev`                                  | Starts the responsive Rollcall web app on port 3000.                                 |
| Web preview            | `pnpm start`                                | Builds and previews the web app on port 3000.                                        |
| Web production build   | `pnpm web:build`                            | Creates the TanStack Start production build.                                         |
| Unit tests             | `pnpm test`                                 | Runs the Vitest suite.                                                               |
| Type check             | `pnpm typecheck`                            | Runs TypeScript without emitting files.                                              |
| Lint                   | `pnpm lint`                                 | Runs Biome lint rules only (no formatter checks).                                    |
| Check                  | `pnpm check`                                | Runs full Biome checks (lint + formatting).                                          |
| Format                 | `pnpm format`                               | Formats files in place using Biome.                                                  |
| Generate Prisma client | `pnpm db:generate`                          | Generates Prisma client code to `generated/prisma` from `prisma/schema.prisma`.      |
| Sync DB schema         | `pnpm db:push`                              | Applies the Prisma schema to the SQLite database without creating migrations.        |
| Emit mailing list      | `pnpm emit:mailing-list -- "List Name" ...` | Reads the configured mailing list(s) and prints recipient names and addresses.       |
| Import adults          | `pnpm import:adults`                        | Parses SYT csv file, upserts members, and refreshes position links for those members |

Multiple mailing lists can be selected at once:

```sh
pnpm emit:mailing-list -- "Unit Key 3" "Unit Committee"
```

Convenience shell scripts are also included:

```sh
./import-adults.sh # Imports adults from SYT export
./roundtable.sh    # Emits the All Registered Adults mailing list
./committee.sh     # Emits the District Committee mailing list
```
