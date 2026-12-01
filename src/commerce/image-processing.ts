export type NormalizedImage = { image: string; width: number; height: number };

export async function normalizeCatalogImage(
  imageUrl: string,
): Promise<NormalizedImage> {
  const image = new window.Image();
  image.src = imageUrl;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 800;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas indisponible.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  const ratio = Math.min(780 / image.naturalWidth, 780 / image.naturalHeight);
  const width = image.naturalWidth * ratio;
  const height = image.naturalHeight * ratio;
  context.drawImage(
    image,
    (800 - width) / 2,
    (800 - height) / 2,
    width,
    height,
  );
  return {
    image: canvas.toDataURL('image/webp', 0.88),
    width: 800,
    height: 800,
  };
}
