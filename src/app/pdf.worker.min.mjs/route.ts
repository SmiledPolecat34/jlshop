import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-static';

export async function GET() {
  const source = await readFile(
    join(process.cwd(), 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'),
    'utf8',
  );
  return new Response(source, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
