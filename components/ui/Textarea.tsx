"use client";

import { TextareaHTMLAttributes, forwardRef, useId } from "react";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  error?: string;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className = "", ...props }, ref) => {
    const generatedId = useId();
    const textareaId = props.id ?? generatedId;
    return (
      <div className="flex flex-col gap-2 w-full">
        {label ? (
          <label htmlFor={textareaId} className="text-base text-navy">
            {label}
          </label>
        ) : null}
        <div
          className={[
            "w-full px-4 py-3 bg-white rounded-control border transition-all duration-100",
            error ? "border-error" : "border-border focus-within:border-blue",
          ].join(" ")}
        >
          <textarea
            id={textareaId}
            ref={ref}
            className={[
              "w-full bg-transparent text-navy placeholder:text-muted",
              "block outline-none border-none text-base resize-none",
              className,
            ].join(" ")}
            rows={4}
            {...props}
          />
        </div>
        {error ? <p className="text-error text-sm">{error}</p> : null}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";
export default Textarea;
