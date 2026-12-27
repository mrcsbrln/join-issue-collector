"use client";

import { Contact } from "@/lib/types";
import { buildMailtoHref, getInitials } from "@/lib/utils";
import { getSafeAvatarColor } from "@/components/ui/Avatar";

function EditIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
    </svg>
  );
}

interface ContactDetailProps {
  contact: Contact;
  onEdit: () => void;
  onDelete: () => void;
}

export default function ContactDetail({
  contact,
  onEdit,
  onDelete,
}: ContactDetailProps) {
  const mailtoHref = buildMailtoHref(contact.email);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex gap-5 lg:gap-8 items-center">
        <div
          className="size-20 xl:size-28 rounded-full flex items-center justify-center text-white text-heading xl:text-4xl font-medium shrink-0 shadow-card"
          style={{
            backgroundColor: getSafeAvatarColor(contact.name, contact.color),
          }}
        >
          {getInitials(contact.name)}
        </div>
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-heading font-semibold text-black break-words">
            {contact.name}
          </span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onEdit}
              className="flex items-center gap-2 h-11 text-navy text-base cursor-pointer border-0 bg-transparent hover:text-blue transition-colors duration-100"
            >
              <EditIcon />
              Edit
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="flex items-center gap-2 h-11 text-navy text-base cursor-pointer border-0 bg-transparent hover:text-blue transition-colors duration-100"
            >
              <DeleteIcon />
              Delete
            </button>
          </div>
        </div>
      </div>

      <div className="text-xl text-black">Contact Information</div>

      <div className="flex flex-col gap-6 text-base">
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-black">Email</span>
          {mailtoHref ? (
            <a
              href={mailtoHref}
              className="text-blue-hover wrap-break-word hover:underline"
            >
              {contact.email}
            </a>
          ) : (
            <span className="text-black">{contact.email}</span>
          )}
        </div>
        {contact.phone && (
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-black">Phone</span>
            <span className="text-black">{contact.phone}</span>
          </div>
        )}
      </div>
    </div>
  );
}
