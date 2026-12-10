import { AccessCodeForm } from "@/components/AccessCodeForm";
import { DepartmentDirectory } from "@/components/DepartmentDirectory";
import { EventsTimeline } from "@/components/EventsTimeline";
import { FinalCodeTerminal } from "@/components/FinalCodeTerminal";
import { StatusBoard } from "@/components/StatusBoard";

const overviewSections = [
  { id: "status", label: "Live status" },
  { id: "events", label: "Events" },
  { id: "departments", label: "Departments" },
  { id: "final-code", label: "Final authorization" },
  { id: "secure-access", label: "Secure access" },
];

export function OverviewDashboard() {
  return (
    <div className="page-shell overview-page" id="overview">
      <header className="page-heading overview-heading">
        <div>
          <span className="section-label">HTW · PROJECT EVERGREEN</span>
          <h1>Overview</h1>
          <p>Public operation status, released events, department locations, and secure access in one place.</p>
        </div>
      </header>

      <nav aria-label="Overview sections" className="overview-section-nav">
        {overviewSections.map((section) => (
          <a className="overview-jump-link" href={`#${section.id}`} key={section.id}>
            {section.label}
          </a>
        ))}
      </nav>

      <section className="overview-embedded-section overview-status" id="status">
        <StatusBoard />
      </section>
      <section className="overview-embedded-section overview-events" id="events">
        <EventsTimeline />
      </section>
      <section className="overview-embedded-section overview-departments" id="departments">
        <DepartmentDirectory />
      </section>
      <div className="overview-lower-right">
        <section className="overview-embedded-section overview-final-code" id="final-code">
          <FinalCodeTerminal />
        </section>
        <section className="overview-embedded-section overview-secure-access" id="secure-access">
          <AccessCodeForm />
        </section>
      </div>
    </div>
  );
}
