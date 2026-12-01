import React from "react";
import * as Blockly from "blockly";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArduinoGenerator } from "@/core/generator/arduino-generator";
import WorkspaceEditor from "@/components/workspace/workspace-editor";
import type { BlocklyWorkspaceProps } from "@/components/workspace/blockly-workspace";

const canvas = vi.hoisted(() => ({ props: {} as BlocklyWorkspaceProps }));
vi.mock("@/components/workspace/blockly-workspace", () => ({ default: (props: BlocklyWorkspaceProps) => { canvas.props = props; return null; } }));
let workspace: Blockly.Workspace;
beforeEach(() => { workspace = new Blockly.Workspace(); new ArduinoGenerator(); });
afterEach(() => { cleanup(); workspace.dispose(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("Workspace failure recovery (#34)", () => {
  it("does not persist stale preview code when fresh generation fails during saving", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    render(<WorkspaceEditor />);
    act(() => canvas.props.onReady?.(workspace as Blockly.WorkspaceSvg));
    vi.spyOn(ArduinoGenerator.prototype, "generateCode").mockImplementationOnce(() => { throw new Error("private details"); });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    fireEvent.change(screen.getByLabelText("Nome do projeto"), { target: { value: "Teste" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar projeto" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível gerar o código");
    expect(fetcher).not.toHaveBeenCalled();
    expect(screen.queryByText("private details")).not.toBeInTheDocument();
  });

  it("explains unsupported blocks without exposing raw generator diagnostics", () => {
    render(<WorkspaceEditor />);
    act(() => canvas.props.onReady?.(workspace as Blockly.WorkspaceSvg));
    workspace.newBlock("text_print");
    act(() => canvas.props.onChange?.(workspace as Blockly.WorkspaceSvg));
    expect(screen.getByRole("alert")).toHaveTextContent("Um dos blocos precisa de um ajuste");
  });
});
