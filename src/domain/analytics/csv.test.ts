import { describe, expect, it } from "vitest";
import { money } from "@/domain/commerce/money";
import { csvCell, eventsCsv, funnelCsv, toCsv } from "./csv";
import { computeFunnel } from "./funnel";

describe("csvCell", () => {
  it("leaves plain values alone and writes null as empty", () => {
    expect(csvCell("view_item")).toBe("view_item");
    expect(csvCell(42)).toBe("42");
    expect(csvCell(-3)).toBe("-3");
    expect(csvCell(null)).toBe("");
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("line\nbreak")).toBe('"line\nbreak"');
  });

  it("neutralises text a spreadsheet would run as a formula", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("-2")).toBe("'-2");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvCell("\tcmd")).toBe("'\tcmd");
  });
});

describe("toCsv", () => {
  it("joins rows with CRLF and ends with a line break", () => {
    expect(toCsv(["a", "b"], [[1, "x"]])).toBe("a,b\r\n1,x\r\n");
  });
});

describe("funnelCsv", () => {
  it("writes every funnel step with the same figures as the funnel", () => {
    const funnel = computeFunnel([
      { sessionId: "s1", name: "view_item" },
      { sessionId: "s1", name: "add_to_cart" },
      { sessionId: "s2", name: "view_item" },
    ]);
    expect(funnelCsv(funnel)).toBe(
      [
        "step,label,sessions,percent_of_previous,percent_of_first,drop_off",
        "view_item,Viewed a product,2,,,",
        "add_to_cart,Added to cart,1,50,50,1",
        "begin_checkout,Began checkout,0,0,0,1",
        "purchase,Placed a simulated order,0,,0,0",
        "",
      ].join("\r\n"),
    );
  });
});

describe("eventsCsv", () => {
  it("writes money as a decimal with its currency, and blanks for missing facts", () => {
    expect(
      eventsCsv([
        {
          createdAt: "2026-12-01T10:00:00.000Z",
          sessionId: "0b5c",
          name: "purchase",
          productId: null,
          quantity: null,
          value: money(12850, "USD"),
        },
        {
          createdAt: "2026-12-01T09:59:00.000Z",
          sessionId: "0b5c",
          name: "add_to_cart",
          productId: "prod_felt-desk-mat",
          quantity: 2,
          value: null,
        },
      ]),
    ).toBe(
      [
        "recorded_at_utc,session_id,event,product_id,quantity,value,currency",
        "2026-12-01T10:00:00.000Z,0b5c,purchase,,,128.50,USD",
        "2026-12-01T09:59:00.000Z,0b5c,add_to_cart,prod_felt-desk-mat,2,,",
        "",
      ].join("\r\n"),
    );
  });
});
