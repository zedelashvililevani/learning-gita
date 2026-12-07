import { createContext, use, type ReactNode } from 'react';

import { useSavedValue } from '@/hooks/use-saved-value';

export type EntryDetails = {
  abbr: string;
  shortDesc: string;
  fullDesc: string;
};

export type Entry = EntryDetails & { id: number };

const initialEntries: Entry[] = [{
  id: 1,
  abbr: 'EAS',
  shortDesc: 'Expo Application Services',
  fullDesc: 'Cloud services for building, submitting, and updating Expo and React Native apps.',
}];

const GlossaryContext = createContext<ReturnType<typeof useSavedValue<Entry[]>> | null>(null);

export function GlossaryProvider({ children }: { children: ReactNode }) {
  const glossary = useSavedValue('learning-gita.glossary.v1', initialEntries);

  return <GlossaryContext value={glossary}>{children}</GlossaryContext>;
}

export function useGlossary() {
  const glossary = use(GlossaryContext);
  if (!glossary) throw new Error('GlossaryProvider is required.');
  return glossary;
}
