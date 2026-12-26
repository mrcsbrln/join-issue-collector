import { ImapFlow } from "imapflow";

const HOST = "mail.your-server.de";
const USER = "issue-collector@marcus-hartmann.net";
const TIMEOUT_MS = 10_000;
const MAX_UID = 2 ** 32 - 1;

const MAIL_FOLDERS = ["erledigt", "zu bearbeiten"] as const;

export type MailFolder = (typeof MAIL_FOLDERS)[number];

/** Its message names the cause and is safe to show to the workflow. */
export class MailboxError extends Error {}

export function isMailFolder(folder: unknown): folder is MailFolder {
  return MAIL_FOLDERS.some((name) => name === folder);
}

/** Only single UIDs: IMAP would read a string like "1:*" as the whole inbox. */
export function isMailUid(uid: unknown): uid is number {
  return Number.isInteger(uid) && Number(uid) > 0 && Number(uid) <= MAX_UID;
}

function createMailClient(): ImapFlow {
  const pass = process.env.IMAP_PASSWORD;
  if (!pass) throw new MailboxError("IMAP_PASSWORD is not set");
  return new ImapFlow({
    host: HOST,
    port: 993,
    secure: true,
    auth: { user: USER, pass },
    logger: false,
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  });
}

async function connect(client: ImapFlow) {
  // An "error" event without a listener would end the process. The pending call
  // rejects as well, so nothing is lost here.
  client.on("error", () => {});
  try {
    await client.connect();
  } catch {
    throw new MailboxError("Could not log in to the mailbox");
  }
}

/** Matches by name, because some servers keep folders below "INBOX.". */
async function findFolderPath(client: ImapFlow, folder: MailFolder) {
  const folders = await client.list();
  const match = folders.find(({ name }) => name.toLowerCase() === folder);
  if (!match) throw new MailboxError(`The mailbox has no folder "${folder}"`);
  return match.path;
}

async function moveFromInbox(client: ImapFlow, uid: number, path: string) {
  await client.mailboxOpen("INBOX");
  // A move of a missing mail succeeds without an error, so look for it first.
  const found = await client.search({ uid: String(uid) }, { uid: true });
  if (!found) throw new MailboxError("Could not search the inbox");
  if (found.length === 0) return false;
  const moved = await client.messageMove(String(uid), path, { uid: true });
  if (!moved) throw new MailboxError("The mail server refused the move");
  return true;
}

/** Moves one mail out of the inbox. Returns false if it is not in the inbox. */
export async function moveMail(uid: number, folder: MailFolder) {
  const client = createMailClient();
  try {
    await connect(client);
    const path = await findFolderPath(client, folder);
    return await moveFromInbox(client, uid, path);
  } finally {
    client.close();
  }
}
