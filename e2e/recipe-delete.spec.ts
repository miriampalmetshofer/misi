import { expect, test, type Page } from "@playwright/test";

test("deleting a recipe keeps the planned meal and stale editors cannot change a replacement", async ({
  page,
}) => {
  const name = `Curry ${Date.now()}`;
  const recipesPath = "/speiseplan/rezepte";
  const recipeButton = (tab: Page) =>
    tab.getByRole("button", { name: `${name} bearbeiten` });

  async function addRecipe(ingredient: string) {
    await page.getByRole("button", { name: "Rezept hinzufügen" }).click();
    await page.getByLabel("Rezeptname").fill(name);
    await page.getByLabel("Produkt 1", { exact: true }).fill(ingredient);
    await page.getByRole("button", { name: "Speichern", exact: true }).click();
    await expect(recipeButton(page)).toBeVisible();
  }

  await page.goto(recipesPath);
  await addRecipe("Karotten");

  await page.goto("/speiseplan");
  const today = page.getByRole("region").filter({ hasText: "Heute" }).last();
  await today
    .getByRole("region", { name: "Abend", exact: true })
    .getByRole("button", { name: /Abendessen eintragen|Eintrag hinzufügen/ })
    .click();
  await page.getByLabel("Gericht oder Essen").fill(name);
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(recipeButton(page)).toBeVisible();

  const stale = await page.context().newPage();
  try {
    await stale.goto(recipesPath);
    await recipeButton(stale).click();
    await page.goto(recipesPath);
    await recipeButton(page).click();

    const openConfirmation = page.getByRole("button", { name: "Rezept löschen" });
    const confirmation = page.getByRole("alertdialog", { name: "Rezept löschen?" });
    await openConfirmation.click();
    await expect(confirmation).toContainText(name);
    await confirmation.getByRole("button", { name: "Abbrechen" }).click();
    await expect(openConfirmation).toBeFocused();
    await openConfirmation.click();
    await confirmation.getByRole("button", { name: "Löschen", exact: true }).click();
    await expect(recipeButton(page)).toHaveCount(0);
    await page.reload();
    await expect(recipeButton(page)).toHaveCount(0);

    await page.goto("/speiseplan");
    await expect(recipeButton(page)).toBeVisible();
    await expect(recipeButton(page).getByText("Rezept", { exact: true })).toHaveCount(0);

    await page.goto(recipesPath);
    await addRecipe("Paprika");

    await stale.getByRole("button", { name: "Speichern", exact: true }).click();
    await expect(stale.getByRole("alert")).toContainText("inzwischen geändert");
    await stale.getByRole("button", { name: "Rezept löschen" }).click();
    const staleConfirmation = stale.getByRole("alertdialog");
    await staleConfirmation.getByRole("button", { name: "Löschen", exact: true }).click();
    await expect(staleConfirmation.getByRole("alert")).toContainText("inzwischen geändert oder gelöscht");

    await page.reload();
    await recipeButton(page).click();
    await expect(page.getByLabel("Produkt 1", { exact: true })).toHaveValue("Paprika");
  } finally {
    await stale.close();
  }
});
