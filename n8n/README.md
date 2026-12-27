# n8n Workflows – Join AI Issue Collector

Dieses Verzeichnis enthält die n8n-Workflow-JSONs für den KI-basierten Issue Collector.

## Voraussetzungen

- n8n-Instanz (self-hosted oder Cloud)
- IMAP-Zugang zum Postfach `issue-collector@marcus-hartmann.net`
- Anthropic API Key (Claude)
- Join API Key (generieren und in Vercel als `JOIN_API_KEY` setzen)

## Workflows

### 1. `join-issue-collector.json` – E-Mail → Ticket

**Ablauf:**

```
IMAP Trigger
  └─ Tageszähler prüfen (Static Data oder Google Sheet)
       ├─ ≥ 10/Tag → Limit-Mail an Absender → E-Mail nach "zu bearbeiten" → Stop
       └─ < 10/Tag
            └─ Claude AI Node (Message Parser)
                 └─ HTTP Request: POST https://join-ai.vercel.app/api/tasks
                      ├─ Erfolg → Zähler +1 → Bestätigungsmail → E-Mail nach "erledigt"
                      └─ Fehler → E-Mail nach "zu bearbeiten" → Fehler-Benachrichtigung
```

**Claude Prompt (AI Node):**

```
Du bist ein Assistent, der E-Mails in strukturierte Tickets umwandelt.
Analysiere diese E-Mail und antworte NUR mit einem validen JSON-Objekt (kein Markdown):

{
  "title": "Prägnanter Titel (max 60 Zeichen)",
  "description": "Vollständige Beschreibung des Anliegens",
  "category": "Technical Task" oder "User Story",
  "priority": "urgent" | "medium" | "low",
  "due_date": "YYYY-MM-DD" oder null
}

Bestimme priority nach diesen Regeln:
- urgent: Wörter wie "dringend", "kritisch", "sofort", "asap", "urgent", "critical"
- low: Wörter wie "irgendwann", "nice to have", "optional", "low priority"
- medium: alles andere

E-Mail Betreff: {{ $json.subject }}
E-Mail Body: {{ $json.text }}
E-Mail Absender: {{ $json.from.value[0].address }}
```

**HTTP Request Node (POST /api/tasks):**

- URL: `https://join-ai.vercel.app/api/tasks`
- Method: POST
- Header: `x-api-key: {{ $env.JOIN_API_KEY }}`
- Body (JSON):
  ```json
  {
    "title": "{{ $json.title }}",
    "description": "{{ $json.description }}",
    "category": "{{ $json.category }}",
    "priority": "{{ $json.priority }}",
    "due_date": "{{ $json.due_date }}",
    "creator_email": "{{ $('IMAP Trigger').item.json.from.value[0].address }}"
  }
  ```

---

### 2. `join-status-notification.json` – Statusänderung → E-Mail

**Ablauf:**

```
Webhook (POST, geheimer Pfad, antwortet sofort mit 200)
  └─ Filter: genau eine Adresse, eine gültige taskId und ein bekannter Status
       └─ E-Mail senden an creatorEmail
```

**Webhook Body:**

```json
{
  "taskId": "...",
  "taskTitle": "...",
  "newStatus": "triage | todo | in-progress | awaiting-feedback | done",
  "creatorEmail": "stakeholder@example.com"
}
```

**E-Mail Template:**

```
Betreff: Ihr Ticket wurde aktualisiert

Ihr Ticket hat einen neuen Status: <Status auf Deutsch>
Ticketnummer: <erste 8 Zeichen der taskId>
```

Titel und Beschreibung gehören in keine automatische Mail: Absender lassen sich fälschen,
und so könnte ein Fremder eigenen Text von dieser Domain an Dritte schicken.

Status-Mails gehen nur an Ersteller externer Tickets. Empfänger und Titel speichert die
Datenbank beim Anlegen über `POST /api/tasks` (Migration
`supabase/migrations/007_status_notices.sql`). Limits pro UTC-Tag: 10 pro Empfänger,
50 insgesamt.

Die JSON-Datei enthält statt des Webhook-Pfads den Platzhalter `REPLACE_WITH_SECRET_PATH`.
Nach dem Import im Node „Status Change“ durch einen zufälligen Pfad ersetzen, zum Beispiel
aus `openssl rand -hex 24`. Den echten Pfad nie ins Repository einchecken.

Danach die Production URL des Webhooks als
`N8N_STATUS_WEBHOOK_URL` in der App eintragen. Die URL ist geheim, denn wer sie kennt,
kann Mails an beliebige Adressen auslösen. Deshalb nie `NEXT_PUBLIC_` davorsetzen.

---

## Tageszähler (Throttling)

Der Node „Limit Check“ ruft für jede Mail **vor** dem KI-Aufruf `POST /api/daily-limit`
auf. Der Aufruf verbraucht einen von 10 Plätzen pro UTC-Tag, auch wenn später kein Ticket
entsteht. Bei `limitReached: true` geht die Mail ohne KI-Aufruf an die manuelle Prüfung.
`POST /api/tasks` lehnt zusätzlich mit 429 ab, sobald 10 Tickets angelegt sind.

Betreff und Text werden für den Prompt auf 200 und 5000 Zeichen gekürzt.

Voraussetzung: Migration `supabase/migrations/008_ticket_slots.sql` ist ausgeführt und die
App deployt. Der Zähler liegt in `ticket_slots`, an die Board-User nicht herankommen.

---

## Schutz vor Mail-Schleifen

- **Loop Guard** (direkt nach dem IMAP-Trigger) verwirft Mails vom eigenen Postfach,
  automatische Antworten (`Auto-Submitted`), Massenmails (`Precedence: bulk/junk/list`)
  und Bounces (`Return-Path: <>`). Sie bleiben im Posteingang.
- Vor jeder automatischen Mail fragt der Workflow `POST /api/auto-replies`. Nur bei
  Status 200 geht eine Mail raus, und nur an die zurückgegebene Adresse (`recipient`).
  Limits pro UTC-Tag: 10 Bestätigungen, 50 Limit-/Fehler-Mails, davon höchstens eine
  pro Empfänger.

Voraussetzung: Migration `supabase/migrations/005_auto_replies.sql` ist ausgeführt und
die App deployt. Ohne beides verschickt der Workflow keine Antworten.

---

## Mails verschieben

Am Ende verschiebt der Workflow jede Mail über `POST /api/mails/move`: nach `erledigt`,
wenn ein Ticket entstanden ist, sonst nach `zu bearbeiten`. n8n selbst hat keinen Node
dafür. Schlagen Limit Check, KI-Aufruf oder das Auslesen der Antwort fehl, bekommt der
Absender einen Hinweis und die Mail landet ebenfalls in `zu bearbeiten`.

Voraussetzung: Beide Ordner existieren im Postfach, und in der App ist `IMAP_PASSWORD`
gesetzt. Wird das Passwort des Postfachs geändert, muss es an drei Stellen neu hinein:
IMAP- und SMTP-Credential in n8n und `IMAP_PASSWORD` in der App. Sonst sperrt der
Mailserver n8n nach mehreren Fehlversuchen vorübergehend aus.

---

## Setup-Schritte

1. Workflows aus diesem Verzeichnis in n8n importieren
2. IMAP-Credentials für `issue-collector@marcus-hartmann.net` konfigurieren
3. Anthropic API Key als n8n Credential anlegen
4. `JOIN_API_KEY` als n8n Environment Variable setzen
5. In Workflow 2 den Platzhalter im Webhook-Pfad ersetzen, dann die Production URL kopieren → in der App als `N8N_STATUS_WEBHOOK_URL` eintragen
6. Beide Workflows aktivieren
