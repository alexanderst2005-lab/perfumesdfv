import React, { useState, useEffect } from 'react';
import { MessageSquareQuote, Plus, Trash2, Eye, EyeOff, Star, X, Upload, Edit3, Power } from 'lucide-react';
import { notifyStoreSync } from '../../utils/img';

const emptyForm = {
  id: null,
  name: '',
  city: '',
  time_label: 'Reciente',
  comment: '',
  rating: 5,
  top_review: false,
  imageFile: null,
  imagePreview: '',
  image_url: '',
  active: true
};

const ReviewsModule = () => {
  const [reviews, setReviews] = useState([]);
  const [sectionEnabled, setSectionEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingSection, setIsTogglingSection] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  const fetchReviews = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/reviews?t=' + Date.now());
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setReviews(data);
        } else {
          setReviews(Array.isArray(data.reviews) ? data.reviews : []);
          if (typeof data.section_enabled === 'boolean') {
            setSectionEnabled(data.section_enabled);
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchReviews(); }, []);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setFormData(prev => ({ ...prev, imageFile: file, imagePreview: reader.result }));
    reader.readAsDataURL(file);
  };

  const uploadImage = async (file) => {
    const signRes = await fetch('/api/admin/cloudinary-sign?folder=dfv_reviews');
    if (!signRes.ok) throw new Error('No se pudo preparar la subida de la imagen');
    const sign = await signRes.json();
    const fd = new FormData();
    fd.append('file', file);
    fd.append('api_key', sign.apiKey);
    fd.append('timestamp', sign.timestamp);
    fd.append('signature', sign.signature);
    fd.append('folder', sign.folder);
    const up = await fetch(`https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`, { method: 'POST', body: fd });
    const data = await up.json();
    if (!up.ok || !data.secure_url) throw new Error(data.error?.message || 'Error al subir la imagen');
    return data.secure_url;
  };

  const openCreateModal = () => {
    setFormData(emptyForm);
    setIsModalOpen(true);
  };

  const openEditModal = (r) => {
    setFormData({
      id: r.id,
      name: r.name || '',
      city: r.city || '',
      time_label: r.time_label || 'Reciente',
      comment: r.comment || '',
      rating: r.rating || 5,
      top_review: Boolean(r.top_review),
      imageFile: null,
      imagePreview: r.image_url || '',
      image_url: r.image_url || '',
      active: r.active !== false
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return alert('Escribe el nombre del cliente.');
    if (!formData.comment.trim() && !formData.imageFile && !formData.image_url) {
      return alert('Escribe el comentario o sube una captura.');
    }

    setIsSaving(true);
    try {
      let imageUrl = formData.image_url || '';
      if (formData.imageFile) {
        imageUrl = await uploadImage(formData.imageFile);
      } else if (!formData.imagePreview) {
        imageUrl = '';
      }

      const isEdit = Boolean(formData.id);
      const res = await fetch('/api/admin/reviews', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: formData.id || undefined,
          name: formData.name,
          city: formData.city,
          time_label: formData.time_label || 'Reciente',
          comment: formData.comment,
          rating: formData.rating,
          top_review: formData.top_review,
          image_url: imageUrl,
          active: formData.active
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Error al guardar');
      }

      setIsModalOpen(false);
      setFormData(emptyForm);
      await fetchReviews();
      notifyStoreSync('reviews');
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSectionEnabled = async () => {
    const nextValue = !sectionEnabled;
    setIsTogglingSection(true);
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_section', section_enabled: nextValue })
      });
      if (res.ok) {
        setSectionEnabled(nextValue);
        notifyStoreSync('reviews');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsTogglingSection(false);
    }
  };

  const setAllActive = async (activeVal) => {
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set_all_active', active: activeVal })
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.reviews)) setReviews(data.reviews);
        notifyStoreSync('reviews');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const toggleActive = async (r) => {
    const res = await fetch('/api/admin/reviews', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: r.id, active: !r.active })
    });
    if (res.ok) {
      setReviews(prev => prev.map(x => x.id === r.id ? { ...x, active: !x.active } : x));
      notifyStoreSync('reviews');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('¿Eliminar esta reseña permanentemente?')) return;
    const res = await fetch('/api/admin/reviews', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    if (res.ok) {
      setReviews(prev => prev.filter(x => x.id !== id));
      notifyStoreSync('reviews');
    }
  };

  const labelStyle = { display: 'block', fontSize: '0.8rem', fontWeight: '500', color: '#374151', marginBottom: '0.3rem' };
  const inputStyle = { width: '100%', padding: '0.75rem', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '0.85rem', boxSizing: 'border-box' };

  const activeCount = reviews.filter(r => r.active).length;

  return (
    <div>
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: '#111827', margin: 0 }}>Reseñas de Clientes</h1>
          <p style={{ color: '#6b7280', fontSize: '0.9rem', margin: '0.4rem 0 0 0' }}>
            Administra, edita, oculta o desactiva por completo las reseñas que aparecen en la página principal.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#000', color: '#fff', padding: '0.75rem 1.5rem', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600' }}
        >
          <Plus size={18} /> Agregar Reseña
        </button>
      </div>

      {/* PANEL DE CONTROL GLOBAL (ACTIVAR / DESACTIVAR SECCIÓN COMPLETA) */}
      <div
        style={{
          backgroundColor: sectionEnabled ? '#f0fdf4' : '#fef2f2',
          border: `1px solid ${sectionEnabled ? '#bbf7d0' : '#fecaca'}`,
          borderRadius: '12px',
          padding: '1.15rem 1.4rem',
          marginBottom: '1.75rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: sectionEnabled ? '#16a34a' : '#dc2626',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Power size={20} />
          </div>
          <div>
            <p style={{ margin: 0, fontWeight: '700', fontSize: '0.95rem', color: '#111827' }}>
              {sectionEnabled
                ? 'Sección de Reseñas VISIBLE en la página principal'
                : 'Sección de Reseñas DESACTIVADA en la página principal'}
            </p>
            <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', color: '#4b5563' }}>
              {sectionEnabled
                ? `Actualmente se muestran ${activeCount} de ${reviews.length} reseñas activas en el Home.`
                : 'Ninguna reseña aparece en la página principal hasta que la vuelvas a activar.'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {reviews.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setAllActive(true)}
                style={{ padding: '0.55rem 0.9rem', fontSize: '0.8rem', fontWeight: '600', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: '#fff', color: '#374151', cursor: 'pointer' }}
              >
                Activar todas
              </button>
              <button
                type="button"
                onClick={() => setAllActive(false)}
                style={{ padding: '0.55rem 0.9rem', fontSize: '0.8rem', fontWeight: '600', borderRadius: '8px', border: '1px solid #d1d5db', backgroundColor: '#fff', color: '#374151', cursor: 'pointer' }}
              >
                Ocultar todas
              </button>
            </>
          )}

          <button
            type="button"
            disabled={isTogglingSection}
            onClick={toggleSectionEnabled}
            style={{
              padding: '0.6rem 1.2rem',
              borderRadius: '8px',
              border: 'none',
              cursor: isTogglingSection ? 'not-allowed' : 'pointer',
              fontWeight: '700',
              fontSize: '0.82rem',
              backgroundColor: sectionEnabled ? '#dc2626' : '#16a34a',
              color: '#fff'
            }}
          >
            {sectionEnabled ? 'Desactivar sección en Home' : 'Activar sección en Home'}
          </button>
        </div>
      </div>

      {/* LISTA DE RESEÑAS */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: '#888' }}>Cargando reseñas...</div>
      ) : reviews.length === 0 ? (
        <div style={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px dashed #d1d5db', padding: '4rem 2rem', textAlign: 'center', color: '#6b7280' }}>
          <MessageSquareQuote size={48} style={{ margin: '0 auto 1rem auto', color: '#9ca3af' }} />
          <h3 style={{ fontSize: '1.2rem', color: '#111', marginBottom: '0.5rem' }}>No hay reseñas registradas</h3>
          <p style={{ fontSize: '0.9rem', maxWidth: '440px', margin: '0 auto' }}>
            Agrega una reseña con el botón "Agregar Reseña".
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.2rem' }}>
          {reviews.map(r => (
            <div
              key={r.id}
              style={{
                backgroundColor: '#fff',
                border: r.top_review ? '1px solid #DFC67A' : '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '1.2rem',
                opacity: r.active ? 1 : 0.55,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                  <div style={{ display: 'flex', gap: '3px' }}>
                    {[...Array(r.rating || 5)].map((_, i) => <Star key={i} size={14} fill="#B99A5B" color="#B99A5B" />)}
                  </div>
                  {r.top_review && (
                    <span style={{ fontSize: '0.65rem', fontWeight: '700', backgroundColor: '#C5A43E', color: '#fff', padding: '2px 8px', borderRadius: '999px' }}>
                      ★ TOP RESEÑA
                    </span>
                  )}
                </div>

                {r.image_url && (
                  <img src={r.image_url} alt="captura" style={{ width: '100%', maxHeight: '160px', objectFit: 'cover', borderRadius: '8px', marginBottom: '0.7rem' }} />
                )}

                {r.comment && (
                  <p style={{ fontSize: '0.88rem', color: '#374151', lineHeight: 1.5, margin: '0 0 0.8rem 0' }}>«{r.comment}»</p>
                )}

                <p style={{ fontSize: '0.82rem', fontWeight: '600', margin: 0, color: '#111827' }}>
                  {r.name}{r.city ? ` · ${r.city}` : ''}{r.time_label ? ` · ${r.time_label}` : ''}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.9rem', borderTop: '1px solid #f3f4f6', paddingTop: '0.75rem', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => openEditModal(r)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: '600', color: '#111827' }}
                >
                  <Edit3 size={15} /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => toggleActive(r)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: r.active ? '#4b5563' : '#16a34a', fontWeight: '500' }}
                >
                  {r.active ? <EyeOff size={15} /> : <Eye size={15} />} {r.active ? 'Ocultar' : 'Mostrar'}
                </button>
                <button
                  type="button"
                  onClick={() => remove(r.id)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', color: '#ef4444' }}
                >
                  <Trash2 size={15} /> Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL CREAR / EDITAR RESEÑA */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div style={{ backgroundColor: '#fff', borderRadius: '16px', maxWidth: '520px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: '700', margin: 0 }}>
                {formData.id ? 'Editar Reseña' : 'Nueva Reseña'}
              </h2>
              <button onClick={() => !isSaving && setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={22} /></button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.1rem' }}>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 180px' }}>
                  <label style={labelStyle}>Nombre del cliente *</label>
                  <input style={inputStyle} placeholder="Ej: Laura Gómez" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div style={{ flex: '1 1 140px' }}>
                  <label style={labelStyle}>Ciudad (opcional)</label>
                  <input style={inputStyle} placeholder="Ej: Cali" value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Tiempo / Fecha mostrada (opcional)</label>
                <input style={inputStyle} placeholder="Ej: Hace 2 días" value={formData.time_label} onChange={e => setFormData({ ...formData, time_label: e.target.value })} />
              </div>

              <div>
                <label style={labelStyle}>Comentario del cliente</label>
                <textarea rows={4} style={{ ...inputStyle, fontFamily: 'inherit', resize: 'vertical' }} placeholder="Escribe aquí el comentario del cliente..." value={formData.comment} onChange={e => setFormData({ ...formData, comment: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <label style={labelStyle}>Calificación</label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {[1, 2, 3, 4, 5].map(n => (
                      <button type="button" key={n} onClick={() => setFormData({ ...formData, rating: n })} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        <Star size={26} fill={n <= formData.rating ? '#B99A5B' : 'none'} color="#B99A5B" />
                      </button>
                    ))}
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer', fontWeight: '600', color: '#9A7D22' }}>
                  <input type="checkbox" checked={formData.top_review} onChange={e => setFormData({ ...formData, top_review: e.target.checked })} style={{ width: 18, height: 18 }} />
                  Destacar como ★ TOP RESEÑA
                </label>
              </div>

              <div>
                <label style={labelStyle}>Captura o foto del mensaje (opcional)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1.1rem', backgroundColor: '#000', color: '#fff', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <Upload size={15} /> Subir imagen
                    <input type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
                  </label>
                  {formData.imagePreview && (
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, imageFile: null, imagePreview: '', image_url: '' }))}
                      style={{ padding: '0.45rem 0.8rem', borderRadius: '6px', border: '1px solid #fecaca', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.78rem', cursor: 'pointer' }}
                    >
                      Quitar imagen
                    </button>
                  )}
                </div>
                {formData.imagePreview && (
                  <img src={formData.imagePreview} alt="preview" style={{ display: 'block', marginTop: '0.7rem', maxHeight: '160px', borderRadius: '8px' }} />
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={formData.active} onChange={e => setFormData({ ...formData, active: e.target.checked })} style={{ width: 18, height: 18 }} />
                Mostrar esta reseña en la tienda
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" disabled={isSaving} onClick={() => setIsModalOpen(false)} style={{ padding: '0.7rem 1.3rem', border: '1px solid #d1d5db', borderRadius: '8px', background: '#fff', cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" disabled={isSaving} style={{ padding: '0.7rem 1.5rem', backgroundColor: '#000', color: '#fff', border: 'none', borderRadius: '8px', cursor: isSaving ? 'not-allowed' : 'pointer', fontWeight: '600' }}>
                  {isSaving ? 'Guardando...' : (formData.id ? 'Guardar Cambios' : 'Guardar Reseña')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewsModule;
