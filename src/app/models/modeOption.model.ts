export interface ModeOption {
  id: string;
  label: string;
  title?: string;
}

export const modeOptions: ModeOption[] = [
    { id: 'add', label: 'Add' },
    { id: 'remove', label: 'Remove' },
    { id: 'visualisation', label: 'Visualisation' }
  ];