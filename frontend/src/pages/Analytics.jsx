import { getAttendance, getPerformance, getRisk } from "../services/analyticsService";
import { useApi } from "../hooks/useApi";
import PageHeader from "../components/PageHeader";
import Card from "../components/Card";
import { Async, EmptyState } from "../components/StateView";
import ScoreDistribution from "../charts/ScoreDistribution";
import SemesterLine from "../charts/SemesterLine";
import DepartmentBars from "../charts/DepartmentBars";
import SubjectBars from "../charts/SubjectBars";
import AttendanceScatter from "../charts/AttendanceScatter";
import AttendanceBands from "../charts/AttendanceBands";
import RiskByDepartment from "../charts/RiskByDepartment";

export default function Analytics() {
  const state = useApi(async () => {
    const [performance, attendance, risk] = await Promise.all([getPerformance(), getAttendance(), getRisk()]);
    return { performance, attendance, risk };
  }, []);

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Charts that show how the whole class is doing. Hover over a chart for exact numbers."
      />
      <Async state={state}>
        {({ performance, attendance, risk }) =>
          attendance.points.length === 0 ? (
            <Card>
              <EmptyState title="Nothing to show yet" text="Charts appear after you add students and their marks." />
            </Card>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <Card title="Score spread" subtitle="How many students fall in each score range." help="The score is the average subject percentage. Red means below the pass mark of 40.">
                  <ScoreDistribution data={performance.distribution} />
                </Card>
                <Card title="Score by semester" subtitle="Average score for each semester.">
                  <SemesterLine data={performance.by_semester} />
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card title="Departments compared" subtitle="Average score and attendance.">
                  <DepartmentBars data={performance.by_department} />
                </Card>
                <Card title="Risk by department" subtitle="How many students are at each risk level." help="Risk comes from the predicted chance of passing.">
                  <RiskByDepartment data={risk.by_department} />
                </Card>
              </div>

              <Card
                title="Subjects: hardest first"
                subtitle="Average score for every subject. Red bars are below 50."
                help="Hover a bar to see the pass rate, which counts only students with final exam marks."
              >
                <SubjectBars data={performance.by_subject} />
              </Card>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card
                  title="Does attendance matter?"
                  subtitle="Each dot is one student."
                  help="If dots rise from left to right, students who attend more also score more."
                >
                  <AttendanceScatter points={attendance.points} />
                </Card>
                <Card title="Average score by attendance" subtitle="Students grouped by how often they attend.">
                  <AttendanceBands data={attendance.bands} />
                </Card>
              </div>
            </div>
          )
        }
      </Async>
    </>
  );
}
