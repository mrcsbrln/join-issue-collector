import { render, screen } from "@testing-library/react";
import ContactDetail from "@/components/contacts/ContactDetail";

function renderContact(email: string) {
  render(
    <ContactDetail
      contact={{
        id: "1",
        name: "Ada",
        email,
        phone: null,
        color: "#29ABE2",
        created_at: "2026-01-01T00:00:00Z",
      }}
      onEdit={jest.fn()}
      onDelete={jest.fn()}
    />,
  );
}

describe("ContactDetail mail link", () => {
  it("links a plain address", () => {
    renderContact("ada@example.com");
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      "mailto:ada@example.com",
    );
  });

  it("does not let the address add fields to the mail", () => {
    renderContact("ada@example.com?bcc=evil@example.com");
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText(/bcc=/)).toBeInTheDocument();
  });

  it("encodes a question mark", () => {
    renderContact("ada@example.com?subject=x");
    expect(screen.getByRole("link").getAttribute("href")).not.toContain("?");
  });
});
