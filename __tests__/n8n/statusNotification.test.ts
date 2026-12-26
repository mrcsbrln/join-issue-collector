import collector from "@/n8n/join-issue-collector.json";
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

});

describe("Automatic mails", () => {
  // Senders can be forged: a mail with their text would reach a third party.
  const allowed = [
    "$json.recipient",
    "$json.body.creatorEmail",
    "$json.body.newStatus",
    "$json.body.taskId",
    "$('HTTP Post Request').first().json.id",
  ];
  const mails = [...collector.nodes, ...workflow.nodes].filter(({ type }) =>
    type.endsWith(".emailSend"),
  );

  it.each(mails.map(({ name, parameters }) => [name, parameters]))(
    "%s contains no text from the sender",
    (_name, parameters) => {
      const used = JSON.stringify(parameters).match(
        /\$(?:json|\('[^']+'\)\.first\(\)\.json)(?:\.(?!slice)\w+)*/g,
      );
      expect((used ?? []).filter((path) => !allowed.includes(path))).toEqual([]);
    },
  );
});
