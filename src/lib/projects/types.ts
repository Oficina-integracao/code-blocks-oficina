import type { WorkspaceState } from "@/core/domain/entities/models";

export interface ProjectSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectDocument extends ProjectSummary {
  workspace_state: WorkspaceState;
  generated_code: string;
}

export interface ProjectPayload {
  title: string;
  workspace_state: WorkspaceState;
  generated_code: string;
}
