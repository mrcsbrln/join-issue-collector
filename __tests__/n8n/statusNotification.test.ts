import workflow from "@/n8n/join-status-notification.json";

const nodes = workflow.nodes as unknown as {
  name: string;
  parameters: Record<string, unknown>;
}[];
const getNode = (name: string) => nodes.find((node) => node.name === name)!;

describe("Status notification workflow", () => {
  it("does not contain the secret webhook path", () => {
    expect(getNode("Status Change").parameters.path).toBe(
      "REPLACE_WITH_SECRET_PATH",
    );
  });

  it("sends plain text, because the title comes from a stranger's mail", () => {
    const { emailFormat, html } = getNode("Status Mail").parameters;
    expect(emailFormat).toBe("text");
    expect(html).toBeUndefined();
  });
});
