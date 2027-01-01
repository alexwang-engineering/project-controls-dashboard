import { useProjectStore } from "../../app/store";

/** Shown where a work-package scope leaves a register empty. */
export function ShowWholeProject() {
  const { selectedWorkPackage, setSelectedWorkPackage } = useProjectStore();
  if (selectedWorkPackage === "all") return null;
  return (
    <button className="button button--secondary" type="button" onClick={() => setSelectedWorkPackage("all")}>
      Show the whole project
    </button>
  );
}
