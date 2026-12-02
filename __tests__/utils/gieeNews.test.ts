/** @jest-environment node */
import { toBlocks } from "../../utils/gieeNews";

describe("toBlocks", () => {
  it("leads, numbers headings and turns attributed quotes into cards", () => {
    const blocks = toBlocks(
      [
        "First *para*.",
        "## Why Now",
        "Body.",
        "## Why Now",
        '> "Quoted."\n>\n> — Dr. Ada Lovelace, Co-Founder, SPEC',
        "> Plain quote.",
      ].join("\n\n"),
    );
    expect(blocks[0]).toEqual({ type: "lead", html: "First <em>para</em>." });
    expect(blocks[1]).toEqual({ type: "h2", id: "why-now", html: "Why Now", n: 1 });
    expect(blocks[2]).toEqual({ type: "p", html: "Body." });
    expect(blocks[3]).toMatchObject({ id: "why-now-", n: 2 });
    expect(blocks[4]).toEqual({
      type: "quote",
      paras: ["Quoted."],
      name: "Dr. Ada Lovelace",
      role: "Co-Founder, SPEC",
    });
    expect(blocks[5]).toEqual({ type: "quote", paras: ["Plain quote."] });
  });
});
