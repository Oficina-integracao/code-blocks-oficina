import { expect, test } from "@playwright/test";

test.describe("Landing page", () => {
  test("apresenta o projeto ELLP/UTFPR e leva ao Workspace", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/Code Blocks Arduino/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("código Arduino");
    await expect(page.getByRole("main")).toContainText("ELLP");
    await expect(page.getByRole("main")).toContainText("UTFPR");

    await page.getByRole("main").getByRole("link", { name: "Acessar Workspace" }).click();

    await expect(page).toHaveURL(/\/workspace$/);
    await expect(page.locator(".blocklyToolboxDiv")).toBeVisible();
  });

  test("rola até a explicação de como funciona", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("link", { name: "Como funciona" }).click();

    await expect(page).toHaveURL(/#como-funciona$/);
    await expect(
      page.locator("#como-funciona").getByRole("heading", { level: 2 }),
    ).toBeInViewport();
  });

  test("navega pelo header até o Workspace e de volta ao início", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Navegação principal" });

    await nav.getByRole("link", { name: "Acessar Workspace" }).click();
    await expect(page).toHaveURL(/\/workspace$/);

    await nav.getByRole("link", { name: "Início" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
