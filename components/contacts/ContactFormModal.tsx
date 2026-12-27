"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Contact } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { randomAvatarColor, getInitials } from "@/lib/utils";
import { getSafeAvatarColor } from "@/components/ui/Avatar";
import JoinLogo from "@/components/ui/JoinLogo";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

interface FormValues {
  name: string;
  email: string;
  phone: string;
}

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

function CheckIcon() {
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

function PersonIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="text-muted shrink-0"
    >
      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="text-muted shrink-0"
    >
      <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="text-muted shrink-0"
    >
      <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
    </svg>
  );
}

const validateRequired = (value: string) =>
  value.trim() !== "" || "This field is required";

function getSubmitLabel(isEdit: boolean, loading: boolean): string {
  if (isEdit) return loading ? "Saving…" : "Save";
  return loading ? "Creating…" : "Create contact";
}

function FormAvatar({
  contact,
  className,
}: {
  contact: Contact | null;
  className: string;
}) {
  const backgroundColor = contact
    ? getSafeAvatarColor(contact.name, contact.color)
    : "#d1d1d1";
  return (
    <div
      className={`size-28 rounded-full items-center justify-center text-white text-4xl font-medium shrink-0 border-[3px] border-white shadow-card ${className}`}
      style={{ backgroundColor }}
    >
      {contact ? (
        getInitials(contact.name)
      ) : (
        <svg
          width="60"
          height="60"
          viewBox="0 0 24 24"
          fill="white"
          aria-hidden="true"
        >
          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
        </svg>
      )}
    </div>
  );
}

interface ContactFormModalProps {
  contact: Contact | null;
  onClose: () => void;
  onSuccess: () => void;
  onDelete?: () => void;
}

async function saveContact(values: FormValues, existing: Contact | null) {
  const supabase = createClient();
  const payload = {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim() || null,
  };
  if (existing) {
    const { error } = await supabase
      .from("contacts")
      .update(payload)
      .eq("id", existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("contacts").insert({
      ...payload,
      color: randomAvatarColor(values.name.trim()),
    });
    if (error) throw error;
  }
}

export default function ContactFormModal({
  contact,
  onClose,
  onSuccess,
  onDelete,
}: ContactFormModalProps) {
  const [loading, setLoading] = useState(false);
  const isEdit = contact !== null;

  useEffect(() => {
    document.body.classList.add("overflow-hidden");
    return () => document.body.classList.remove("overflow-hidden");
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      name: contact?.name ?? "",
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);
    try {
      await saveContact(values, contact);
      toast.success(
        isEdit
          ? "Contact successfully updated"
          : "Contact successfully created",
      );
      onSuccess();
    } catch {
      toast.error("Could not save contact. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" />
      <div className="fixed inset-0 z-50 overflow-y-auto" onClick={onClose}>
        <div className="flex min-h-full items-center justify-center p-2 lg:p-8">
          <div
            className="bg-white rounded-panel shadow-modal w-full max-w-[440px] lg:max-w-[1000px] relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button — positioned relative to the card, over the navy header on mobile */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-4 right-3 lg:top-8 lg:right-8 size-11 flex items-center justify-center text-white lg:text-navy hover:text-blue transition-colors duration-100 cursor-pointer border-0 bg-transparent z-10"
            >
              <CloseIcon />
            </button>

            {/* Single form — prevents duplicate register() calls */}
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="flex flex-col lg:flex-row lg:min-h-[500px]"
            >
              {/* Navy panel — top on mobile, left on desktop */}
              <div className="bg-navy flex flex-col gap-3 px-6 pt-10 pb-20 lg:w-[400px] lg:shrink-0 lg:justify-center lg:p-12">
                <div className="hidden lg:block">
                  <JoinLogo variant="light" width={55} />
                </div>
                <div className="flex flex-col gap-2">
                  <h1 className="text-page font-bold text-white lg:mt-6">
                    {isEdit ? "Edit contact" : "Add contact"}
                  </h1>
                  {!isEdit && (
                    <p className="text-lg text-white">
                      Tasks are better with a team!
                    </p>
                  )}
                </div>
                <div className="w-20 h-0.5 bg-blue mt-1" />
              </div>

              {/* Content area */}
              <div className="flex-1 relative flex flex-col">
                {/* Avatar: overlaps the navy panel below on mobile, beside it on desktop */}
                <FormAvatar
                  contact={contact}
                  className="self-center flex lg:hidden -mt-14 mb-8 relative z-10"
                />
                <FormAvatar
                  contact={contact}
                  className="hidden lg:flex absolute -left-14 top-1/2 -translate-y-1/2"
                />

                {/* Fields + Buttons */}
                <div className="flex flex-col flex-1 lg:justify-center gap-8 px-5 pb-8 lg:pl-24 lg:pr-12 lg:py-20">
                  {/* Fields */}
                  <div className="flex flex-col gap-5">
                    <Input
                      {...register("name", { validate: validateRequired })}
                      placeholder="Name"
                      icon={<PersonIcon />}
                      error={errors.name?.message}
                    />
                    <Input
                      {...register("email", { validate: validateRequired })}
                      placeholder="Email"
                      icon={<MailIcon />}
                      error={errors.email?.message}
                    />
                    <Input
                      {...register("phone")}
                      placeholder="Phone"
                      icon={<PhoneIcon />}
                    />
                  </div>

                  {/* Buttons: on mobile the X closes the add form */}
                  <div className="flex justify-center lg:justify-start gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={isEdit && onDelete ? onDelete : onClose}
                      className={isEdit ? "" : "max-lg:hidden"}
                    >
                      {isEdit && onDelete ? "Delete" : "Cancel"}
                    </Button>
                    <Button type="submit" disabled={loading}>
                      {getSubmitLabel(isEdit, loading)} <CheckIcon />
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
