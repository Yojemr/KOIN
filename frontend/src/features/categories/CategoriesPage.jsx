import { useCallback, useEffect, useRef, useState } from 'react';
import { financeService } from '../../shared/api/finance.service.js';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog.jsx';
import { CategoryEmoji, IconCategories, IconClose, IconPlus, IconTrash } from '../../shared/ui/Icons.jsx';
import { ModalPortal } from '../../shared/ui/ModalPortal.jsx';
export default function CategoriesPage({ token, refreshKey = 0 }) {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const modalOriginRef = useRef(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await financeService.categories(token));
      setError('');
    } catch (caught) {
      setError(caught.message || 'No pudimos cargar las categorías.');
    } finally {
      setLoading(false);
    }
  }, [token, refreshKey]);
  useEffect(() => {
    load();
  }, [load]);
  const edit = (item, event) => {
    if (event?.currentTarget) modalOriginRef.current = event.currentTarget;
    setEditing(item);
    setName(item.name);
    setModalError('');
    setOpen(true);
  };
  const create = (event) => {
    if (event?.currentTarget) modalOriginRef.current = event.currentTarget;
    setEditing(null);
    setName('');
    setModalError('');
    setOpen(true);
  };
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setModalError('');
    try {
      if (editing) await financeService.updateCategory(token, editing.id, name);
      else await financeService.createCategory(token, name);
      setOpen(false);
      await load();
    } catch (caught) {
      setModalError(caught.message || 'No pudimos guardar la categoría.');
    } finally {
      setBusy(false);
    }
  };
  const confirmDelete = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    try {
      await financeService.deleteCategory(token, confirmTarget.id);
      setConfirmTarget(null);
      setOpen(false);
      await load();
    } catch (caught) {
      setError(caught.message || 'No pudimos eliminar la categoría.');
      setConfirmTarget(null);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="finance-page wide-page categories-page">
      <header className="minimal-page-header">
        <h1>Categorías</h1>
        <div className="header-tool-cluster">
          <button
            type="button"
            className="fab-circle-btn"
            aria-label="Nueva categoría"
            title="Nueva categoría"
            onClick={create}
          >
            <IconPlus size={20} />
          </button>
        </div>
      </header>
      {error && (
        <div className="koin-alert" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
            Reintentar
          </button>
        </div>
      )}
      {loading ? (
        <p className="loading-state-text" role="status">Cargando categorías…</p>
      ) : (
        <div className="square-tiles-grid">
          {items.map((item) => (
            <button
              type="button"
              className="square-tile"
              key={item.id}
              onClick={(event) => edit(item, event)}
              aria-label={`Editar categoría ${item.name}`}
            >
              <span className="square-tile__emoji" aria-hidden="true">
                <CategoryEmoji name={item.name} />
              </span>
              <strong className="square-tile__title">{item.name}</strong>
            </button>
          ))}
          <button
            type="button"
            className="square-tile square-tile--add"
            onClick={create}
            aria-label="Crear nueva categoría"
            title="Nueva categoría"
          >
            <IconPlus size={20} />
          </button>
        </div>
      )}
      {!loading && !error && !items.length && (
        <div className="empty-copy" style={{ marginTop: '18px' }}>
          <IconCategories size={15} /> Crea tu primera categoría tocando el botón <strong>+</strong> para organizar tus movimientos.
        </div>
      )}
      {open && (
        <ModalPortal originElement={modalOriginRef.current} onClose={() => setOpen(false)} closeDisabled={busy}>
          <div className="drawer-scrim drawer-scrim--editing">
            <section
              className="inspector-drawer is-editing category-inspector"
              role="dialog"
              aria-modal="true"
              aria-labelledby="category-modal-title"
            >
              <form className="inspector-drawer__form" onSubmit={save}>
                <div className="inspector-preview">
                  <div className="inspector-preview__bar">
                    <button
                      type="button"
                      className="circle-btn circle-btn--white"
                      aria-label="Cerrar"
                      data-modal-close
                      disabled={busy}
                    >
                      <IconClose size={14} />
                    </button>
                    {editing && (
                      <button
                        type="button"
                        className="circle-btn circle-btn--white"
                        aria-label={`Eliminar ${editing.name}`}
                        title="Eliminar categoría"
                        onClick={() => setConfirmTarget(editing)}
                        disabled={busy}
                      >
                        <IconTrash size={14} />
                      </button>
                    )}
                  </div>
                  <div className="inspector-preview__body">
                    <span className="inspector-preview__amount" aria-hidden="true">
                      {name.trim() ? <CategoryEmoji name={name} /> : <IconPlus size={28} />}
                    </span>
                    <h2 id="category-modal-title">{name.trim() || 'Nombre'}</h2>
                    <p className="inspector-preview__desc">Etiqueta de categoría</p>
                  </div>
                </div>
                <div className="inspector-fields">
                  <label className="sheet-field">
                    <span>Nombre</span>
                    <input
                      autoFocus
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Ej. Alimentos, Hogar, Salud…"
                      maxLength="100"
                      required
                    />
                  </label>
                  {modalError && (
                    <p className="inline-error" role="alert">
                      {modalError}
                    </p>
                  )}
                </div>
                <footer className="inspector-drawer__footer">
                  <button
                    type="button"
                    className="circle-btn circle-btn--soft"
                    aria-label="Cancelar"
                    data-modal-close
                    disabled={busy}
                  >
                    <IconClose size={15} />
                  </button>
                  <button className="btn btn-primary" type="submit" disabled={busy}>
                    {busy ? 'Guardando…' : editing ? 'Guardar' : 'Crear'}
                  </button>
                </footer>
              </form>
            </section>
          </div>
        </ModalPortal>
      )}
      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Eliminar categoría"
        description={
          confirmTarget
            ? `¿Eliminar la categoría “${confirmTarget.name}”? Solo se puede borrar si no tiene movimientos ni presupuestos asociados.`
            : ''
        }
        busy={busy}
        onConfirm={confirmDelete}
        onClose={() => setConfirmTarget(null)}
      />
    </section>
  );
}
