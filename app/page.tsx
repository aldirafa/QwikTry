import { ExamApp } from '@/components/exam/ExamApp';
import { examPackages } from '@/data/exams';

export default function Home() {
  return <ExamApp examPackages={examPackages} />;
}
