# Join – AI-Powered Kanban Board

A collaborative Kanban board with a built-in AI issue collector. Stakeholders can submit feature requests and bug reports via email — the AI automatically analyses the message and creates a prioritised ticket in the Triage column.

**Live:** [join.marcus-hartmann.net](https://join.marcus-hartmann.net)

---

## Features

- **Kanban board** with columns: Triage, To Do, In Progress, Awaiting Feedback, Done
- **Drag & Drop** between columns (desktop) + move menu (mobile)
- **AI Issue Collector:** Email → Mistral AI → ticket in Triage (fully automated)
- **Stakeholder landing page** with daily request counter and direct email link
- **Confirmation email** to the sender after successful ticket creation
- **Status email** to the sender when the ticket moves to another column
- **Mailbox filing:** processed emails move to `erledigt`, failed or over-limit emails to `zu bearbeiten` for manual review
- **Creator badge** (Internal / External) in the task detail view
- **Contact management** with alphabetical sorting
- **Guest login** without registration

---

## Demo

### As a Stakeholder (no login required)

1. Visit [join.marcus-hartmann.net](https://join.marcus-hartmann.net)
2. Click "Create request", then "Create Email Request" → send an email to `issue-collector@marcus-hartmann.net`
3. Write any subject and body — the AI generates a ticket from it
4. Wait for the confirmation email (approx. 30–60 seconds)
5. The new ticket appears in the Triage column of the [board](https://join.marcus-hartmann.net/board) (log in as guest to see it)
6. Move the ticket to another column — you get an email with the new status

> **Daily limit:** 10 emails per day (UTC). Every email uses up one slot before the AI is called, so the limit also caps the AI costs.

### As a Team Member

1. Visit [join.marcus-hartmann.net/login](https://join.marcus-hartmann.net/login)
2. Log in as guest or register
3. Move tickets between columns via drag & drop
4. Create, edit and delete tasks and contacts

---

## Tech Stack

| Area                | Technology                               |
| ------------------- | ---------------------------------------- |
| Framework           | Next.js 16 (App Router)                  |
| Language            | TypeScript                               |
| Styling             | Tailwind CSS                             |
| Database / Auth     | Supabase (PostgreSQL + RLS)              |
| App Hosting         | Vercel                                   |
| Workflow Automation | n8n (self-hosted, Hetzner Nuremberg, EU) |
| AI Model            | Mistral AI (`mistral-small-latest`)      |
| Drag & Drop         | @hello-pangea/dnd                        |
| Tests               | Jest, React Testing Library              |

---

## Local Development

1. Create a Supabase project, enable anonymous sign-ins (guest login) and run the files in [`supabase/migrations`](./supabase/migrations/) in order in the SQL editor.
2. Copy `env.example` to `.env.local` and fill in the values.
3. Start the app:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run the tests with `npm test`.

### Environment Variables

| Variable                        | Purpose                                                   |
| ------------------------------- | --------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase project URL                                      |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key                                         |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server-side database access of the API routes             |
| `JOIN_API_KEY`                  | Shared secret between n8n and the API routes              |
| `N8N_STATUS_WEBHOOK_URL`        | Secret webhook URL of the status workflow                 |
| `IMAP_PASSWORD`                 | Password of the collector mailbox, used to file emails    |

---

## n8n Workflows

Workflow JSON files and the setup guide (in German) are located in [`/n8n`](./n8n/).

**Workflow 1 – Email → Ticket:**
`IMAP Trigger → Loop guard → Daily limit → LLM analysis → POST /api/tasks → Confirmation email → File the email`

**Workflow 2 – Status change → Notification:**
`Webhook → Validation → Email to creator`

---

## API

### `POST /api/tasks`

Creates a task in the Triage column. Secured via `x-api-key` header.

```json
{
  "title": "required",
  "description": "optional",
  "category": "Technical Task | User Story",
  "priority": "urgent | medium | low",
  "due_date": "YYYY-MM-DD | null",
  "creator_email": "required (address or From header)"
}
```

Response: `201 { "id": "uuid" }`, or `429` if 10 tickets were created today (UTC).

### `POST /api/daily-limit`

Uses up one of the 10 daily slots. n8n calls it once per mail, before the AI call. Secured via `x-api-key` header.

Response: `200 { "date": "YYYY-MM-DD", "count": 3, "limit": 10, "limitReached": false }`

### `POST /api/auto-replies`

n8n calls it before every automatic email and only sends one on a `200`. Caps the emails per recipient and day. Secured via `x-api-key` header.

```json
{ "kind": "confirmation | notice", "from": "From header of the incoming email" }
```

Response: `200 { "recipient": "ada@example.com" }`, `422` without a usable address, or `429` if a cap is reached.

### `POST /api/mails/move`

Moves one mail of the collector mailbox from the inbox to `erledigt` or `zu bearbeiten`. Secured via `x-api-key` header. Needs `IMAP_PASSWORD`, and both folders must exist.

```json
{ "uid": 3, "folder": "erledigt | zu bearbeiten" }
```

Response: `200 { "uid": 3, "folder": "erledigt" }`, `404` if the mail is not in the inbox, or `500` with the cause.

### `POST /api/notify-status`

The board calls it when an external ticket changes its column. Requires a login. Recipient and status come from the database, never from the request.

```json
{ "taskId": "uuid" }
```
