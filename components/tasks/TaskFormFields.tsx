"use client";

import { useId } from "react";
import { UseFormReturn, useWatch } from "react-hook-form";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";

export interface TaskFormValues {
  title: string;
  description: string;
  dueDate: string;
}

type TaskFormProps = { form: UseFormReturn<TaskFormValues> };

const REQUIRED_MESSAGE = "This field is required";

export function Required() {
  return <span className="text-[#FF8190]">*</span>;
}

export function CancelIcon() {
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

export function CheckIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 12L9.5 17.5L20 6"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="#2A3647"
      aria-hidden="true"
    >
      <path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" />
    </svg>
  );
}

/** Label above a control that is not a plain input. */
export function FormGroup({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-2">
      <span id={labelId} className="text-base text-navy">
        {label}
      </span>
      {children}
    </div>
  );
}

function DueDateField({ form }: TaskFormProps) {
  const id = useId();
  const value = useWatch({ control: form.control, name: "dueDate" });
  const error = form.formState.errors.dueDate?.message;
  const border = error
    ? "border-error"
    : "border-border hover:border-blue focus-within:border-blue";

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-base text-navy">
        Due date
        <Required />
      </label>
      <div
        className={`relative flex items-center justify-between h-12 px-4 bg-white border rounded-control transition-colors duration-100 ${border}`}
      >
        <span className={`text-base ${value ? "text-navy" : "text-muted"}`}>
          {value ? value.split("-").reverse().join("/") : "dd/mm/yyyy"}
        </span>
        <CalendarIcon />
        <input
          {...form.register("dueDate", {
            validate: (v) => v !== "" || REQUIRED_MESSAGE,
          })}
          id={id}
          type="date"
          onClick={(e) => e.currentTarget.showPicker?.()}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
      {error && <p className="text-error text-sm">{error}</p>}
    </div>
  );
}

export function TaskTextFields({ form }: TaskFormProps) {
  return (
    <>
      <Input
        {...form.register("title", {
          validate: (v) => v.trim() !== "" || REQUIRED_MESSAGE,
        })}
        label={
          <>
            Title
            <Required />
          </>
        }
        placeholder="Enter a title"
        error={form.formState.errors.title?.message}
      />
      <Textarea
        {...form.register("description")}
        label="Description"
        placeholder="Enter a Description"
      />
      <DueDateField form={form} />
    </>
  );
}

interface TaskFormLayoutProps {
  left: React.ReactNode;
  right: React.ReactNode;
  actions: React.ReactNode;
}

const COLUMN = "w-full lg:flex-1 lg:min-w-0 lg:max-w-[440px]";

/** Two columns on desktop; the actions line up with the right one. */
export function TaskFormLayout({ left, right, actions }: TaskFormLayoutProps) {
  return (
    <>
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-12 items-start">
        <div className={`flex flex-col gap-6 ${COLUMN}`}>{left}</div>
        <div className="hidden lg:block w-px self-stretch bg-border shrink-0" />
        <div className={`flex flex-col gap-6 ${COLUMN}`}>{right}</div>
      </div>
      <div className="flex lg:gap-12 mt-section">
        <div className={`hidden lg:block ${COLUMN}`} />
        <div className="hidden lg:block w-px shrink-0" />
        <div className={`flex justify-end gap-3 ${COLUMN}`}>{actions}</div>
      </div>
    </>
  );
}
