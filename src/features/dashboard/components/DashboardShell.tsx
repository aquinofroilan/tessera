import { useEffect, useState, type ReactNode } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { DashboardSidebar } from './DashboardSidebar';
import { DashboardTopbar } from './DashboardTopbar';

type PageHeaderProps = Readonly<{
  title: string;
  context?: ReactNode;
  description?: string;
  actions?: ReactNode;
}>;

function PageHeader({ title, context, description, actions }: PageHeaderProps) {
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

type DashboardShellProps = Readonly<{
  children: ReactNode;
  pageHeader?: PageHeaderProps;
}>;

const DashboardLayout = ({ children, pageHeader }: DashboardShellProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeSidebar = () => setSidebarOpen(false);

  useEffect(() => {
    // Keep the modal from retaining focus when the desktop sidebar takes over.
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeOnDesktop = () => {
      if (desktop.matches) setSidebarOpen(false);
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  return (
    <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
      <div className="grid h-dvh grid-rows-[auto_minmax(0,1fr)] bg-(--paper) text-(--ink)">
        <DashboardTopbar />
        <div className="grid min-h-0 grid-cols-[minmax(0,1fr)] lg:grid-cols-[248px_minmax(0,1fr)]">
          <aside className="hidden min-h-0 border-r border-(--rule) bg-(--paper-2) lg:block">
            {!sidebarOpen && <DashboardSidebar />}
          </aside>
          <main className="min-h-0 min-w-0 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6 lg:px-7 lg:py-7">
            {pageHeader && <PageHeader {...pageHeader} />}
            {children}
          </main>
        </div>
      </div>
      <SheetContent
        side="left"
        className="gap-0 overflow-hidden bg-(--paper-2) pt-10 data-[side=left]:max-w-[min(290px,calc(100vw-3rem))] lg:hidden"
        overlayClassName="bg-transparent lg:hidden"
      >
        <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
        <SheetDescription className="sr-only">
          Navigate workspace modules and account settings.
        </SheetDescription>
        <DashboardSidebar onClose={closeSidebar} />
      </SheetContent>
    </Sheet>
  );
};

export const DashboardShell = Object.assign(DashboardLayout, { Header: PageHeader });
