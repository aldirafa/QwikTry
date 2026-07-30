import { ExamApp } from '@/components/exam/ExamApp';
import { exam } from '@/data/exam';

export default function Home() {
  return <ExamApp exam={exam} />;
}
