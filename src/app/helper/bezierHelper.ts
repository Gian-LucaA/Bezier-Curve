import { Line } from '../models/line.model';
import { Point } from '../models/point.model';
import { pushIfNotExists } from './arrayHelper';

export function subdivide(points: Point[]): { left: Point[]; right: Point[] } {
  const layers: Point[][] = [];
  layers.push(points);

  while (layers[layers.length - 1].length > 1) {
    const prev = layers[layers.length - 1];
    const next: Point[] = [];

    for (let i = 0; i < prev.length - 1; i++) {
      next.push({
        id: '',
        x: (prev[i].x + prev[i + 1].x) / 2,
        y: (prev[i].y + prev[i + 1].y) / 2,
        depth: 0,
        color: 'blue',
      });
    }

    layers.push(next);
  }

  const left = layers.map((layer) => layer[0]);

  const right = layers.map((layer) => layer[layer.length - 1]);

  return { left, right };
}

export function bezierN(
  points: Point[],
  dotsOnCurve: Point[],
  lines: Line[]
): void {
  const p0 = points[0];
  const pN = points[points.length - 1];

  const newLine: Line = {
    x1: p0.x,
    y1: p0.y,
    x2: pN.x,
    y2: pN.y,
    length: Math.sqrt((pN.x - p0.x) ** 2 + (pN.y - p0.y) ** 2),
    color: 'blue',
  };

  pushIfNotExists(dotsOnCurve, p0);
  pushIfNotExists(dotsOnCurve, pN);

  if (newLine.length < 5) {
    lines.push(newLine);
  } else {
    const { left, right } = subdivide(points);

    bezierN(left, dotsOnCurve, lines);
    bezierN(right, dotsOnCurve, lines);
  }
}
