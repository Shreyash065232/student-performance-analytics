import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import Card from "../components/Card";
import { RISK } from "../utils/risk";

const STEPS = [
  { title: "Add your subjects", text: "Go to Settings. Add each subject with its department and semester. Demo data already has some.", to: "/settings", link: "Open Settings" },
  { title: "Add students", text: "Go to Students and press Add student. Enter attendance, study hours, backlogs and the previous result.", to: "/students", link: "Open Students" },
  { title: "Enter marks", text: "Open a student and press Add marks. Do this for each subject. The final exam can wait.", to: "/students", link: "Open Students" },
  { title: "Read the prediction", text: "The chance of passing appears on the student page, with reasons and advice. The dashboard lists who needs help first.", to: "/", link: "Open Dashboard" },
];

const TERMS = [
  ["Attendance", "The share of classes a student attended. Most colleges ask for 75%."],
  ["Internal, assignment, practical, midterm", "Marks given during the semester, before the final exam. Each is out of 100."],
  ["Final exam", "The last exam. The model never sees it, because a prediction should come before the exam."],
  ["Subject percentage", "One number per subject, mixed from all parts: internal 15%, assignment 10%, practical 15%, midterm 20%, final exam 40%."],
  ["Pass mark", "A student passes with a subject percentage of 40 or more."],
  ["Backlog", "A subject from an earlier semester that is not cleared yet."],
  ["Chance of passing", "A number from 0% to 100% given by the model. It is an estimate, not a promise."],
];

export default function Help() {
  return (
    <>
      <PageHeader title="How it works" subtitle="A short guide to the app, in plain words." />

      <div className="space-y-6">
        <Card title="What this app does">
          <p className="max-w-3xl">
            Teachers add student data. The app shows it in charts, and a computer model predicts who might fail. For each
            student it also explains why, so you can help early instead of after the results.
          </p>
        </Card>

        <Card title="Get started in four steps">
          <ol className="grid gap-4 md:grid-cols-2">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3 rounded-xl border border-line p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-board font-display font-bold text-chalk">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold">{s.title}</p>
                  <p className="mt-0.5 text-sm text-ink-soft">{s.text}</p>
                  <Link to={s.to} className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
                    {s.link}
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card title="What the risk colors mean" subtitle="Risk comes from the chance of passing.">
          <ul className="grid gap-3 sm:grid-cols-3">
            {[
              ["High", "Below 40% chance of passing"],
              ["Medium", "40% to 70% chance"],
              ["Low", "Above 70% chance"],
            ].map(([level, range]) => (
              <li key={level} className={`rounded-xl p-4 ${RISK[level].badge}`}>
                <p className="font-display text-lg font-bold">{RISK[level].label}</p>
                <p className="text-sm">{range}</p>
                <p className="mt-1 text-sm font-semibold">{RISK[level].meaning}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="How the prediction works">
          <ol className="max-w-3xl list-decimal space-y-2 pl-5">
            <li>For each student, the app takes eight numbers: attendance, study hours, four kinds of marks (averaged over subjects), previous result and backlogs.</li>
            <li>A model, trained earlier on thousands of example students, turns those numbers into a chance of passing.</li>
            <li>Simple rules then turn the numbers into sentences, like "Attendance is 58%, below the usual 75% requirement."</li>
            <li>Whenever marks or student details change, the prediction updates by itself.</li>
          </ol>
          <p className="mt-4 max-w-3xl rounded-lg bg-medium-tint p-3 text-sm text-medium">
            Important: the demo model learned from made-up students. It shows how the system works, but it should not
            decide anything about real people until it is trained on real data. Treat every prediction as a hint for a
            conversation, never as a final judgement.
          </p>
        </Card>

        <Card title="Words used in this app">
          <dl className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {TERMS.map(([term, text]) => (
              <div key={term}>
                <dt className="font-semibold">{term}</dt>
                <dd className="text-sm text-ink-soft">{text}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="Questions and answers">
          <div className="max-w-3xl space-y-4">
            <div>
              <p className="font-semibold">Why does a student say "No prediction yet"?</p>
              <p className="text-sm text-ink-soft">The student has no marks. Add marks for at least one subject.</p>
            </div>
            <div>
              <p className="font-semibold">Can I try numbers without saving?</p>
              <p className="text-sm text-ink-soft">Yes. Open Predictions and move the sliders. Nothing is saved.</p>
            </div>
            <div>
              <p className="font-semibold">I cannot add marks for a subject.</p>
              <p className="text-sm text-ink-soft">Add that subject first in Settings, with the student's department. One student can have one set of marks per subject.</p>
            </div>
            <div>
              <p className="font-semibold">The pages show an error about the server.</p>
              <p className="text-sm text-ink-soft">The backend is not running. Start it with <code className="font-semibold text-ink">uvicorn app.main:app --reload</code> in the backend folder.</p>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
