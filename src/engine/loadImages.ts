/** Resolve only once every local artwork file has decoded and is safe to draw. */
export function loadImages(sources: readonly string[]): Promise<HTMLImageElement[]> {
  return Promise.all(
    sources.map(
      (source) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.decoding = "async";
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error(`Unable to load ${source}`));
          image.src = source;
        }),
    ),
  );
}
