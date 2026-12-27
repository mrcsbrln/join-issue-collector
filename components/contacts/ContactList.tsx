"use client";

import { Contact } from "@/lib/types";
import { getInitials } from "@/lib/utils";
import { getSafeAvatarColor } from "@/components/ui/Avatar";
import { buttonStyles } from "@/components/ui/buttonStyles";

function PersonAddIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="white"
      aria-hidden="true"
    >
      <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
    </svg>
  );
}

function ContactAvatar({ contact }: { contact: Contact }) {
  return (
    <div
      className="size-[42px] rounded-full flex items-center justify-center text-white text-sm font-medium shrink-0"
      style={{
        backgroundColor: getSafeAvatarColor(contact.name, contact.color),
      }}
    >
      {getInitials(contact.name)}
    </div>
  );
}

function groupByLetter(contacts: Contact[]): Record<string, Contact[]> {
  return contacts.reduce<Record<string, Contact[]>>((acc, c) => {
    const letter = (c.name[0] ?? "?").toUpperCase();
    (acc[letter] ??= []).push(c);
    return acc;
  }, {});
}

interface ContactListProps {
  contacts: Contact[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
}

function ContactRow({
  contact,
  selected,
  onSelect,
}: {
  contact: Contact;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex gap-4 items-center px-4 py-3 rounded-control w-full cursor-pointer border-0 text-left transition-colors duration-100 ${
        selected ? "bg-navy" : "bg-white hover:bg-navy/5"
      }`}
    >
      <ContactAvatar contact={contact} />
      <div className="flex flex-col gap-0.5 min-w-0">
        <span
          className={`text-base font-medium truncate ${selected ? "text-white" : "text-black"}`}
        >
          {contact.name}
        </span>
        <span
          className={`text-sm truncate ${selected ? "text-blue" : "text-blue-hover"}`}
        >
          {contact.email}
        </span>
      </div>
    </button>
  );
}

function LetterGroup({
  letter,
  contacts,
  selectedId,
  onSelect,
}: {
  letter: string;
  contacts: Contact[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div>
      <div className="px-4 pt-6 pb-2">
        <span className="text-base font-semibold text-ink-soft">{letter}</span>
      </div>
      <div className="h-px bg-border mb-2" />
      {contacts.map((contact) => (
        <ContactRow
          key={contact.id}
          contact={contact}
          selected={selectedId === contact.id}
          onSelect={() => onSelect(contact.id)}
        />
      ))}
    </div>
  );
}

export default function ContactList({
  contacts,
  selectedId,
  onSelect,
  onAdd,
}: ContactListProps) {
  const grouped = groupByLetter(contacts);

  return (
    <div className="w-full lg:w-96 lg:shrink-0 bg-white min-h-screen lg:min-h-0 lg:shadow-card flex flex-col lg:overflow-hidden">
      <div className="hidden lg:block px-6 pt-8 pb-2 shrink-0">
        <button
          type="button"
          onClick={onAdd}
          className={buttonStyles("primary", "md", "w-full")}
        >
          Add new contact
          <PersonAddIcon />
        </button>
      </div>
      <div className="lg:flex-1 lg:overflow-y-auto px-gutter lg:px-6 pb-8">
        {Object.entries(grouped).map(([letter, groupContacts]) => (
          <LetterGroup
            key={letter}
            letter={letter}
            contacts={groupContacts}
            selectedId={selectedId}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}
