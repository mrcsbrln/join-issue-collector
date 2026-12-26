/**
 * @jest-environment node
 */
import { renderToStaticMarkup } from "react-dom/server";
import Avatar, { getSafeAvatarColor } from "@/components/ui/Avatar";
import ContactList from "@/components/contacts/ContactList";
import ContactDetail from "@/components/contacts/ContactDetail";
import { Contact } from "@/lib/types";

const INJECTED =
  "red;position:fixed;inset:0;z-index:9999;background-image:url(//192.0.2.1/x.png)";
const FALLBACK = "#1FD7C1"; // palette color for "Alice"

const contact: Contact = {
  id: "c1",
  name: "Alice",
  email: "alice@example.com",
  phone: null,
  color: INJECTED,
  created_at: "2026-01-01T00:00:00Z",
};

const noop = () => {};

describe("getSafeAvatarColor", () => {
  it.each(["#FF7A00", "#29ABE2", "#ff7a00"])("keeps the hex color %s", (c) => {
    expect(getSafeAvatarColor("Alice", c)).toBe(c);
  });

  it.each([
    undefined,
    "",
    "red",
    "#FFF",
    "#FF7A00;position:fixed",
    "#FF7A00\n",
    "x\n#FF7A00",
    INJECTED,
  ])("falls back to the palette color for %j", (c) => {
    expect(getSafeAvatarColor("Alice", c)).toBe(FALLBACK);
  });
});

describe("server-rendered avatar styles", () => {
  it.each([
    ["filled Avatar", <Avatar key="f" name="Alice" color={INJECTED} filled />],
    ["outlined Avatar", <Avatar key="o" name="Alice" color={INJECTED} />],
    [
      "ContactList",
      <ContactList
        key="l"
        contacts={[contact]}
        selectedId={null}
        onSelect={noop}
        onAdd={noop}
      />,
    ],
    [
      "ContactDetail",
      <ContactDetail key="d" contact={contact} onEdit={noop} onDelete={noop} />,
    ],
  ])("%s drops CSS injected through the color", (_label, element) => {
    const html = renderToStaticMarkup(element);
    expect(html).toContain(FALLBACK);
    expect(html).not.toContain("position:fixed");
    expect(html).not.toContain("192.0.2.1");
  });
});
