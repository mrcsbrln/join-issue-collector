# n8n Workflows – Join AI Issue Collector

Dieses Verzeichnis enthält die n8n-Workflow-JSONs für den KI-basierten Issue Collector.

## Voraussetzungen

- n8n-Instanz (self-hosted oder Cloud)
- Postfach `issue-collector@marcus-hartmann.net` mit IMAP- und SMTP-Zugang und den Ordnern
  `erledigt` und `zu bearbeiten`
- API Key für Mistral AI
- Die Join-App ist deployt, und alle Migrationen aus `supabase/migrations` sind ausgeführt
- Join API Key: mit `openssl rand -hex 32` erzeugen und in Vercel als `JOIN_API_KEY` setzen

## Workflows

### 1. `join-issue-collector.json` – E-Mail → Ticket

**Ablauf:**

```
Email Trigger (IMAP)
  └─ Loop Guard: automatische Mails verwerfen
       └─ Limit Check: POST /api/daily-limit
            ├─ Limit erreicht → Limit-Mail → "zu bearbeiten"
            └─ Platz frei
                 └─ Basic LLM Chain (Mistral, mistral-small-latest)
                      └─ Parse LLM Response
                           └─ POST /api/tasks
                                ├─ Erfolg → Bestätigung mit Ticketnummer → "erledigt"
                                └─ Fehler → Fehler-Mail → "zu bearbeiten"
```

Vor jeder Antwortmail prüft `POST /api/auto-replies` die Limits (siehe unten).

**KI-Prompt:** steht im Node „Basic LLM Chain“. Die KI liefert Titel, Beschreibung,
Kategorie, Priorität, Fälligkeitsdatum und Unteraufgaben als JSON. Den Hinweis „Dieses
Ticket wurde KI-generiert“ ergänzt die App.

**Bekannte Grenze:** Holt n8n mehrere Mails in einem Lauf ab, entsteht nur aus der ersten
ein Ticket. Die übrigen bleiben im Posteingang.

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

1. Beide Workflows aus diesem Verzeichnis in n8n importieren
2. Credentials in n8n anlegen und in den Nodes auswählen:
   - **IMAP** für das Postfach (Port 993, SSL/TLS an)
   - **SMTP** für das Postfach (Port 587, SSL/TLS aus, die Verbindung nutzt STARTTLS)
   - **Mistral Cloud** mit dem API Key
   - **Header Auth** mit dem Namen `x-api-key` und dem Wert von `JOIN_API_KEY`
3. In der App `IMAP_PASSWORD` setzen
4. In Workflow 2 den Platzhalter im Webhook-Pfad ersetzen, dann die Production URL
   kopieren und in der App als `N8N_STATUS_WEBHOOK_URL` eintragen
5. Die App neu deployen, damit die Variablen gelten
6. Beide Workflows veröffentlichen
