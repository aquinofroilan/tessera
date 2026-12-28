import { PageHeader, type PageHeaderProps } from '@/src/components/page-header';
import { useEffect, useState, type ReactNode } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { DashboardSidebar } from './DashboardSidebar';
import { DashboardTopbar } from './DashboardTopbar';

type DashboardShellProps = Readonly<{
  children: ReactNode;
  pageHeader?: PageHeaderProps;
}>;

export const DashboardShell = ({ children, pageHeader }: DashboardShellProps) => {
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
