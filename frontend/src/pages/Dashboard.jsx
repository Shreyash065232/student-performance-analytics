import { Link, useNavigate } from "react-router-dom";
import { GraduationCap, Percent, TrendingUp, Users } from "lucide-react";
import { getOverview, getPerformance, getRisk } from "../services/analyticsService";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../hooks/useAuth.jsx";
import { percent, number } from "../utils/format";
import PageHeader from "../components/PageHeader";
import Card from "../components/Card";
import StatCard from "../components/StatCard";
import RiskBadge from "../components/RiskBadge";
import DataTable from "../components/DataTable";
import { Async, EmptyState } from "../components/StateView";
import RiskDonut from "../charts/RiskDonut";
import ScoreDistribution from "../charts/ScoreDistribution";
import DepartmentBars from "../charts/DepartmentBars";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const state = useApi(
    async () => {
      const [overview, risk, performance] = await Promise.all([getOverview(), getRisk(), getPerformance()]);
      return { overview, risk, performance };
    },
    []
  );

  const columns = [
    {
      key: "name",
      header: "Student",
      render: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="text-xs text-ink-soft">
            {r.roll_number} · {r.department}, semester {r.semester}
          </p>
        </div>
      ),
    },
    {
      key: "chance",
      header: "Chance of passing",
      render: (r) => <span className="font-display text-lg font-bold">{percent(r.pass_probability, 0)}</span>,
    },
    { key: "risk", header: "Risk", render: (r) => <RiskBadge level={r.risk_level} /> },
    {
      key: "reason",
      header: "Main reason",
      render: (r) => <span className="text-ink-soft">{r.main_reason}</span>,
      className: "max-w-xs",
    },
  ];

  return (
    <>
      <PageHeader
        title={`Welcome, ${user?.full_name?.split(" ")[0] ?? "teacher"}`}
        subtitle="Start with the students who need help first. Everything else is below."
      />

      <Async state={state}>
        {({ overview, risk, performance }) => {
          if (overview.total_students === 0) {
            return (
              <Card>
                <EmptyState
                  title="No students yet"
                  text="Add your first student, then add their marks. Predictions appear on their own."
                  action={
                    <Link to="/students" className="btn btn-primary">
                      Go to students
                    </Link>
                  }
                />
              </Card>
            );
          }

          return (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                <Card
                  title="Students who need help first"
                  subtitle={
                    risk.at_risk_total > 0
                      ? `${risk.at_risk_total} student${risk.at_risk_total === 1 ? "" : "s"} at medium or high risk. Lowest chance first.`
                      : "No student is at risk right now."
                  }
                  action={
                    risk.at_risk_total > 0 && (
                      <Link to="/students?risk=High&sort=risk" className="btn btn-outline">
                        See all high risk
                      </Link>
                    )
                  }
                  className="!p-0"
                >
                  {risk.at_risk.length === 0 ? (
                    <EmptyState title="All clear" text="Every predicted student has a low risk of failing." />
                  ) : (
                    <DataTable
                      columns={columns}
                      rows={risk.at_risk}
                      rowKey="student_id"
                      onRowClick={(r) => navigate(`/students/${r.student_id}`)}
                    />
                  )}
                </Card>

                <Card
                  title="Risk overview"
                  help="Risk comes from the chance of passing. Below 40% is high, 40% to 70% is medium, above 70% is low."
                >
                  <RiskDonut counts={{ High: overview.high_risk, Medium: overview.medium_risk, Low: overview.low_risk }} />
                  {overview.not_predicted > 0 && (
                    <p className="mt-3 text-xs text-ink-soft">
                      {overview.not_predicted} student{overview.not_predicted === 1 ? " has" : "s have"} no prediction yet
                      (add marks first).
                    </p>
                  )}
                </Card>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label="Students" value={overview.total_students} icon={Users} hint="Total in the system" />
                <StatCard
                  label="Average attendance"
                  value={percent(overview.average_attendance)}
                  icon={Percent}
                  tone={overview.average_attendance < 75 ? "text-high" : "text-ink"}
                  hint="Most colleges ask for 75%"
                />
                <StatCard label="Average score" value={percent(overview.average_score)} icon={TrendingUp} hint="Across all subjects" />
                <StatCard
                  label="Pass rate"
                  value={percent(overview.pass_rate, 0)}
                  icon={GraduationCap}
                  help="Only counts students whose final exam marks are already added."
                  hint={`${overview.results_declared} students with final results`}
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card title="How are scores spread?" subtitle="Number of students in each score range.">
                  <ScoreDistribution data={performance.distribution} />
                </Card>
                <Card title="Departments compared" subtitle="Average score and attendance for each department.">
                  <DepartmentBars data={performance.by_department} />
                </Card>
              </div>
            </div>
          );
        }}
      </Async>
    </>
  );
}
