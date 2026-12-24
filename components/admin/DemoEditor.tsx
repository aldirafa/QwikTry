'use client';

import { useState } from 'react';
import { pickQuestions, searchBank } from '@/lib/bank';
import { getState, saveExam } from '@/lib/demo/store';
import type { Exam } from '@/lib/types';
import type { Bank } from './BankDialog';
import { DemoSessionDialog } from './DemoSessionDialog';
import { ExamEditor } from './ExamEditor';

const bank: Bank = {
  search: async (filter) => searchBank(getState().exams, filter),
  pick: async (refs) => pickQuestions(getState().exams, refs),
};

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
      bank={bank}
      aiAllowed
      backHref="/admin"
      status={error || 'Perubahan tersimpan otomatis.'}
      failed={error !== ''}
      sessionDialog={(close) => <DemoSessionDialog exam={exam} onClose={close} />}
    />
  );
}
