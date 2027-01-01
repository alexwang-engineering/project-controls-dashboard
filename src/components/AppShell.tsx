import { useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation, useNavigationType } from "react-router";
import { retryRegisterSave, useProjectStore } from "../app/store";
import { useProjectPerformance } from "../app/useProjectPerformance";
import { resolveWorkPackageScope } from "../domain/viewModels/projectPerformance";
import { formatDate } from "../utils/format";
import { ErrorBoundary } from "./ErrorBoundary";

/**
 * Navigation follows APM's description of project controls: time, cost, risk,
 * change, and reporting for decision making, with data handling kept apart.
 */
const controls = [
  { to: "/", label: "Weekly position", end: true },
  { to: "/schedule-cost", label: "Performance" },
  { to: "/milestones", label: "Key dates" },
  { to: "/risks", label: "Risks and early warnings" },
  { to: "/changes", label: "Change control" },
  { to: "/report", label: "Weekly report" },
];
const data = [
  { to: "/import", label: "Import data" },
  { to: "/settings", label: "Settings and backup" },
];

const scopedPaths = ["/", "/schedule-cost", "/milestones", "/risks", "/changes"];

export function AppShell() {
  const {
    announcement,
    selectedWorkPackage,
    setSelectedWorkPackage,
    repairSelectedWorkPackage,
    registerPersistenceStatus,
    registerPersistenceError,
  } = useProjectStore();
  const { snapshot, status, error } = useProjectPerformance();
  const { pathname } = useLocation();
  const effectiveScope = snapshot ? resolveWorkPackageScope(snapshot, selectedWorkPackage) : "all";
  const navigation = useNavigationType();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const page = [...controls, ...data].find(({ to }) => to === pathname)?.label;
    document.title = page ? `${page} · Project Controls` : "Project Controls Dashboard";
    // A new page starts at its top. Back and forward keep the browser's own position.
    if (navigation !== "POP") {
      document.documentElement.scrollTo?.({ top: 0, behavior: "instant" });
    }
  }, [navigation, pathname]);

  // On a phone the links are one scrolling row: keep the current page's link in view.
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>(".shell__link.is-active");
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    const left = active.offsetLeft - 12;
    const right = active.offsetLeft + active.offsetWidth + 12 - nav.clientWidth;
    if (nav.scrollLeft > left) nav.scrollLeft = left;
    else if (nav.scrollLeft < right) nav.scrollLeft = right;
  }, [pathname]);

  useEffect(() => {
    if (snapshot !== undefined && selectedWorkPackage !== "all" && effectiveScope === "all") {
      repairSelectedWorkPackage();
    }
  }, [effectiveScope, repairSelectedWorkPackage, selectedWorkPackage, snapshot]);

  // Until the stored project has been read, a page would wrongly ask for an import.
  const waiting =
    status === "loading" && snapshot === undefined && data.every(({ to }) => to !== pathname);

  const sourceLabel =
    status === "loading"
      ? "Loading local data"
      : error
        ? "Local data could not be read"
        : snapshot?.source === "active-import"
          ? `Data date ${formatDate(snapshot.project.reportingDate)}`
          : "No project imported yet";

  return (
    <div className="shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <aside className="shell__nav">
        <div className="shell__project">
          <span className="shell__app">Project Controls</span>
          <strong>{snapshot?.project.name ?? "No project loaded"}</strong>
          <span className={"shell__source" + (error ? " shell__source--error" : "")} title={error}>
            {sourceLabel}
          </span>
        </div>
        <nav ref={navRef} aria-label="Primary navigation">
          <ul className="shell__links">
            {controls.map(({ to, label, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} className={({ isActive }) => "shell__link" + (isActive ? " is-active" : "")}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <p className="shell__group">Data</p>
          <ul className="shell__links">
            {data.map(({ to, label }) => (
              <li key={to}>
                <NavLink to={to} className={({ isActive }) => "shell__link" + (isActive ? " is-active" : "")}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        {snapshot !== undefined && scopedPaths.includes(pathname) ? (
          <label className="shell__scope" htmlFor="global-work-package-scope">
            Work package scope
            <select
              id="global-work-package-scope"
              value={effectiveScope}
              onChange={(event) => setSelectedWorkPackage(event.target.value)}
            >
              <option value="all">The whole project</option>
              {snapshot.workPackages.map((workPackage) => (
                <option key={workPackage.id} value={workPackage.id}>
                  {workPackage.id} {workPackage.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {snapshot !== undefined && pathname === "/report" ? (
          <p className="shell__note">The weekly report always covers the whole project.</p>
        ) : null}
      </aside>
      <main id="main-content" className="shell__main" tabIndex={-1}>
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </div>
        {registerPersistenceStatus === "error" ? (
          <div className="notice notice--error shell__notice" role="alert">
            <strong>Your last change is on screen but not saved.</strong> {registerPersistenceError}{" "}
            <button type="button" className="link-button" onClick={retryRegisterSave}>Try saving again</button>
          </div>
        ) : null}
        {registerPersistenceStatus === "load-error" ? (
          <div className="notice notice--error shell__notice" role="alert">
            <strong>The saved key dates, risks and changes could not be read.</strong> Nothing was deleted. Reload the page before adding anything. {registerPersistenceError}
          </div>
        ) : null}
        {waiting ? (
          <div className="route-loading" role="status">Opening your project…</div>
        ) : (
          <ErrorBoundary key={pathname}>
            <Outlet />
          </ErrorBoundary>
        )}
      </main>
    </div>
  );
}
