import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ContactList from "@/components/contacts/ContactList";
import { Contact } from "@/lib/types";

function buildContact(id: string, name: string): Contact {
  return {
    id,
    name,
    email: `${id}@example.com`,
    phone: null,
    color: "#29ABE2",
    created_at: "2026-01-01T00:00:00Z",
  };
}

function renderList(contacts: Contact[]) {
  const onSelect = jest.fn();
  render(
    <ContactList
      contacts={contacts}
      selectedId={null}
      onSelect={onSelect}
      onAdd={jest.fn()}
    />,
  );
  return onSelect;
}

describe("ContactList", () => {
  it.each(["", "   "])(
    "keeps every contact selectable when one is named %j",
    async (name) => {
      const onSelect = renderList([
        buildContact("blank", name),
        buildContact("alice", "Alice Example"),
      ]);

      expect(screen.getByText("Alice Example")).toBeInTheDocument();
      await userEvent.click(screen.getByText("blank@example.com"));
      expect(onSelect).toHaveBeenCalledWith("blank");
    },
  );

  it("groups contacts under their uppercase first letter", () => {
    renderList([
      buildContact("bob", "bob Example"),
      buildContact("ben", "Ben Example"),
    ]);

    expect(screen.getAllByText("B")).toHaveLength(1);
  });
});
