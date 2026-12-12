import { useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { ToastContainer } from './components/ui/ToastContainer';
import { AcademicProvider, useAcademic } from './context/AcademicContext';
import { CareersView } from './modules/CareersView';
import { CoursesView } from './modules/CoursesView';
import { DashboardView } from './modules/DashboardView';
import { EnrollmentsView } from './modules/EnrollmentsView';
import { GradesView } from './modules/GradesView';
import { LoginView } from './modules/LoginView';
import { PeriodsView } from './modules/PeriodsView';
import { ReportsView } from './modules/ReportsView';
import { SchedulesView } from './modules/SchedulesView';
import { StudentsView } from './modules/StudentsView';
import { TeachersView } from './modules/TeachersView';
import { UsersRolesView } from './modules/UsersRolesView';

function AcademicShell() {
  const { usuarioActual, moduloActivo, cargandoDatos } = useAcademic();
  const [sidebarMovilAbierto, setSidebarMovilAbierto] = useState(false);

  if (!usuarioActual) {
    return (
      <>
        <LoginView />
        <ToastContainer />
      </>
    );
  }

  const renderModulo = () => {
    switch (moduloActivo) {
      case 'dashboard':
        return <DashboardView />;
      case 'estudiantes':
        return <StudentsView />;
      case 'docentes':
        return <TeachersView />;
      case 'carreras':
        return <CareersView />;
      case 'cursos':
        return <CoursesView />;
      case 'matriculas':
        return <EnrollmentsView />;
      case 'horarios':
        return <SchedulesView />;
      case 'calificaciones':
        return <GradesView />;
      case 'periodos':
        return <PeriodsView />;
      case 'reportes':
        return <ReportsView />;
      case 'usuarios':
        return <UsersRolesView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F4F7FB] text-slate-900">
      <Sidebar
        openMobile={sidebarMovilAbierto}
        onCloseMobile={() => setSidebarMovilAbierto(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader onOpenMobileMenu={() => setSidebarMovilAbierto(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {cargandoDatos ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
              Sincronizando datos académicos desde Python Flask y Supabase...
            </div>
          ) : (
            renderModulo()
          )}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AcademicProvider>
      <AcademicShell />
    </AcademicProvider>
  );
}
