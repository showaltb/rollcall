# Nolachuckey

This project imports registered adult Scouting leaders and generates mailing lists.

The member data, positions, and mailing list configuration is stored in the
`nolachuckey.db` SQLite database and accessed through Prisma ORM.

Members and position assignments is taken from `SYT_Nolachuckey_02.csv`, which
is exported from my.scouting.org under "Training Manager" by selecting
"Nolachuckey 02" as the org level and then clicking "Report" under the
"Safeguarding Youth Training" section.

You should periodically export this data an run `pnpm import:adults` to add new
members to the database.

## Setup

Install dependencies with pnpm:

```sh
pnpm install
pnpm db:generate
pnpm db:push
```

Create a `.env` file with your database URL:

```sh
DATABASE_URL="file:./db/nolachuckey.db"
```

Prisma and runtime scripts read `DATABASE_URL` from `.env`.

## Scripts

Run TypeScript scripts with pnpm:

| Script                  | Command                                     | Description                                                                                      |
| ----------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Development entry point | `pnpm dev`                                  | Runs `src/index.ts`.                                                                             |
| Start                   | `pnpm start`                                | Runs the same entry point as `pnpm dev`.                                                         |
| Type check              | `pnpm typecheck`                            | Runs TypeScript without emitting files.                                                          |
| Lint                    | `pnpm lint`                                 | Runs Biome lint rules only (no formatter checks).                                                |
| Check                   | `pnpm check`                                | Runs full Biome checks (lint + formatting).                                                      |
| Format                  | `pnpm format`                               | Formats files in place using Biome.                                                              |
| Generate Prisma client  | `pnpm db:generate`                          | Generates Prisma client code to `generated/prisma` from `prisma/schema.prisma`.                  |
| Sync DB schema          | `pnpm db:push`                              | Applies the Prisma schema to the SQLite database without creating migrations.                    |
| Emit mailing list       | `pnpm emit:mailing-list -- "List Name" ...` | Reads the configured mailing list(s) and prints recipient names and addresses.                   |
| Import adults           | `pnpm import:adults`                        | Parses `SYT_Nolachuckey_02.csv`, upserts members, and refreshes position links for those members |

Multiple mailing lists can be selected at once:

```sh
pnpm emit:mailing-list -- "Unit Key 3" "Unit Committee"
```

Convenience shell scripts are also included:

```sh
./roundtable.sh    # Emits the All Registered Adults mailing list
./committee.sh     # Emits the District Committee mailing list
```
