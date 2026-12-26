import { extractReplyAddress, getClaimKey } from "@/lib/autoReply";

describe("extractReplyAddress — one sender", () => {
  it.each([
    ["ada@example.com", "ada@example.com"],
    ["<ada@example.com>", "ada@example.com"],
    ["Ada Lovelace <Ada.Lovelace@Example.com>", "Ada.Lovelace@Example.com"],
    ['"Lovelace, Ada" <ada@example.com>', "ada@example.com"],
    ["Lovelace, Ada <ada@example.com>", "ada@example.com"],
    ["ada@example.com <ada@example.com>", "ada@example.com"],
    ["Ada\r\n <ada+join@example.com>", "ada+join@example.com"],
    ["ada @ example.com", "ada@example.com"],
    ["Ada <ada@[192.0.2.1]>", "ada@[192.0.2.1]"],
    ["Jörg <jörg@müller.example>", "jörg@müller.example"],
  ])("reads %s", (from, expected) => {
    expect(extractReplyAddress(from)).toBe(expected);
  });
});

describe("extractReplyAddress — comments", () => {
  it.each([
    "ada@example.com (Ada Lovelace)",
    "(Ada) ada@example.com",
    "Ada (Sales (EU)) <ada@example.com>",
    "Ada <ada(work)@example.com>",
    "Ada <ada@example.com> (victim@example.com)",
    'ada@example.com (5" disk)',
    "Ada :( <ada@example.com>",
  ])("reads %s", (from) => {
    expect(extractReplyAddress(from)).toBe("ada@example.com");
  });
});

describe("extractReplyAddress — quoted local parts", () => {
  it.each([
    ['"ada lovelace"@example.com', '"ada lovelace"@example.com'],
    ['Ada <"ada.l"@example.com>', '"ada.l"@example.com'],
    ['"Ada" <"ada (l)"@example.com>', '"ada (l)"@example.com'],
    ['"ada \\"l\\""@example.com (Ada)', '"ada \\"l\\""@example.com'],
  ])("reads %s", (from, expected) => {
    expect(extractReplyAddress(from)).toBe(expected);
  });
});

describe("extractReplyAddress — misleading headers", () => {
  it.each([
    '"<victim@example.com>" <ada@example.com>',
    '"<v1@example.com,v2@example.com>" <ada@example.com>',
    '"victim@example.com" ada@example.com',
    '"a \\" <victim@example.com>" <ada@example.com>',
    "<ada@example.com,victim@example.com>",
    "Ada <ada@example.com>, Victim <victim@example.com>",
  ])("returns a single address for %s", (from) => {
    expect(extractReplyAddress(from)).toBe("ada@example.com");
  });

  it.each([
    undefined,
    null,
    { value: [] },
    "",
    "Ada",
    "<>",
    "Undisclosed:;",
    '"ada@example.com"',
    '"<ada>"@example.com',
    `${"a".repeat(2000)}@example.com`,
  ])("returns null for %p", (from) => {
    expect(extractReplyAddress(from)).toBeNull();
  });
});

describe("getClaimKey", () => {
  it.each([
    "ada@example.com",
    "Ada@Example.COM",
    '"ada"@example.com',
    'a"d"a@example.com',
    '"a\\da"@example.com',
    "ada+join@example.com",
    '"ada+join"@example.com',
    "ada@example.com.",
  ])("counts %s as ada@example.com", (recipient) => {
    expect(getClaimKey(recipient)).toBe("ada@example.com");
  });

  it("counts both spellings of an umlaut domain as one", () => {
    expect(getClaimKey("ada@müller.example")).toBe(
      getClaimKey("ada@xn--mller-kva.example"),
    );
  });

  it.each(["bob@example.com", "ada@example.org", "ada@[192.0.2.1]"])(
    "keeps %s apart",
    (recipient) => {
      expect(getClaimKey(recipient)).toBe(recipient);
    },
  );
});
