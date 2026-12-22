export declare const DIAGRAMS: readonly { readonly src: string; readonly out: string }[];
export declare function diagramSource(
  diagram: { readonly src: string },
  read: (path: string) => string,
): string;
export declare function sourceHash(source: string): string;
