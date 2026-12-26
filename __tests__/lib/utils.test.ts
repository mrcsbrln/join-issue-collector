import {
  getInitials,
  randomAvatarColor,
  formatDate,
  isOverdue,
  clsx,
  buildMailtoHref,
} from "@/lib/utils";

describe("getInitials", () => {
  it("returns two uppercase initials for a full name", () => {
    expect(getInitials("Marcus Hartmann")).toBe("MH");
  });

  it("returns first letter for a single name", () => {
    expect(getInitials("Marcus")).toBe("M");
  });

  it("uses first and last part for multi-word names", () => {
    expect(getInitials("Anna van Den Berg")).toBe("AB");
  });

  it("handles leading/trailing whitespace", () => {
    expect(getInitials("  John Doe  ")).toBe("JD");
  });

  it.each(["", "   ", "\t\n"])("returns a placeholder for %j", (name) => {
    expect(getInitials(name)).toBe("?");
  });
});

describe("randomAvatarColor", () => {
  it("returns a hex color string", () => {
    expect(randomAvatarColor("Marcus")).toMatch(/^#[0-9A-F]{6}$/i);
  });

  it("returns the same color for the same name", () => {
    expect(randomAvatarColor("Alice")).toBe(randomAvatarColor("Alice"));
  });

  it("is deterministic — 'Alice' always maps to the same color", () => {
    expect(randomAvatarColor("Alice")).toBe("#1FD7C1");
  });
});

describe("formatDate", () => {
  it("formats ISO date to dd/MM/yyyy", () => {
    expect(formatDate("2026-05-19")).toBe("19/05/2026");
  });

  it("formats a year-boundary date correctly", () => {
    expect(formatDate("2025-01-01")).toBe("01/01/2025");
  });
});

describe("isOverdue", () => {
  it("returns true for a past date", () => {
    expect(isOverdue("2000-01-01")).toBe(true);
  });

  it("returns false for a future date", () => {
    expect(isOverdue("2099-12-31")).toBe(false);
  });
});

describe("clsx", () => {
  it("joins non-falsy class strings", () => {
    expect(clsx("a", "b", "c")).toBe("a b c");
  });

  it("filters out falsy values", () => {
    expect(clsx("a", false, undefined, null, "b")).toBe("a b");
  });

  it("returns empty string when all values are falsy", () => {
    expect(clsx(false, null, undefined)).toBe("");
  });
});

describe("buildMailtoHref", () => {
  it.each([
    ["kunde@firma.de", "mailto:kunde@firma.de"],
    ["kunde+join@firma.de", "mailto:kunde%2Bjoin@firma.de"],
    ["Max Kunde <kunde@firma.de>", "mailto:kunde@firma.de"],
    ["Kunde, Max <kunde@firma.de>", "mailto:kunde@firma.de"],
    ["kunde@firma.de (Max Kunde)", "mailto:kunde@firma.de"],
    ['"max kunde"@firma.de', "mailto:%22max%20kunde%22@firma.de"],
  ])("links %s to its single address", (value, href) => {
    expect(buildMailtoHref(value)).toBe(href);
  });

  it.each([
    "kunde@firma.de?bcc=attacker%40evil.example&body=x",
    "kunde@firma.de?subject=x&body=y#z",
    "kunde@firma.de%3Fbcc=attacker%40evil.example",
  ])("keeps %s from adding draft fields", (value) => {
    const href = buildMailtoHref(value);
    expect(href).toMatch(/^mailto:kunde@firma\.de%/);
    expect(href).not.toMatch(/[?&#]|%3Fbcc=/);
  });

  it.each([
    "",
    "   ",
    "<>",
    "kunde@firma.de?bcc=attacker@evil.example",
    "kunde@firma.de,attacker@evil.example",
    "kunde@firma.de;attacker",
    "kunde@firma.de\r\nBcc: attacker",
  ])("returns null for %j", (value) => {
    expect(buildMailtoHref(value)).toBeNull();
  });
});
