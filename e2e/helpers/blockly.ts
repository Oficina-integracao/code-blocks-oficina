import { expect, type Locator, type Page } from "@playwright/test";

type Point = { x: number; y: number };

/** Texto exato do rótulo; o Blockly prefixa alguns operadores com a marca invisível U+200F. */
const exact = (text: string) =>
  new RegExp(`^\\u200f?${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);

export function codePanel(page: Page): Locator {
  return page.getByLabel("Código Arduino C++");
}

export async function openWorkspace(page: Page) {
  await page.goto("/workspace");
  await expect(page.locator(".blocklyToolboxDiv")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /Salve|salvo/ })).toBeVisible();
}

export async function openCategory(page: Page, name: RegExp) {
  await page.getByRole("treeitem", { name }).click();
  await expect(page.locator(".blocklyFlyout:visible")).toHaveCount(1);
}

/** Bloco mais interno que mostra o rótulo indicado (ex.: "declarar", "senão"). */
function blockLabeled(scope: Locator, label: string): Locator {
  return scope
    .locator(".blocklyDraggable:not(.blocklyInsertionMarker):visible")
    .filter({
      has: scope.page().locator("> g > .blocklyText, > .blocklyText").getByText(exact(label)),
    })
    .last();
}

const flyout = (page: Page) => page.locator(".blocklyFlyout:visible .blocklyBlockCanvas");
const canvas = (page: Page) => page.locator(".blocklyWorkspace > .blocklyBlockCanvas");

export const canvasBlock = (page: Page, label: string) => blockLabeled(canvas(page), label);

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Elemento sem posição na tela.");
  return box;
}

/** Ponto de pegada (sobre o rótulo) e sua distância até o canto do bloco. */
async function grip(block: Locator, label: string) {
  const shape = await boxOf(block.locator("> .blocklyPath").first());
  const text = await boxOf(block.locator(".blocklyText").getByText(exact(label)).first());
  const at = { x: text.x + text.width / 2, y: text.y + text.height / 2 };
  return { at, offset: { x: at.x - shape.x, y: at.y - shape.y } };
}

async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 15, from.y + 15, { steps: 5 });
  await page.mouse.move(to.x, to.y, { steps: 20 });
  await page.mouse.up();
}

/** Arrasta o bloco do flyout com esse rótulo, deixando seu canto superior esquerdo em `corner`. */
export async function dragFromFlyout(page: Page, label: string, corner: Point) {
  const { at, offset } = await grip(blockLabeled(flyout(page), label), label);
  await drag(page, at, { x: corner.x + offset.x, y: corner.y + offset.y });
}

/** Arrasta um bloco do canvas (pelo rótulo) até deixar seu canto em `corner`. */
export async function moveBlock(page: Page, label: string, corner: Point) {
  const { at, offset } = await grip(canvasBlock(page, label), label);
  await drag(page, at, { x: corner.x + offset.x, y: corner.y + offset.y });
}

/** Canto superior esquerdo de um bloco do canvas: soltar outro ali o encaixa no lugar dele. */
export async function blockCorner(page: Page, label: string): Promise<Point> {
  const shape = await boxOf(canvasBlock(page, label).locator("> .blocklyPath").first());
  return { x: shape.x, y: shape.y };
}

/** Soltar um bloco sobre o toolbox o apaga. */
export async function toolboxCorner(page: Page): Promise<Point> {
  const box = await boxOf(page.locator(".blocklyToolboxDiv"));
  return { x: box.x + 10, y: box.y + 100 };
}

/** Canto onde um bloco se encaixa logo abaixo do bloco com esse rótulo. */
export async function belowBlock(page: Page, label: string): Promise<Point> {
  const shape = await boxOf(canvasBlock(page, label).locator("> .blocklyPath").first());
  return { x: shape.x, y: shape.y + shape.height };
}

/** Campos editáveis visíveis do canvas com esse valor, na ordem do documento. */
export function canvasField(page: Page, current: string): Locator {
  return canvas(page)
    .locator(".blocklyEditableText:visible")
    .filter({ hasText: exact(current) });
}

/** Escolhe uma opção de um campo de lista (ex.: o operador "=" de uma comparação). */
export async function chooseOption(page: Page, current: string, option: string) {
  await canvasField(page, current).first().click();
  await page.locator(".blocklyDropDownDiv .blocklyMenuItem").filter({ hasText: option }).click();
}

/** Edita um campo de um bloco do canvas pelo valor que ele mostra agora. */
export async function editField(page: Page, current: string, value: string, nth = 0) {
  await canvasField(page, current).nth(nth).click();
  const input = page.locator(".blocklyHtmlInput");
  await input.fill(value);
  await input.press("Enter");
  await expect(input).toBeHidden();
}

export async function canvasOrigin(page: Page): Promise<Point> {
  const box = await boxOf(page.locator(".blocklyMainBackground"));
  return { x: box.x, y: box.y };
}
