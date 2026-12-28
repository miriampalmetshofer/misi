import { expect, test } from "@playwright/test";
import { neon } from "@neondatabase/serverless";

test("reordering household todos persists across reloads", async ({ page }) => {
  const db = neon(process.env.E2E_DATABASE_URL!);
  const first = `Erste Aufgabe ${Date.now()}`;
  const second = `Zweite Aufgabe ${Date.now()}`;
  try {
    await db`insert into household_todo (title, sort_order) values (${first}, -2), (${second}, -1)`;
    await page.goto("/todos");
    const grips = page.getByRole("button", { name: new RegExp(`^(?:${first}|${second}) verschieben$`) });
    await expect(grips).toHaveCount(2);
    await expect(grips.first()).toHaveAccessibleName(`${first} verschieben`);
    const from = (await grips.first().boundingBox())!;
    const to = (await grips.last().boundingBox())!;
    const x = Math.round(from.x + from.width / 2);
    const startY = Math.round(from.y + from.height / 2);
    const endY = Math.round(to.y + to.height / 2);
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: startY }] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: endY }] });
    await expect(page.locator('[data-dragging="true"]')).toBeVisible();
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(grips.first()).toHaveAccessibleName(`${second} verschieben`);
    await expect(page.getByRole("list")).toHaveAttribute("aria-busy", "false");
    await page.reload();
    await expect(grips.first()).toHaveAccessibleName(`${second} verschieben`);

    await grips.first().press("ArrowDown");
    await expect(grips.first()).toHaveAccessibleName(`${first} verschieben`);
    await expect(page.getByRole("list")).toHaveAttribute("aria-busy", "false");
    await page.reload();
    await expect(grips.first()).toHaveAccessibleName(`${first} verschieben`);

    await grips.first().dragTo(grips.last());
    await expect(grips.first()).toHaveAccessibleName(`${second} verschieben`);
    await expect(page.getByRole("list")).toHaveAttribute("aria-busy", "false");
    await page.reload();
    await expect(grips.first()).toHaveAccessibleName(`${second} verschieben`);
  } finally {
    await db`delete from household_todo where title in (${first}, ${second})`;
  }
});
