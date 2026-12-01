import { expect, test, type Page } from "@playwright/test";
import {
  belowBlock,
  blockCorner,
  canvasOrigin,
  chooseOption,
  codePanel,
  dragFromFlyout,
  editField,
  moveBlock,
  openCategory,
  openWorkspace,
  toolboxCorner,
} from "./helpers/blockly";

/** O quickstart exige atualização do código em menos de 1 s. */
const INSTANT = { timeout: 1_000 };

const workspaceNotice = (page: Page) =>
  page.getByRole("alert").filter({ hasText: "Vamos tentar de outro jeito?" });

/** Coleta erros de console e exceções não tratadas do navegador. */
function trackBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

/** declarar int idade = 18, seguido de "se idade ≥ 18 faça ... senão ...". */
async function assembleAgeAlgorithm(page: Page) {
  const origin = await canvasOrigin(page);
  await openCategory(page, /Variáveis/);
  await dragFromFlyout(page, "declarar", { x: origin.x + 360, y: origin.y + 60 });
  await editField(page, "variavel", "idade");
  await editField(page, "0", "18");

  await openCategory(page, /Decisões/);
  await dragFromFlyout(page, "senão", await belowBlock(page, "declarar"));

  const condition = await blockCorner(page, "verdadeiro");
  await openCategory(page, /Continhas/);
  await dragFromFlyout(page, "=", condition);
  await chooseOption(page, "=", "≥");
  await editField(page, "0", "18", 1);

  const left = await blockCorner(page, "0");
  await openCategory(page, /Variáveis/);
  await dragFromFlyout(page, "item", left);
  page.once("dialog", (dialog) => dialog.accept("idade"));
  await chooseOption(page, "item", "Renomear");
}

test.describe("Cenário 1: blocos visuais para código Arduino", () => {
  test("monta idade = 18 com se/senão e gera o C/C++ na hora", async ({ page }) => {
    const errors = trackBrowserErrors(page);
    await openWorkspace(page);

    await assembleAgeAlgorithm(page);

    const code = codePanel(page);
    await expect(code).toContainText(/if \(idade >= 18\) \{\s*\} else \{\s*\}/, INSTANT);
    await expect(code).toContainText("int idade = 18;");
    await expect(code).toContainText("void setup() {");
    await expect(code).toContainText("void loop() {");
    await expect(workspaceNotice(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("atualiza o código ao desconectar e ao apagar blocos", async ({ page }) => {
    const errors = trackBrowserErrors(page);
    await openWorkspace(page);
    await assembleAgeAlgorithm(page);
    const code = codePanel(page);
    await expect(code).toContainText("if (idade >= 18)");

    const origin = await canvasOrigin(page);
    await moveBlock(page, "≥", { x: origin.x + 420, y: origin.y + 420 });
    await expect(code).toContainText("if (true) {", INSTANT);

    await moveBlock(page, "senão", await toolboxCorner(page));
    await expect(code).not.toContainText("if (", INSTANT);
    await expect(code).toContainText("int idade = 18;");
    await expect(workspaceNotice(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("copia o código gerado", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openWorkspace(page);
    await assembleAgeAlgorithm(page);
    const copy = page.getByRole("button", { name: "Copiar código" });

    await copy.click();

    await expect(copy).toHaveText(/Copiado!/);
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("if (idade >= 18)");
  });
});
