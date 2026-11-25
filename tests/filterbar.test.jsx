// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FilterBar from "@/components/ui/FilterBar";
import DataTable from "@/components/ui/DataTable";
afterEach(cleanup);
const panel = () => document.getElementById(screen.getByRole("button", { name: /Filters/ }).getAttribute("aria-controls"));
const has = (el, c) => el.className.split(/\s+/).includes(c);

describe("FilterBar (filters on phones)", () => {
  it("on a phone starts as just a Filters button, and tapping it shows and hides the filters", async () => {
    render(<FilterBar><input aria-label="Search" /></FilterBar>); const u = userEvent.setup(); const btn = screen.getByRole("button", { name: /Filters/ });
    expect(btn.getAttribute("aria-expanded")).toBe("false"); expect(has(panel(), "hidden")).toBe(true); expect(has(panel(), "block")).toBe(false);
    await u.click(btn); expect(btn.getAttribute("aria-expanded")).toBe("true"); expect(has(panel(), "block")).toBe(true); expect(has(panel(), "hidden")).toBe(false);
    await u.click(btn); expect(has(panel(), "hidden")).toBe(true);
  });
  it("on a desktop always shows the filters and hides the button, using CSS alone", () => {
    render(<FilterBar><input aria-label="Search" /></FilterBar>); expect(has(panel(), "md:block")).toBe(true); expect(has(screen.getByRole("button", { name: /Filters/ }), "md:hidden")).toBe(true);
  });
  it("keeps the actions (Add, Export) outside the collapsible panel, so they are always visible", () => {
    render(<FilterBar actions={<button>Add expense</button>}><input aria-label="Search" /></FilterBar>);
    expect(panel().contains(screen.getByRole("button", { name: "Add expense" }))).toBe(false);
  });
  it("shows how many filters are active, and a hint such as the period", () => {
    render(<FilterBar count={3} hint="This month"><span /></FilterBar>); const b = screen.getByRole("button", { name: /Filters/ }); expect(b.textContent).toContain("3"); expect(b.textContent).toContain("This month");
  });
  it("has no count badge when no filter is active", () => { render(<FilterBar count={0}><span /></FilterBar>); expect(screen.getByRole("button", { name: /Filters/ }).textContent).toBe("Filters"); });
});
describe("table cards on phones", () => {
  const cols = [{ key: "t", header: "Title", role: "title", cell: (r) => r.t }, { key: "c", header: "Category", cell: (r) => r.c }, { key: "a", header: "Amount", role: "amount", align: "right", cell: (r) => r.a }, { key: "x", role: "actions", cell: () => <button>Edit</button> }];
  it("are compact: small padding and text, tiny uppercase labels, a slim footer for actions", () => {
    const { container } = render(<DataTable columns={cols} rows={[{ id: "1", t: "Rent", c: "Housing", a: "BDT 5,000" }]} caption="x" />);
    const ul = container.querySelector("ul"); const li = ul.querySelector("li"); expect(has(li, "p-3")).toBe(true); expect(has(li, "rounded-xl")).toBe(true); expect(has(ul, "space-y-2")).toBe(true);
    const dt = li.querySelector("dt"); expect(has(dt, "uppercase")).toBe(true); expect(has(dt, "text-[10px]")).toBe(true); expect(has(li.querySelector("dd"), "text-[13px]")).toBe(true);
    expect(li.textContent).toContain("Rent"); expect(li.textContent).toContain("BDT 5,000"); expect(li.querySelector("button").textContent).toBe("Edit");
  });
});
