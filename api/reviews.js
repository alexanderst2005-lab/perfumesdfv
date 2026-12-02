import { neon } from '@neondatabase/serverless';

const DEFAULT_SEED_REVIEWS = [
  {
    name: 'Mariana G.',
    city: 'Palmira',
    time_label: 'Hace 2 días',
    avatar_bg: '#8B3A62',
    comment: 'Fui a la sede del C.C. Llanogrande por el estuche de Good Girl Blush y salí encantada. La asesoría es súper personalizada y todos los perfumes son 100% originales.',
    rating: 5,
    top_review: true,
    useful_count: 19,
    love_count: 14,
    active: true
  },
  {
    name: 'Carlos E.',
    city: 'Cali',
    time_label: 'Hace 4 días',
    avatar_bg: '#1E5631',
    comment: 'Pedí el Sauvage de Dior y el 212 Men NYC desde la web. Me llegó al día siguiente perfectamente empacado. La fijación me dura más de 12 horas en la piel.',
    rating: 5,
    top_review: false,
    useful_count: 23,
    love_count: 16,
    active: true
  },
  {
    name: 'Camila D.',
    city: 'Bogotá',
    time_label: 'Hace 1 semana',
    avatar_bg: '#7D3C98',
    comment: 'Me recomendaron el Yara de Lattafa por WhatsApp y huele delicioso, dulce y elegante. Llegó súper bien protegido y en la oficina todas me preguntan cuál uso.',
    rating: 5,
    top_review: true,
    useful_count: 31,
    love_count: 25,
    active: true
  },
  {
    name: 'Felipe O.',
    city: 'Medellín',
    time_label: 'Hace 1 semana',
    avatar_bg: '#1B4F72',
    comment: 'El Odyssey Mandarin Sky de Armaf que compré en DFV Perfumes es una locura de proyección. Llegó con sus sellos intactos y código de lote verificable.',
    rating: 5,
    top_review: false,
    useful_count: 15,
    love_count: 11,
    active: true
  },
  {
    name: 'Paola A.',
    city: 'Palmira',
    time_label: 'Hace 2 semanas',
    avatar_bg: '#A04000',
    comment: 'Siempre compro mis fragancias en la sede de la Calle 31 en el Centro. Tienen las mejores casas árabes y de diseñador, y la atención de todo el equipo es impecable.',
    rating: 5,
    top_review: false,
    useful_count: 18,
    love_count: 13,
    active: true
  },
  {
    name: 'Esteban V.',
    city: 'Pereira',
    time_label: 'Hace 2 semanas',
    avatar_bg: '#2C3E50',
    comment: 'Llevaba meses buscando el Bharara Niche original y aquí en DFV lo conseguí a excelente precio. Pagué en 3 cuotas con Addi desde la página sin complicaciones.',
    rating: 5,
    top_review: true,
    useful_count: 27,
    love_count: 21,
    active: true
  },
  {
    name: 'Gabriela M.',
    city: 'Buga',
    time_label: 'Hace 3 semanas',
    avatar_bg: '#922B21',
    comment: 'Pedí el estuche de Dolce & Gabbana Light Blue para el cumpleaños de mi novio y la presentación fue de total lujo. El envío fue rapidísimo, súper recomendados.',
    rating: 5,
    top_review: false,
    useful_count: 14,
    love_count: 9,
    active: true
  },
  {
    name: 'Alejandro R.',
    city: 'Bucaramanga',
    time_label: 'Hace 3 semanas',
    avatar_bg: '#7E5109',
    comment: 'Compré el Bade’e Al Oud y el Club de Nuit Intense. Se nota de inmediato cuando una perfumería maneja producto legítimo. Excelente empaque de seguridad para el envío.',
    rating: 5,
    top_review: false,
    useful_count: 22,
    love_count: 17,
    active: true
  },
  {
    name: 'Tatiana B.',
    city: 'Tuluá',
    time_label: 'Hace 1 mes',
    avatar_bg: '#117864',
    comment: 'Me encanta cómo te asesoran según las notas que te gustan, ya sean dulces, cítricas o amaderadas. Atinaron 100% con mi perfume ideal. ¡Mil gracias DFV!',
    rating: 5,
    top_review: false,
    useful_count: 16,
    love_count: 12,
    active: true
  },
  {
    name: 'Juan Pablo Z.',
    city: 'Armenia',
    time_label: 'Hace 1 mes',
    avatar_bg: '#4A235A',
    comment: 'El Bleu de Chanel Parfum y el Le Male Elixir que compré aquí superaron mis expectativas. Seriedad, despacho en menos de 24 horas y atención de primera.',
    rating: 5,
    top_review: true,
    useful_count: 29,
    love_count: 20,
    active: true
  }
];

const AVATAR_COLORS = ['#8B3A62', '#1E5631', '#7D3C98', '#1B4F72', '#A04000', '#2C3E50', '#922B21', '#7E5109', '#117864', '#4A235A', '#590716'];

function pickAvatarColor(name = '') {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

async function ensureReviewsSchema(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS reviews (
      id SERIAL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      city VARCHAR(120) DEFAULT '',
      comment TEXT DEFAULT '',
      rating INTEGER DEFAULT 5,
      image_url TEXT DEFAULT '',
      active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS time_label TEXT DEFAULT 'Reciente'`;
  await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS avatar_bg VARCHAR(20) DEFAULT '#590716'`;
  await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS top_review BOOLEAN DEFAULT false`;
  await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS useful_count INTEGER DEFAULT 0`;
  await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS love_count INTEGER DEFAULT 0`;

  await sql`
    CREATE TABLE IF NOT EXISTS site_review_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      section_enabled BOOLEAN DEFAULT true,
      seeded BOOLEAN DEFAULT false,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  const settingsRows = await sql`SELECT * FROM site_review_settings WHERE id = 1`;
  let settings = settingsRows[0];
  if (!settings) {
    const inserted = await sql`
      INSERT INTO site_review_settings (id, section_enabled, seeded)
      VALUES (1, true, false)
      ON CONFLICT (id) DO NOTHING
      RETURNING *
    `;
    settings = inserted[0] || (await sql`SELECT * FROM site_review_settings WHERE id = 1`)[0];
  }

  // Sembrar las 10 reseñas iniciales de la página principal si aún no se han sembrado y la tabla está vacía
  if (settings && !settings.seeded) {
    const countRes = await sql`SELECT COUNT(*)::int AS total FROM reviews`;
    const total = countRes[0]?.total || 0;
    if (total === 0) {
      for (const r of DEFAULT_SEED_REVIEWS) {
        await sql`
          INSERT INTO reviews (name, city, comment, rating, image_url, active, time_label, avatar_bg, top_review, useful_count, love_count)
          VALUES (${r.name}, ${r.city}, ${r.comment}, ${r.rating}, '', ${r.active}, ${r.time_label}, ${r.avatar_bg}, ${r.top_review}, ${r.useful_count}, ${r.love_count})
        `;
      }
    }
    await sql`UPDATE site_review_settings SET seeded = true, updated_at = NOW() WHERE id = 1`;
    settings.seeded = true;
  }

  return settings;
}

export default async function handler(req, res) {
  const sql = neon(process.env.DATABASE_URL);

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  body = body || {};

  const isAdmin = req.query && (req.query.admin === 'true' || req.query.admin === '1');

  try {
    const settings = await ensureReviewsSchema(sql);
    const sectionEnabled = settings ? settings.section_enabled !== false : true;

    if (req.method === 'GET') {
      if (isAdmin) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        const rows = await sql`SELECT * FROM reviews ORDER BY id ASC`;
        return res.status(200).json({ reviews: rows, section_enabled: sectionEnabled });
      } else {
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=120');
        if (!sectionEnabled) {
          return res.status(200).json({ reviews: [], section_enabled: false });
        }
        const rows = await sql`SELECT * FROM reviews WHERE active = true ORDER BY id ASC`;
        return res.status(200).json({ reviews: rows, section_enabled: true });
      }
    }

    if (req.method === 'POST') {
      const {
        name,
        city = '',
        comment = '',
        rating = 5,
        image_url = '',
        active = true,
        top_review = false,
        time_label = 'Reciente',
        avatar_bg
      } = body;

      if (!name || !name.trim()) return res.status(400).json({ error: 'El nombre del cliente es obligatorio' });
      if (!comment.trim() && !image_url) {
        return res.status(400).json({ error: 'Escribe un comentario o sube una imagen' });
      }
      const safeRating = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));
      const bg = avatar_bg || pickAvatarColor(name.trim());

      const result = await sql`
        INSERT INTO reviews (name, city, comment, rating, image_url, active, time_label, avatar_bg, top_review, useful_count, love_count)
        VALUES (
          ${name.trim()},
          ${city.trim()},
          ${comment.trim()},
          ${safeRating},
          ${image_url || ''},
          ${active !== false},
          ${(time_label || 'Reciente').trim()},
          ${bg},
          ${Boolean(top_review)},
          ${Math.floor(Math.random() * 12) + 5},
          ${Math.floor(Math.random() * 10) + 3}
        )
        RETURNING *
      `;
      return res.status(201).json({ success: true, review: result[0] });
    }

    if (req.method === 'PUT') {
      if (body.action === 'toggle_section') {
        const enabled = Boolean(body.section_enabled);
        await sql`
          UPDATE site_review_settings SET section_enabled = ${enabled}, updated_at = NOW() WHERE id = 1
        `;
        return res.status(200).json({ success: true, section_enabled: enabled });
      }

      if (body.action === 'set_all_active') {
        const activeVal = Boolean(body.active);
        await sql`UPDATE reviews SET active = ${activeVal}`;
        const rows = await sql`SELECT * FROM reviews ORDER BY id ASC`;
        return res.status(200).json({ success: true, reviews: rows });
      }

      const { id, name, city, comment, rating, image_url, active, top_review, time_label } = body;
      if (!id) return res.status(400).json({ error: 'ID is required' });

      const safeRating = rating !== undefined ? Math.min(5, Math.max(1, parseInt(rating, 10) || 5)) : null;

      const result = await sql`
        UPDATE reviews SET
          name = COALESCE(${name !== undefined ? String(name).trim() : null}, name),
          city = COALESCE(${city !== undefined ? String(city).trim() : null}, city),
          comment = COALESCE(${comment !== undefined ? String(comment).trim() : null}, comment),
          rating = COALESCE(${safeRating}, rating),
          image_url = COALESCE(${image_url !== undefined ? image_url : null}, image_url),
          active = COALESCE(${active !== undefined ? Boolean(active) : null}, active),
          top_review = COALESCE(${top_review !== undefined ? Boolean(top_review) : null}, top_review),
          time_label = COALESCE(${time_label !== undefined ? String(time_label).trim() : null}, time_label)
        WHERE id = ${id}
        RETURNING *
      `;
      return res.status(200).json({ success: true, review: result[0] });
    }

    if (req.method === 'DELETE') {
      const id = (body && body.id) || req.query.id;
      if (!id) return res.status(400).json({ error: 'ID is required' });
      await sql`DELETE FROM reviews WHERE id = ${id}`;
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (error) {
    console.error('Reviews Error:', error);
    return res.status(500).json({ error: 'Reviews operation failed', details: error.message });
  }
}
