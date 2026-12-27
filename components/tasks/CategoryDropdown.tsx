"use client";

import { useEffect, useRef, useState } from "react";
import { Category } from "@/lib/types";

const OPTIONS: Category[] = ["Technical Task", "User Story"];

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="#2A3647"
      aria-hidden="true"
      className={`transition-transform duration-100 shrink-0 ${open ? "rotate-180" : ""}`}
    >
      <path d="M7 10l5 5 5-5z" />
    </svg>
  );
}

interface CategoryDropdownProps {
  value: Category | null;
  onChange: (c: Category) => void;
  error?: string;
}

export default function CategoryDropdown({
  value,
  onChange,
  error,
}: CategoryDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const border = error ? "border-error" : "border-border";

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function select(option: Category) {
    onChange(option);
    setOpen(false);
  }

  return (
    <div className="flex flex-col gap-1.5" ref={ref}>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={`flex items-center justify-between h-12 px-4 w-full bg-white border cursor-pointer text-left transition-colors duration-100 ${open ? "rounded-t-control border-b-0" : "rounded-control hover:border-navy"} ${border}`}
        >
          <span className={`text-base ${value ? "text-navy" : "text-muted"}`}>
            {value ?? "Select task category"}
          </span>
          <ChevronIcon open={open} />
        </button>

        {open && (
          <div
            className={`absolute left-0 right-0 z-20 bg-white border border-t-0 rounded-b-control overflow-hidden shadow-raised ${border}`}
          >
            {OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => select(option)}
                className="block w-full text-left px-4 py-3 text-base text-navy cursor-pointer border-0 hover:bg-bg-app transition-colors duration-100"
              >
                {option}
              </button>
            ))}
          </div>
        )}
      </div>
      {error && <p className="text-error text-sm">{error}</p>}
    </div>
  );
}
