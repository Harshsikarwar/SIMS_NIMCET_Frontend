export type OptionKey = "A" | "B" | "C" | "D";

export interface Question {
  id: number;
  section: string;
  order: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  marks: string;
  negative_marks: string;
  correct_option?: OptionKey;
  explanation?: string;
}

export interface AnswerState {
  question: number;
  selected_option: OptionKey | null;
  is_marked_for_review: boolean;
  is_correct?: boolean | null;
  marks_awarded?: string;
}

export interface SessionPayload {
  session_id: number;
  status: string;
  started_at: string;
  expires_at: string;
  test: {
    title: string;
    slug: string;
    access_type: string;
    duration_minutes: number;
    total_marks: string;
    instructions: string;
  };
  questions: Question[];
  answers: AnswerState[];
}

export interface SectionSummary {
  total: number;
  correct: number;
  wrong: number;
  unattempted: number;
  accuracy: number;
}

export interface ResultPayload {
  session_id: number;
  status: string;
  test_title: string;
  test_slug: string;
  score: string;
  total_marks: string;
  correct: number;
  wrong: number;
  unattempted: number;
  total_questions: number;
  submitted_at: string | null;
  section_summary: Record<string, SectionSummary>;
  questions: Question[];
  answers: AnswerState[];
}

export const SECTION_LABELS: Record<string, string> = {
  maths: "Mathematics",
  analytical: "Analytical",
  computer: "Computer",
  english: "English",
};

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function getOptionText(question: Question, key: OptionKey): string {
  switch (key) {
    case "A":
      return question.option_a;
    case "B":
      return question.option_b;
    case "C":
      return question.option_c;
    case "D":
      return question.option_d;
  }
}
