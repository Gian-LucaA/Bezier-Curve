export interface ModeOption {
  id: string;
  label: string;
  title?: string;
}

export const modeOptions: ModeOption[] = [
    { id: 'add', label: 'Add' },
    { id: 'remove', label: 'Remove' },
    { id: 'move', label: 'Move' },
    { id: 'pan', label: 'Pan' },
    { id: 'visualisation', label: 'Visualisation' },
  ];