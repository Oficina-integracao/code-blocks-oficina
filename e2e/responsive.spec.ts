import { expect, test, type Page } from "@playwright/test";

/** Nenhum conteúdo pode forçar rolagem horizontal no celular. */
async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("Uso no celular", () => {
  for (const path of ["/", "/workspace"]) {
    test(`${path} cabe na largura da tela`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("main")).toBeVisible();

      await expectNoHorizontalScroll(page);
    });
  }

  test("menu do header abre, navega e fecha", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Abrir menu" });
    const nav = page.getByRole("navigation", { name: "Navegação principal" });
    await expect(nav).toBeHidden();

    await toggle.click();
    await expect(nav).toBeVisible();
    await nav.getByRole("link", { name: "Acessar Workspace" }).click();

    await expect(page).toHaveURL(/\/workspace$/);
    await expect(nav).toBeHidden();
  });

  test("workspace mostra os blocos e o código", async ({ page }) => {
    await page.goto("/workspace");

    await expect(page.locator(".blocklyToolboxDiv")).toBeVisible();
    await expect(page.getByLabel("Código Arduino C++")).toBeAttached();
  });
});
