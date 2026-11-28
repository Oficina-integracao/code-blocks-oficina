import React from "react";
import * as Blockly from "blockly";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArduinoGenerator } from "@/core/generator/arduino-generator";
import WorkspaceEditor from "@/components/workspace/workspace-editor";
import type { BlocklyWorkspaceProps } from "@/components/workspace/blockly-workspace";
import { savedProject } from "../../helpers/projects";

const canvas = vi.hoisted(() => ({ props: {} as BlocklyWorkspaceProps }));
vi.mock("@/components/workspace/blockly-workspace", () => ({ default: (props: BlocklyWorkspaceProps) => { canvas.props = props; return null; } }));
const fetcher = vi.fn();
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
let workspace: Blockly.Workspace;
beforeEach(() => {
  vi.stubGlobal("fetch", fetcher);
  workspace = new Blockly.Workspace();
  new ArduinoGenerator();
});
afterEach(() => { cleanup(); workspace.dispose(); vi.unstubAllGlobals(); vi.restoreAllMocks(); fetcher.mockReset(); window.history.replaceState(null, "", "/"); });
function ready() { act(() => canvas.props.onReady?.(workspace as Blockly.WorkspaceSvg)); }
function change() { act(() => canvas.props.onChange?.(workspace as Blockly.WorkspaceSvg)); }
function submit(title = "Robô") {
  fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
  fireEvent.change(screen.getByLabelText("Nome do projeto"), { target: { value: title } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar projeto" }));
}

describe("Workspace saving (#34)", () => {
  it("waits for the actual canvas and posts its full serialized state and generated code", async () => {
    const { container } = render(<WorkspaceEditor />);
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    ready();
    const block = workspace.newBlock("variables_declare");
    block.setFieldValue("contador", "VAR");
    change();
    const state = Blockly.serialization.workspaces.save(workspace);
    const code = container.querySelector("code")!.textContent;
    fetcher.mockResolvedValueOnce(response({ id: savedProject.id, title: "Robô", created_at: savedProject.created_at }, 201));
    submit();
    await screen.findByText("Projeto salvo.");
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ title: "Robô", workspace_state: state, generated_code: code });
    expect(window.location.pathname).toBe(`/workspace/${savedProject.id}`);
    expect(workspace.getBlockById(block.id)).toBe(block);
  });

  it("updates the same project on subsequent saves instead of creating duplicates", async () => {
    render(<WorkspaceEditor project={savedProject} />);
    ready();
    fetcher.mockResolvedValue(response({ id: savedProject.id, updated_at: savedProject.updated_at }));
    fireEvent.click(screen.getByRole("button", { name: "Renomear" }));
    fireEvent.change(screen.getByLabelText("Nome do projeto"), { target: { value: "Novo nome" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar projeto" }));
    await screen.findByText("Projeto salvo.");
    expect(fetcher).toHaveBeenCalledWith(`/api/projects/${savedProject.id}`, expect.objectContaining({ method: "PUT" }));
    expect(JSON.parse(fetcher.mock.calls[0][1].body).title).toBe("Novo nome");
    expect(screen.getByText("Novo nome")).toBeInTheDocument();
  });

  it("retains edits made while a save is in flight and marks them unsaved", async () => {
    let finish!: (value: Response) => void;
    fetcher.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    render(<WorkspaceEditor />);
    ready();
    submit();
    workspace.newBlock("variables_declare");
    change();
    await act(async () => finish(response({ id: savedProject.id, title: "Robô", created_at: savedProject.created_at })));
    expect(screen.getByText("Alterações não salvas")).toBeInTheDocument();
    expect(workspace.getAllBlocks(false)).toHaveLength(1);
    expect(JSON.parse(fetcher.mock.calls[0][1].body).workspace_state).toEqual({});
    fetcher.mockResolvedValueOnce(response({ id: savedProject.id, updated_at: savedProject.updated_at }));
    submit();
    await screen.findByText("Projeto salvo.");
    expect(fetcher.mock.calls[1][0]).toBe(`/api/projects/${savedProject.id}`);
  });

  it("keeps unsaved blocks after an expired session and offers login in another tab", async () => {
    fetcher.mockResolvedValue(response({ error: "Unauthorized" }, 401));
    render(<WorkspaceEditor />);
    ready();
    workspace.newBlock("variables_declare");
    change();
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("Sua sessão expirou");
    expect(screen.getByRole("link", { name: "Entrar em outra aba" })).toHaveAttribute("target", "_blank");
    expect(workspace.getAllBlocks(false)).toHaveLength(1);
    expect(screen.getByLabelText("Nome do projeto")).toHaveValue("Robô");
  });

  it("warns before closing a tab containing unsaved changes and clears the warning on undo", () => {
    render(<WorkspaceEditor />);
    ready();
    const block = workspace.newBlock("variables_declare");
    change();
    const before = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(before);
    expect(before.defaultPrevented).toBe(true);
    block.dispose();
    change();
    const after = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });

  it("does not navigate away when the student cancels discarding changes", () => {
    render(<WorkspaceEditor />);
    ready();
    workspace.newBlock("variables_declare");
    change();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    screen.getByRole("link", { name: "Meus projetos" }).dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
  });
});
