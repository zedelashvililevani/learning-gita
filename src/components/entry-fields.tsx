import { Field } from '@/components/workspace-ui';
import type { EntryDetails } from '@/hooks/use-glossary';

export function EntryFields({ draft, onChange, saving }: {
  draft: EntryDetails;
  onChange: (draft: EntryDetails) => void;
  saving: boolean;
}) {
  return (
    <>
      <Field label="Abbreviation" editable={!saving} value={draft.abbr} placeholder="e.g. EAS"
        onChangeText={(abbr) => onChange({ ...draft, abbr })} />
      <Field label="Short description" editable={!saving} value={draft.shortDesc}
        onChangeText={(shortDesc) => onChange({ ...draft, shortDesc })} />
      <Field label="Full description" editable={!saving} value={draft.fullDesc} multiline
        onChangeText={(fullDesc) => onChange({ ...draft, fullDesc })} />
    </>
  );
}
