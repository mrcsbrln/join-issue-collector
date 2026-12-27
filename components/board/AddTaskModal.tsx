"use client";

import { useEffect } from "react";
import { Contact, TaskStatus } from "@/lib/types";
import AddTaskForm from "@/components/tasks/AddTaskForm";

function CloseIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M18 6L6 18M6 6L18 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface AddTaskModalProps {
  contacts: Contact[];
  initialStatus: TaskStatus;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddTaskModal({
  contacts,
  initialStatus,
  onClose,
  onSuccess,
}: AddTaskModalProps) {
  useEffect(() => {
    document.body.classList.add("overflow-hidden");
    return () => document.body.classList.remove("overflow-hidden");
  }, []);

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" />
      <div className="fixed inset-0 z-50 overflow-y-auto" onClick={onClose}>
        <div className="flex min-h-full items-center justify-center p-2 lg:p-8">
          <div
            className="bg-white rounded-panel shadow-modal w-full max-w-[1040px] relative px-5 py-8 lg:p-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-4 lg:top-10 lg:right-10 size-11 flex items-center justify-center text-navy hover:text-blue transition-colors duration-100 cursor-pointer border-0 bg-transparent"
            >
              <CloseIcon />
            </button>
            <h1 className="text-heading font-bold text-black mb-6 lg:mb-8">
              Add Task
            </h1>
            <AddTaskForm
              contacts={contacts}
              initialStatus={initialStatus}
              onSuccess={onSuccess}
              onCancel={onClose}
            />
          </div>
        </div>
      </div>
    </>
  );
}
