import React from "react";
import * as Blockly from "blockly";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArduinoGenerator } from "@/core/generator/arduino-generator";
import SavedWorkspaceProject from "@/components/workspace/saved-workspace-project";
import WorkspaceEditor from "@/components/workspace/workspace-editor";
import type { BlocklyWorkspaceProps } from "@/components/workspace/blockly-workspace";
import { savedProject } from "../../helpers/projects";

const canvas = vi.hoisted(() => ({ props: {} as BlocklyWorkspaceProps }));
vi.mock("@/components/workspace/blockly-workspace", () => ({ default: (props: BlocklyWorkspaceProps) => { canvas.props = props; return null; } }));
const fetcher = vi.fn();
let workspace: Blockly.Workspace;
beforeEach(() => { vi.stubGlobal("fetch", fetcher); workspace = new Blockly.Workspace(); new ArduinoGenerator(); });
afterEach(() => { cleanup(); workspace.dispose(); vi.unstubAllGlobals(); vi.restoreAllMocks(); fetcher.mockReset(); });
function ready() { act(() => canvas.props.onReady?.(workspace as Blockly.WorkspaceSvg)); }

describe("Workspace restoration (#34)", () => {
  it("loads the selected project and restores block IDs, connections, variable models and generated code", async () => {
    const original = new Blockly.Workspace();
    const variable = original.createVariable("contador");
    const set = original.newBlock("variables_set");
    set.setFieldValue(variable.getId(), "VAR");
    const value = original.newBlock("math_number");
    value.setFieldValue("42", "NUM");
    set.getInput("VALUE")!.connection!.connect(value.outputConnection!);
    const state = Blockly.serialization.workspaces.save(original);
    const code = new ArduinoGenerator().generateCode(original).code;
    original.dispose();
    fetcher.mockResolvedValue(new Response(JSON.stringify({ ...savedProject, workspace_state: state, generated_code: "stale cache" })));
    const { container } = render(<SavedWorkspaceProject projectId={savedProject.id} />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando");
    await screen.findByRole("button", { name: "Salvar" });
    ready();
    expect(Blockly.serialization.workspaces.save(workspace)).toEqual(state);
    expect(container.querySelector("code")!.textContent).toBe(code);
    expect(screen.getByText("Tudo salvo")).toBeInTheDocument();
  });

  it("shows an access error and never renders an empty editable replacement for a missing project", async () => {
    fetcher.mockResolvedValue(new Response("{}", { status: 404 }));
    render(<SavedWorkspaceProject projectId={savedProject.id} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Projeto não encontrado");
    expect(screen.queryByRole("button", { name: "Salvar" })).not.toBeInTheDocument();
    fetcher.mockResolvedValueOnce(new Response(JSON.stringify(savedProject)));
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByRole("button", { name: "Salvar" })).toBeInTheDocument();
  });

  it("blocks saving when a stored block cannot be restored", () => {
    render(<WorkspaceEditor project={{ ...savedProject, workspace_state: { blocks: { blocks: [{ type: "missing_block_type" }] } } }} />);
    ready();
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível restaurar");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    expect(fetcher).not.toHaveBeenCalled();
  });
});
