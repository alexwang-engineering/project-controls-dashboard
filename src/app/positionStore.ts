import { create } from "zustand";
import type { EarlyWarning } from "../domain/earlyWarnings";
import type {
  PositionAssessmentInput,
  PositionAssessmentRecord,
} from "../domain/positionAssessment";
import { getBrowserRepositories } from "../repositories/browserRepositories";

interface PositionState {
  projectId?: string;
  status: "idle" | "loading" | "ready" | "error";
  error?: string;
  assessment?: PositionAssessmentRecord;
  assessmentHistory: readonly PositionAssessmentRecord[];
  warnings: readonly EarlyWarning[];
  registerRevision: number;
  registerIssuedAt?: string;
  saveAssessment: (input: PositionAssessmentInput) => Promise<void>;
  issueRegister: (warnings: readonly EarlyWarning[]) => Promise<void>;
}

const persistenceEnabled = import.meta.env.MODE !== "test";

export const usePositionStore = create<PositionState>()((set, get) => ({
  status: "idle",
  assessmentHistory: [],
  warnings: [],
  registerRevision: 0,
  saveAssessment: async (input) => {
    const { projectId, assessment } = get();
    if (projectId === undefined) throw new Error("Import project data before recording an assessment.");
    const repo = getBrowserRepositories().position;
    await repo.recordAssessment(projectId, assessment?.revision ?? 0, input, new Date().toISOString());
    const history = await repo.assessmentHistory(projectId);
    set({ assessment: history[0], assessmentHistory: history });
  },
  issueRegister: async (warnings) => {
    const { projectId, registerRevision } = get();
    if (projectId === undefined) throw new Error("Import project data before issuing the register.");
    const saved = await getBrowserRepositories().position.issueRegister(
      projectId,
      registerRevision,
      warnings,
      new Date().toISOString(),
    );
    set({ warnings: saved.warnings, registerRevision: saved.revision, registerIssuedAt: saved.issuedAt });
  },
}));

export async function loadPosition(projectId: string | undefined): Promise<void> {
  if (!persistenceEnabled) return;
  if (projectId === undefined) {
    resetPositionRuntime();
    return;
  }
  usePositionStore.setState({ projectId, status: "loading", error: undefined });
  try {
    const repo = getBrowserRepositories().position;
    const [history, register] = await Promise.all([
      repo.assessmentHistory(projectId),
      repo.latestRegister(projectId),
    ]);
    usePositionStore.setState({
      status: "ready",
      assessment: history[0],
      assessmentHistory: history,
      warnings: register?.warnings ?? [],
      registerRevision: register?.revision ?? 0,
      registerIssuedAt: register?.issuedAt,
    });
  } catch (error) {
    usePositionStore.setState({
      status: "error",
      error: error instanceof Error ? error.message : "The weekly position could not be loaded.",
    });
  }
}

export function resetPositionRuntime(): void {
  usePositionStore.setState({
    projectId: undefined,
    status: "idle",
    error: undefined,
    assessment: undefined,
    assessmentHistory: [],
    warnings: [],
    registerRevision: 0,
    registerIssuedAt: undefined,
  });
}
