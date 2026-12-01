"use client";

import * as React from "react";
import type { Workspace, WorkspaceSvg } from "blockly";
import { ArduinoGenerator } from "@/core/generator/arduino-generator";
import type { ArduinoCodeResult } from "@/core/domain/entities/generator";
import WorkspaceCanvasPanel from "./workspace-canvas-panel";
import CodeViewer from "./code-viewer";
import type { ProjectDocument } from "@/lib/projects/types";
import { useWorkspaceProject } from "./use-workspace-project";
import WorkspaceToolbar from "./workspace-toolbar";

export default function WorkspaceEditor({ project }: { project?: ProjectDocument }) {
  const generator = React.useRef<ArduinoGenerator | null>(null);
  const [result, setResult] = React.useState<ArduinoCodeResult | null>(null);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [blockCount, setBlockCount] = React.useState(0);
  const generate = React.useCallback((workspace: Workspace) => {
    generator.current ??= new ArduinoGenerator();
    try {
      return generator.current.generateCode(workspace).code;
    } catch {
      throw new Error(
        "Não foi possível gerar o código. Confira os blocos e tente salvar novamente.",
      );
    }
  }, []);
  const persistence = useWorkspaceProject(project, generate);
  const { attach, changed } = persistence;

  const updateCode = React.useCallback(
    (workspace: WorkspaceSvg) => {
      if (!changed(workspace)) return;
      setBlockCount(workspace.getAllBlocks(false).filter((block) => !block.isShadow()).length);
      try {
        generator.current ??= new ArduinoGenerator();
        setResult(generator.current.generateCode(workspace));
        setFailure(null);
      } catch {
        setResult(null);
        setFailure(
          "Não foi possível gerar o código desta vez. Confira os encaixes e tente de novo.",
        );
      }
    },
    [changed],
  );
  const handleReady = React.useCallback(
    (workspace: WorkspaceSvg) => {
      if (attach(workspace)) updateCode(workspace);
    },
    [attach, updateCode],
  );
  const errors = failure
    ? [failure]
    : (result?.errors ?? []).map((error) =>
        error.includes("break/continue")
          ? "O bloco de sair ou continuar precisa ficar dentro de uma repetição. Vamos encaixar?"
          : "Um dos blocos precisa de um ajuste. Confira as peças e tente de novo.",
      );

  return (
    <>
      <WorkspaceToolbar {...persistence} />
      {errors.length > 0 && (
        <div role="alert" className="playground-notice">
          <p className="font-bold">Vamos tentar de outro jeito?</p>
          <ul className="mt-1 list-inside list-disc">
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="playground-editor">
        <WorkspaceCanvasPanel blockCount={blockCount} onReady={handleReady} onChange={updateCode} />
        <CodeViewer code={result?.code ?? ""} />
      </div>
    </>
  );
}
