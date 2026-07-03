import { PUSH_EXERCISES } from "@/data/pushExercises";
import { PULL_EXERCISES } from "@/data/pullExercises";
import { LEGS_EXERCISES } from "@/data/legsExercises";
import ExerciseDetail from "@/components/program/ExerciseDetail";
import { notFound } from "next/navigation";

const ALL_EXERCISES = [...PUSH_EXERCISES, ...PULL_EXERCISES, ...LEGS_EXERCISES];

export function generateStaticParams() {
  return ALL_EXERCISES.map((ex) => ({ id: ex.id }));
}

export default async function ExercisePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const exercise = ALL_EXERCISES.find((ex) => ex.id === id);
  if (!exercise) notFound();
  return <ExerciseDetail exercise={exercise} />;
}
