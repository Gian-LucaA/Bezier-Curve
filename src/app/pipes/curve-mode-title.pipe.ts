import { Pipe, PipeTransform } from '@angular/core';

interface CurveMode {
  id: number | string;
  title: string;
}

@Pipe({
  name: 'curveModeTitle',
  pure: true,
})
export class CurveModeTitlePipe implements PipeTransform {
  transform(
    curveModeId: number | string | null | undefined,
    modes: Array<{ id: number | string; title?: string }>
  ): string | undefined {
    if (curveModeId == null || !modes?.length) {
      return undefined;
    }

    return modes.find((m) => m.id === curveModeId)?.title;
  }
}
