export function pushIfNotExists<T>(array: T[], element: T): void {
  if (!array.includes(element)) {
    array.push(element);
  }
}