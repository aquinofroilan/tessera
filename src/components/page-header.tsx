import type { ReactNode } from 'react';

export type PageHeaderProps = Readonly<{
  title: string;
  context?: ReactNode;
  description?: string;
  actions?: ReactNode;
}>;

export function PageHeader({ title, context, description, actions }: PageHeaderProps) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-5 border-b border-(--rule) pb-6">
      <div className="min-w-0">
        {context && <div className="mb-2 font-mono text-sm text-(--ink-soft)">{context}</div>}
        <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em] break-words">
          {title}
        </h1>
        {description && (
          <p className="mt-2.5 max-w-3xl text-[15px] text-(--ink-soft)">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
