'use client';

import { type ReactNode } from 'react';

export function Heading({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <header className="admin-head">
      <h1>{title}</h1>
      <p>{children}</p>
    </header>
  );
}
