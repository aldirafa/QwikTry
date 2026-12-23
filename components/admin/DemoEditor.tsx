'use client';

import { useState } from 'react';
import { saveExam } from '@/lib/demo/store';
import type { Exam } from '@/lib/types';
import { DemoSessionDialog } from './DemoSessionDialog';
import { ExamEditor } from './ExamEditor';

export function DemoEditor({ exam }: { exam: Exam }) {
  const [error, setError] = useState('');
  function save(next: Exam) {
    try {
      saveExam(next);
      setError('');
    } catch (cause) {
      setError((cause as Error).message);
    }
  }
  return (
    <ExamEditor
      exam={exam}
      save={save}
      backHref="/admin"
      status={error || 'Perubahan tersimpan otomatis.'}
      failed={error !== ''}
      sessionDialog={(close) => <DemoSessionDialog exam={exam} onClose={close} />}
    />
  );
}
