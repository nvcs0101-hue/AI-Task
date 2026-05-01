# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI (via Replit AI Integrations) — vision model for bill extraction

## Application: Energybae Solar Load Calculator

A web tool for Energybae (a Pune-based solar energy company) that:
1. Accepts electricity bill uploads (PDF or image — MSEDCL / any Indian DISCOM)
2. Uses OpenAI GPT vision to extract key fields (units, load, tariff, amount, etc.)
3. Calculates solar system size recommendations and ROI projections
4. Generates a filled Excel report (`.xlsx`) with formatting, formulas, and calculations
5. Stores processing history in PostgreSQL

### Pages
- `/` — Upload bill + AI extraction + editable review + Excel download
- `/history` — Previously processed bills with re-download capability

### Key Files
- `artifacts/solar-calculator/` — React + Vite frontend
- `artifacts/api-server/src/routes/solar/` — Backend solar routes
  - `index.ts` — Express routes (extract-bill, generate-excel, history)
  - `billExtractor.ts` — OpenAI bill extraction (text + image)
  - `excelGenerator.ts` — ExcelJS Excel report generation
- `lib/db/src/schema/billRecords.ts` — DB schema for bill history
- `lib/integrations-openai-ai-server/` — OpenAI client library

### API Endpoints
- `POST /api/solar/extract-bill` — multipart/form-data with file → ExtractedBillData JSON
- `POST /api/solar/generate-excel` — ExtractedBillData JSON → Excel binary download
- `GET /api/solar/history` — Returns list of processed bill records

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
