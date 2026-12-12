import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Shield, Users } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { MODULOS_POR_ROL } from '../config/permissions';
import { useAcademic } from '../context/AcademicContext';
import type { EstadoRegistro, RolUsuario, UsuarioDTO, UsuarioSistema } from '../types/academic';

const FORM_INICIAL: UsuarioDTO = {
  email: '',
  nombreCompleto: '',
  rol: 'Coordinador',
  estado: 'Activo',
  password: '',
  docenteId: null,
  estudianteId: null,
};

export function UsersRolesView() {
  const { usuarios, docentes, estudiantes, modoOperacion, crearUsuario, actualizarUsuario } =
    useAcademic();

  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('TODOS');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<UsuarioDTO>(FORM_INICIAL);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const usuariosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return usuarios.filter((u) => {
      const coincideTexto =
        !q ||
        u.nombreCompleto.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.rol.toLowerCase().includes(q);
      const coincideRol = filtroRol === 'TODOS' || u.rol === filtroRol;
      return coincideTexto && coincideRol;
    });
  }, [usuarios, busqueda, filtroRol]);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setErrorForm(null);
    setModalAbierto(true);
  };

  const abrirEditar = (usr: UsuarioSistema) => {
    setEditandoId(usr.id);
    setForm({
      email: usr.email,
      nombreCompleto: usr.nombreCompleto,
      rol: usr.rol,
      estado: usr.estado,
      docenteId: usr.docenteId ?? null,
      estudianteId: usr.estudianteId ?? null,
    });
    setErrorForm(null);
    setModalAbierto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editandoId
      ? await actualizarUsuario(editandoId, form)
      : await crearUsuario(form);
    if (!res.ok) {
      setErrorForm(res.error ?? 'Verifique los datos del usuario.');
      return;
    }
    setModalAbierto(false);
  };

  return (
    <div className="space-y-6">
      {/* Barra de Búsqueda y Filtros */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, correo o rol..."
              aria-label="Buscar usuarios"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={filtroRol}
            onChange={(e) => setFiltroRol(e.target.value)}
            aria-label="Filtrar por rol"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="TODOS">Todos los roles</option>
            <option value="Administrador">Administrador</option>
            <option value="Coordinador">Coordinador</option>
            <option value="Docente">Docente</option>
            <option value="Estudiante">Estudiante</option>
          </select>
        </div>

        <button
          type="button"
          onClick={abrirNuevo}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nuevo Usuario</span>
        </button>
      </div>

      {/* Tabla de Usuarios */}
      {usuariosFiltrados.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No se encontraron usuarios"
          description="Ajuste los filtros de búsqueda o cree una nueva cuenta con acceso al sistema."
          actionLabel="Nuevo Usuario"
          onAction={abrirNuevo}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Usuario</th>
                  <th className="px-5 py-3">Correo Institucional</th>
                  <th className="px-5 py-3">Rol RBAC</th>
                  <th className="px-5 py-3">Vínculo Académico</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usuariosFiltrados.map((usr) => {
                  const docente = usr.docenteId
                    ? docentes.find((d) => d.id === usr.docenteId)
                    : undefined;
                  const estudiante = usr.estudianteId
                    ? estudiantes.find((e) => e.id === usr.estudianteId)
                    : undefined;

                  return (
                    <tr key={usr.id} className="transition-colors hover:bg-sky-50/40">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {usr.nombreCompleto}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{usr.email}</td>
                      <td className="px-5 py-3.5 font-semibold text-[#0B1F3A] whitespace-nowrap">
                        {usr.rol}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {docente
                          ? `Docente: ${docente.codigo}`
                          : estudiante
                          ? `Estudiante: ${estudiante.codigo}`
                          : 'Cuenta Administrativa'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            usr.estado === 'Activo' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {usr.estado}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => abrirEditar(usr)}
                          aria-label={`Editar usuario ${usr.nombreCompleto}`}
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-[#0284C7]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Matriz de Permisos por Rol */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-4.5 w-4.5 text-[#0284C7]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
            Matriz de Autorización por Rol (RBAC + Supabase RLS)
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Módulos habilitados y aplicados tanto en la interfaz como en Flask y PostgreSQL RLS.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(MODULOS_POR_ROL) as RolUsuario[]).map((rol) => (
            <div key={rol} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <p className="font-display text-sm font-bold text-[#0B1F3A]">{rol}</p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {MODULOS_POR_ROL[rol].length} módulos autorizados
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                {MODULOS_POR_ROL[rol].join(', ')}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Modal Crear / Editar Usuario */}
      <Modal
        open={modalAbierto}
        onClose={() => setModalAbierto(false)}
        title={editandoId ? 'Editar Usuario y Rol' : 'Registrar Nuevo Usuario'}
        subtitle="Las cuentas creadas con Flask + Supabase se registran en Supabase Auth y perfiles_usuarios."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorForm && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
            >
              {errorForm}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Nombre Completo *
              </label>
              <input
                type="text"
                required
                value={form.nombreCompleto}
                onChange={(e) => setForm({ ...form, nombreCompleto: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Correo Institucional *
              </label>
              <input
                type="email"
                required
                disabled={Boolean(editandoId)}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 focus:border-[#0284C7] focus:outline-none"
              />
            </div>

            {!editandoId && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Contraseña Inicial (mín. 8 caracteres) {modoOperacion === 'FLASK_API' ? '*' : ''}
                </label>
                <input
                  type="password"
                  required={modoOperacion === 'FLASK_API'}
                  minLength={8}
                  value={form.password ?? ''}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">Rol *</label>
              <select
                value={form.rol}
                onChange={(e) =>
                  setForm({
                    ...form,
                    rol: e.target.value as RolUsuario,
                    docenteId: e.target.value === 'Docente' ? form.docenteId : null,
                    estudianteId: e.target.value === 'Estudiante' ? form.estudianteId : null,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="Administrador">Administrador</option>
                <option value="Coordinador">Coordinador</option>
                <option value="Docente">Docente</option>
                <option value="Estudiante">Estudiante</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Estado *</label>
              <select
                value={form.estado}
                onChange={(e) =>
                  setForm({ ...form, estado: e.target.value as EstadoRegistro })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
              >
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </div>

            {form.rol === 'Docente' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Vincular con Registro Docente
                </label>
                <select
                  value={form.docenteId ?? ''}
                  onChange={(e) =>
                    setForm({ ...form, docenteId: e.target.value || null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                >
                  <option value="">Sin vincular</option>
                  {docentes.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.codigo} — {d.apellidos}, {d.nombres}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {form.rol === 'Estudiante' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Vincular con Registro Estudiante
                </label>
                <select
                  value={form.estudianteId ?? ''}
                  onChange={(e) =>
                    setForm({ ...form, estudianteId: e.target.value || null })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                >
                  <option value="">Sin vincular</option>
                  {estudiantes.map((est) => (
                    <option key={est.id} value={est.id}>
                      {est.codigo} — {est.apellidos}, {est.nombres}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalAbierto(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0369A1]"
            >
              {editandoId ? 'Guardar Cambios' : 'Crear Usuario'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
