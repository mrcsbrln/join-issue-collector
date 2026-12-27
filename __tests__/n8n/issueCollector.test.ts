import workflow from "@/n8n/join-issue-collector.json";

type Link = { node: string };
type Mail = { from?: string; metadata?: Record<string, string> };

const connections = workflow.connections as unknown as Record<
  string,
  { main?: Link[][] }
>;
const nodes = workflow.nodes as unknown as {
  name: string;
  type: string;
  onError?: string;
  parameters: Record<string, string>;
}[];

const getNode = (name: string) => nodes.find((node) => node.name === name)!;

function getSources(target: string) {
  return Object.entries(connections).flatMap(([name, { main = [] }]) =>
    main.flatMap((links, output) =>
      links.filter(({ node }) => node === target).map(() => ({ name, output })),
    ),
  );
}

function passesGuard(json: Mail) {
  const run = new Function("$input", getNode("Loop Guard").parameters.jsCode);
  return run({ all: () => [{ json }] }).length === 1;
}

describe("Loop Guard", () => {
  const from = "Ada <ada@example.com>";

  it("is the only node after the trigger", () => {
    expect(connections["Email Trigger (IMAP)"].main).toEqual([
      [{ node: "Loop Guard", type: "main", index: 0 }],
    ]);
  });

  it.each<Mail>([
    { from },
    { from, metadata: { "return-path": "<ada@example.com>" } },
    { from, metadata: { "auto-submitted": "No", precedence: "normal" } },
  ])("passes %j", (mail) => {
    expect(passesGuard(mail)).toBe(true);
  });

  it.each<Mail>([
    { from: "Issue-Collector@marcus-hartmann.net" },
    { from: '"<issue-collector@marcus-hartmann.net>" <ada@example.com>' },
    { from, metadata: { "auto-submitted": "auto-replied" } },
    { from, metadata: { "auto-submitted": "auto-generated; x=1" } },
    { from, metadata: { precedence: "Bulk" } },
    { from, metadata: { precedence: "junk" } },
    { from, metadata: { precedence: "list" } },
    { from, metadata: { "return-path": "<>" } },
  ])("drops %j", (mail) => {
    expect(passesGuard(mail)).toBe(false);
  });
});

describe("Daily limit", () => {
  it("reserves a slot before the AI call", () => {
    const { method, url } = getNode("Limit Check").parameters;
    expect(method).toBe("POST");
    expect(url).toMatch(/\/api\/daily-limit$/);
    expect(getSources("If Limit")).toEqual([
      { name: "Limit Check", output: 0 },
    ]);
    expect(getSources("Basic LLM Chain")).toContainEqual({
      name: "If Limit",
      output: 1,
    });
  });

  it("caps the length of the prompt", () => {
    const { text } = getNode("Basic LLM Chain").parameters;
    expect(text).toContain(".slice(0, 200)");
    expect(text).toContain(".slice(0, 5000)");
  });
});

describe("Parse LLM Response", () => {
  it("passes the whole From header on to the API", () => {
    const from = '"<victim@example.com>" <ada@example.com>';
    const code = getNode("Parse LLM Response").parameters.jsCode;
    const [{ json }] = new Function("$input", "$", code)(
      { first: () => ({ json: { text: '{"title":"Dark mode"}' } }) },
      () => ({ first: () => ({ json: { from } }) }),
    );
    expect(json.creator_email).toBe(from);
  });
});

describe("Automatic replies", () => {
  const mailNodes = nodes.filter(({ type }) => type.endsWith(".emailSend"));

  it("covers the three mails", () => {
    expect(mailNodes).toHaveLength(3);
  });

  it.each(mailNodes.map(({ name }) => name))(
    "sends %s only to a claimed recipient",
    (name) => {
      const sources = getSources(name);
      expect(sources).toHaveLength(1);
      expect(sources[0].output).toBe(0);
      const claim = getNode(sources[0].name);
      expect(claim.parameters.url).toMatch(/\/api\/auto-replies$/);
      expect(claim.onError).toBe("continueErrorOutput");
      expect(getNode(name).parameters.toEmail).toBe(
        "=<{{ $json.recipient }}>",
      );
    },
  );

  it.each([
    ["Claim Limit Notice", "Move zu bearbeiten Limit"],
    ["Claim Confirmation", "Move to Erledigt"],
    ["Claim Error Notice", "Move zu bearbeiten"],
  ])("still files the mail when %s is refused", (claim, move) => {
    expect(connections[claim].main?.[1].map(({ node }) => node)).toEqual([
      move,
    ]);
  });
});

describe("Filing the mail", () => {
  it.each([
    ["Move to Erledigt", "erledigt"],
    ["Move zu bearbeiten", "zu bearbeiten"],
    ["Move zu bearbeiten Limit", "zu bearbeiten"],
  ])("%s moves the processed mail to %s", (name, folder) => {
    const { url, jsonBody } = getNode(name).parameters;
    expect(url).toMatch(/\/api\/mails\/move$/);
    expect(jsonBody).toContain("json.attributes?.uid");
    expect(jsonBody).toContain(`folder: '${folder}'`);
  });

  it.each(["Limit Check", "Basic LLM Chain", "Parse LLM Response"])(
    "sends the error notice when %s fails",
    (name) => {
      expect(getNode(name).onError).toBe("continueErrorOutput");
      expect(getSources("Claim Error Notice")).toContainEqual({
        name,
        output: 1,
      });
    },
  );
});
