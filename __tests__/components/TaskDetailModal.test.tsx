import { render, screen } from "@testing-library/react";
import TaskDetailModal from "@/components/board/TaskDetailModal";
import { mockTask } from "../fixtures/task";

jest.mock("../../lib/supabase/client", () => ({ createClient: jest.fn() }));

function renderModal(creatorEmail: string) {
  render(
    <TaskDetailModal
      task={{
        ...mockTask,
        creator_type: "external",
        creator_email: creatorEmail,
      }}
      contacts={[]}
      onClose={jest.fn()}
      onDelete={jest.fn()}
      onUpdate={jest.fn()}
      onSubtaskToggle={jest.fn()}
    />,
  );
}

describe("TaskDetailModal — creator link", () => {
  it("links to the creator's address", () => {
    renderModal("kunde@firma.de");
    expect(screen.getByRole("link", { name: "E-mail" })).toHaveAttribute(
      "href",
      "mailto:kunde@firma.de",
    );
  });

  it("offers no link when the address carries a second recipient", () => {
    const email = "kunde@firma.de?bcc=attacker@evil.example";
    renderModal(email);
    expect(screen.queryByRole("link", { name: "E-mail" })).toBeNull();
    expect(screen.getByText(email)).toBeInTheDocument();
  });
});
