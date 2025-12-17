export interface ModeOption {
  id: string;
  label: string;
  title?: string;
}

export const modeOptions: ModeOption[] = [
    { id: 'point', label: 'Punkt'},
    { id: 'curve', label: 'Kurve' },
    { id: 'visualisation', label: 'Visualisierung' },
  ];