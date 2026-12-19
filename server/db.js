import { neon } from '@neondatabase/serverless'
import { PGlite } from '@electric-sql/pglite'
import process from 'node:process'

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL_UNPOOLED

// Neon is used in production when DATABASE_URL is configured. For a local demo
// (or when no external database is available) we run the same Postgres SQL
// against an embedded PGlite database persisted in server/data/pglite.
let localDbPromise = null
function getLocalDb() {
  if (!localDbPromise) {
    localDbPromise = PGlite.create(process.env.PGLITE_DATA_DIR || 'server/data/pglite')
      .catch((err) => { localDbPromise = null; throw err })
  }
  return localDbPromise
}

function localQuery(parts, params) {
  let text = ''
  for (let i = 0; i < parts.length; i++) {
    text += parts[i]
    if (i < params.length) text += `$${i + 1}`
  }
  return (async () => {
    const db = await getLocalDb()
    const result = await db.query(text, params.map((v) => v === undefined ? null : v))
    return result.rows
  })()
}

function makeLocalSql() {
  const fn = (parts, ...params) => localQuery(parts, params)
  fn.unsafe = (text, params = []) => localQuery([text], params)
  return fn
}

export const sql = connectionString ? neon(connectionString) : makeLocalSql()
export const usingLocalDb = !connectionString

function requireSql() {
  return sql
}

let initPromise = null
export function ensureDb() {
  // Never cache a failed initialization: a transient Neon/network error must be
  // recoverable by the next request or by the UI "Retry" action.
  if (!initPromise) {
    initPromise = initDb().catch((err) => {
      initPromise = null
      console.error('Database initialization failed:', err?.message || err)
      throw err
    })
  }
  return initPromise
}

async function initDb() {
  const s = requireSql()
  await s`CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    headline TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    avatar TEXT NOT NULL DEFAULT '',
    cover_photo TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
  await s`CREATE TABLE IF NOT EXISTS experiences (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    start_date TEXT NOT NULL DEFAULT '',
    end_date TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
  )`
  await s`CREATE TABLE IF NOT EXISTS educations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    school TEXT NOT NULL,
    degree TEXT NOT NULL DEFAULT '',
    field TEXT NOT NULL DEFAULT '',
    start_year TEXT NOT NULL DEFAULT '',
    end_year TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
  )`
  await s`CREATE TABLE IF NOT EXISTS skills (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    UNIQUE(user_id, name)
  )`
  await s`CREATE TABLE IF NOT EXISTS skill_endorsements (
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (skill_id, user_id)
  )`
  await s`CREATE TABLE IF NOT EXISTS posts (
    id SERIAL PRIMARY KEY,
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL DEFAULT '',
    image TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ
  )`
  await s`CREATE TABLE IF NOT EXISTS post_likes (
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (post_id, user_id)
  )`
  await s`CREATE TABLE IF NOT EXISTS post_reactions (
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'like',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (post_id, user_id)
  )`
  await s`CREATE TABLE IF NOT EXISTS comments (
    id SERIAL PRIMARY KEY,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
  await s`CREATE TABLE IF NOT EXISTS saved_posts (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, post_id)
  )`
  await s`CREATE TABLE IF NOT EXISTS connection_requests (
    id SERIAL PRIMARY KEY,
    from_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(from_user_id, to_user_id)
  )`
  await s`CREATE TABLE IF NOT EXISTS connections (
    user_a INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_b INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_a, user_b)
  )`
  await s`CREATE TABLE IF NOT EXISTS conversations (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
  await s`CREATE TABLE IF NOT EXISTS conversation_participants (
    conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    last_read_at TIMESTAMPTZ NOT NULL DEFAULT '1970-01-01T00:00:00Z',
    PRIMARY KEY (conversation_id, user_id)
  )`
  await s`CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
  await s`CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    link TEXT NOT NULL DEFAULT '/',
    read INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
  await s`CREATE TABLE IF NOT EXISTS jobs (
    id SERIAL PRIMARY KEY,
    posted_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    workplace_type TEXT NOT NULL DEFAULT 'On-site',
    employment_type TEXT NOT NULL DEFAULT 'Full-time',
    salary TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    requirements TEXT NOT NULL DEFAULT '[]',
    skills TEXT NOT NULL DEFAULT '[]',
    easy_apply INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
  await s`CREATE TABLE IF NOT EXISTS job_saves (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, job_id)
  )`
  await s`CREATE TABLE IF NOT EXISTS job_applications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    cover_letter TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, job_id)
  )`
  await s`CREATE TABLE IF NOT EXISTS projects (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    link TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
  )`
  await s`CREATE TABLE IF NOT EXISTS certifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    issuer TEXT NOT NULL DEFAULT '',
    issued_date TEXT NOT NULL DEFAULT '',
    credential_id TEXT NOT NULL DEFAULT '',
    link TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
  )`
  await s`CREATE TABLE IF NOT EXISTS follows (
    follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    following_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (follower_id, following_id)
  )`
  await s`CREATE TABLE IF NOT EXISTS companies (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    industry TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    headquarters TEXT NOT NULL DEFAULT '',
    website TEXT NOT NULL DEFAULT '',
    logo TEXT NOT NULL DEFAULT '',
    cover_photo TEXT NOT NULL DEFAULT '',
    founded TEXT NOT NULL DEFAULT '',
    company_size TEXT NOT NULL DEFAULT '',
    demo_key TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`
  await s`CREATE TABLE IF NOT EXISTS company_follows (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, company_id)
  )`
  // Defensive migrations: CREATE TABLE IF NOT EXISTS does not add columns to
  // tables created by an older version of the app. Queries below select these
  // columns, so a stale schema would otherwise make every API call fail.
  await s`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE users ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT 'Member'`
  await s`ALTER TABLE users ADD COLUMN IF NOT EXISTS headline TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE users ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE users ADD COLUMN IF NOT EXISTS cover_photo TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_views INTEGER NOT NULL DEFAULT 0`
  await s`ALTER TABLE users ADD COLUMN IF NOT EXISTS post_impressions INTEGER NOT NULL DEFAULT 0`
  await s`ALTER TABLE posts ADD COLUMN IF NOT EXISTS content TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE posts ADD COLUMN IF NOT EXISTS image TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE posts ADD COLUMN IF NOT EXISTS video TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE posts ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS company TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS workplace_type TEXT NOT NULL DEFAULT 'On-site'`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS employment_type TEXT NOT NULL DEFAULT 'Full-time'`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS salary TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS requirements TEXT NOT NULL DEFAULT '[]'`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS skills TEXT NOT NULL DEFAULT '[]'`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS easy_apply INTEGER NOT NULL DEFAULT 1`
  await s`ALTER TABLE jobs ADD COLUMN IF NOT EXISTS experience_level TEXT NOT NULL DEFAULT 'Mid-level'`
  await s`ALTER TABLE comments ADD COLUMN IF NOT EXISTS text TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE comments ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  await s`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS actor_id INTEGER`
  await s`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'note'`
  await s`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS message TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS link TEXT NOT NULL DEFAULT '/'`
  await s`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS read INTEGER NOT NULL DEFAULT 0`
  await s`ALTER TABLE conversations ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  await s`ALTER TABLE conversations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  await s`ALTER TABLE messages ADD COLUMN IF NOT EXISTS text TEXT NOT NULL DEFAULT ''`
  await s`ALTER TABLE messages ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  await s`ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Submitted'`

  // Stable keys let the demo seed be re-run without ever duplicating content
  // or touching records created by users.
  for (const table of ['posts', 'jobs', 'comments', 'notifications', 'conversations', 'messages', 'experiences', 'educations', 'projects', 'certifications', 'companies']) {
    await s.unsafe(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS demo_key TEXT`)
    await s.unsafe(`CREATE UNIQUE INDEX IF NOT EXISTS idx_${table}_demo_key ON ${table}(demo_key)`)
  }
  await s`CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id)`
  await s`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id)`
  await s`CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id)`

  await seedDemoData(s)
  await localizeDemoAssets(s)
}

// Older databases were seeded with third-party image URLs. Repoint only those
// known demo URLs at the bundled local assets; user uploads are left untouched.
async function localizeDemoAssets(s) {
  const slug = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'default'

  for (const row of await s`SELECT id, avatar, cover_photo FROM users`) {
    const avatarMatch = String(row.avatar || '').match(/i\.pravatar\.cc\/200\?img=(\d+)/i)
    const coverMatch = String(row.cover_photo || '').match(/picsum\.photos\/seed\/cover(company-\d+|\d+)/i)
    const avatar = avatarMatch ? `/assets/avatars/avatar-${avatarMatch[1]}.svg` : null
    const cover = coverMatch ? `/assets/covers/cover-${coverMatch[1]}.svg` : null
    if (avatar || cover) {
      await s`UPDATE users SET avatar = COALESCE(${avatar}, avatar), cover_photo = COALESCE(${cover}, cover_photo) WHERE id = ${row.id}`
    }
  }

  for (const row of await s`SELECT id, name, logo, cover_photo FROM companies`) {
    const coverMatch = String(row.cover_photo || '').match(/picsum\.photos\/seed\/cover(company-\d+|\d+)/i)
    const hasExternalLogo = /logo\.clearbit\.com|ui-avatars\.com/i.test(String(row.logo || ''))
    const cover = coverMatch ? `/assets/covers/cover-${coverMatch[1]}.svg` : null
    const logo = hasExternalLogo ? `/assets/logos/${slug(row.name)}.svg` : null
    if (cover || logo) {
      await s`UPDATE companies SET logo = COALESCE(${logo}, logo), cover_photo = COALESCE(${cover}, cover_photo) WHERE id = ${row.id}`
    }
  }

  for (const row of await s`SELECT id, demo_key, image FROM posts WHERE demo_key LIKE 'demo-post-%'`) {
    const match = String(row.demo_key || '').match(/demo-post-(\d+)/)
    const isExternal = /^https?:\/\//i.test(String(row.image || ''))
    if (match && isExternal) {
      await s`UPDATE posts SET image = ${`/assets/posts/post-${match[1]}.svg`} WHERE id = ${row.id}`
    }
  }
}

// Idempotent demo seeding. It runs on every successful initialization but only
// inserts records that are missing. Existing user-created data is never deleted
// or modified, and pre-existing tables with users but no posts are repaired.
async function seedDemoData(s) {
  // All demo imagery is stored locally so the demo never depends on a third-party
  // image host. regenerate with: node scripts/generate-local-assets.mjs
  const avatar = (n) => `/assets/avatars/avatar-${n}.svg`;
  const cover = (n) => `/assets/covers/cover-${n}.svg`;
  const users = [
    { email:'alex@example.com', name:'Alex Morgan', headline:'Senior Product Designer at CloudScale | Design Systems', bio:'Designing human-centered products. Passionate about design systems, accessibility, and turning complex problems into simple experiences.', location:'San Francisco Bay Area', avatar:avatar(47), cover:cover(1) },
    { email:'priya@example.com', name:'Priya Sharma', headline:'Software Engineer at NovaTech | React & Node.js', bio:'Full-stack engineer who loves React, Node.js, and building products people actually use. Speaker and mentor.', location:'Bengaluru, India', avatar:avatar(32), cover:cover(2) },
    { email:'daniel@example.com', name:'Daniel Kim', headline:'Technical Recruiter at Horizon Labs | Hiring Builders', bio:'Connecting great people with great teams. Always hiring for product and engineering roles.', location:'Austin, Texas', avatar:avatar(12), cover:cover(3) },
    { email:'sarah@example.com', name:'Sarah Chen', headline:'Product Manager at Stripe | Fintech & Platforms', bio:'PM focused on building trusted financial products. Former engineer. I write about product thinking and leadership.', location:'New York, NY', avatar:avatar(5), cover:cover(4) },
    { email:'marcus@example.com', name:'Marcus Johnson', headline:'Engineering Manager at Microsoft | Cloud & AI', bio:'Leading teams that ship reliable cloud services. Interested in developer experience and mentoring.', location:'Seattle, WA', avatar:avatar(53), cover:cover(5) },
    { email:'emily@example.com', name:'Emily Rodriguez', headline:'Data Scientist at Spotify | ML & Personalization', bio:'Turning data into delightful user experiences. Python, ML, and a love for music.', location:'London, UK', avatar:avatar(16), cover:cover(6) },
    { email:'james@example.com', name:'James Okafor', headline:'DevOps Engineer at AWS | Kubernetes & Platform', bio:'Automating all the things. Cloud infrastructure, CI/CD, and reliability engineering.', location:'Toronto, Canada', avatar:avatar(68), cover:cover(7) },
    { email:'lina@example.com', name:'Lina Park', headline:'Marketing Lead at Figma | Brand & Growth', bio:'Building brands people love. Storytelling, community, and creative campaigns.', location:'Los Angeles, CA', avatar:avatar(48), cover:cover(8) },
    { email:'noah@example.com', name:'Noah Williams', headline:'Frontend Engineer at Vercel | Performance & DX', bio:'Obsessed with fast web experiences. Next.js, React, and edge computing.', location:'San Francisco, CA', avatar:avatar(13), cover:cover(9) },
    { email:'olivia@example.com', name:'Olivia Brown', headline:'UX Researcher at Airbnb | Human-Centered Design', bio:'Researching how people travel, work, and connect. Turning insights into better products.', location:'Portland, OR', avatar:avatar(49), cover:cover(10) },
    { email:'ethan@example.com', name:'Ethan Patel', headline:'Cybersecurity Analyst at CrowdStrike | Cloud Security', bio:'Keeping systems safe. Threat modeling, incident response, and security awareness.', location:'Washington, DC', avatar:avatar(22), cover:cover(11) },
    { email:'mia@example.com', name:'Mia Thompson', headline:'HR Business Partner at Shopify | People & Culture', bio:'Helping teams grow with empathy and clarity. Hiring, culture, and leadership development.', location:'Chicago, IL', avatar:avatar(24), cover:cover(12) },
    { email:'liam@example.com', name:'Liam Nguyen', headline:'Mobile Engineer at Uber | iOS & Android', bio:'Building smooth mobile experiences at scale. Swift, Kotlin, and product-minded engineering.', location:'San Jose, CA', avatar:avatar(33), cover:cover(13) },
    { email:'ava@example.com', name:'Ava Martinez', headline:'Content Strategist at HubSpot | B2B Growth', bio:'Creating content that educates and converts. SEO, storytelling, and audience-first strategy.', location:'Boston, MA', avatar:avatar(45), cover:cover(14) },
    { email:'ben@example.com', name:'Benjamin Carter', headline:'Solutions Architect at Google Cloud | Enterprise', bio:'Helping companies modernize with cloud. Architecture, data, and AI.', location:'Atlanta, GA', avatar:avatar(51), cover:cover(15) },
    { email:'sophia@example.com', name:'Sophia Lee', headline:'QA Lead at Atlassian | Quality Engineering', bio:'Quality is a team sport. Test automation, CI, and building confidence in releases.', location:'Sydney, Australia', avatar:avatar(29), cover:cover(16) },
    { email:'lucas@example.com', name:'Lucas Silva', headline:'Data Engineer at Netflix | Streaming Data', bio:'Building data pipelines that power great recommendations. Spark, SQL, and Python.', location:'Los Angeles, CA', avatar:avatar(57), cover:cover(17) },
    { email:'zoe@example.com', name:'Zoe Wilson', headline:'Founder at BrightPath | Career Coaching', bio:'Helping professionals find meaningful work. Coaching, workshops, and community.', location:'Denver, CO', avatar:avatar(44), cover:cover(18) },
    { email:'ryan@example.com', name:'Ryan Gupta', headline:'AI Product Engineer at OpenAI-aligned Startup | LLM Apps', bio:'Building practical AI products. Prompting, evals, and user-first AI UX.', location:'New York, NY', avatar:avatar(59), cover:cover(19) },
    { email:'hannah@example.com', name:'Hannah Davis', headline:'Operations Manager at Notion | Systems & Scale', bio:'Turning chaos into clear systems. Ops, documentation, and cross-functional execution.', location:'Dublin, Ireland', avatar:avatar(43), cover:cover(20) },
  ];

  const ids = {};
  for (let i = 0; i < users.length; i++) {
    const u = users[i]
    await s`INSERT INTO users (email,name,headline,bio,location,avatar,cover_photo,profile_views,post_impressions)
      SELECT ${u.email}, ${u.name}, ${u.headline}, ${u.bio}, ${u.location}, ${u.avatar}, ${u.cover}, ${120 + (i * 37) % 1400}, ${800 + (i * 613) % 9000}
      WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = ${u.email})
      ON CONFLICT (email) DO NOTHING`
    const row = (await s`SELECT id FROM users WHERE email = ${u.email} ORDER BY id LIMIT 1`)[0]
    ids[u.email] = row.id
  }
  const U = (e) => ids[e];
  const A=U('alex@example.com'), P=U('priya@example.com'), D=U('daniel@example.com'), S=U('sarah@example.com'), M=U('marcus@example.com'), E=U('emily@example.com'), J=U('james@example.com'), L=U('lina@example.com');
  const N=U('noah@example.com'), O=U('olivia@example.com'), ET=U('ethan@example.com'), MI=U('mia@example.com'), LI=U('liam@example.com'), AV=U('ava@example.com'), BE=U('ben@example.com'), SO=U('sophia@example.com'), LU=U('lucas@example.com'), Z=U('zoe@example.com'), RY=U('ryan@example.com'), H=U('hannah@example.com');
  const all = [A,P,D,S,M,E,J,L,N,O,ET,MI,LI,AV,BE,SO,LU,Z,RY,H];

  const companyData = [
    ['Horizon Labs','Staffing & Recruiting','Horizon Labs connects exceptional product and engineering talent with ambitious teams. We help people find meaningful work and help teams build cultures where great work happens.','Austin, Texas','https://horizonlabs.example','2015','201-500','horizon-labs'],
    ['Stripe','Financial Technology','Stripe builds economic infrastructure for the internet. Businesses of every size use our platform to accept payments, grow revenue, and launch new business models.','South San Francisco, CA','https://stripe.com','2010','5,001-10,000','stripe'],
    ['Microsoft','Enterprise Software','Microsoft develops software, cloud services, and devices that help people and organizations achieve more. Our teams build reliable platforms used around the world.','Redmond, WA','https://microsoft.com','1975','10,000+','microsoft'],
    ['Spotify','Music & Streaming','Spotify connects millions of listeners with creators and ideas. We use data, design, and engineering to make discovery feel personal and effortless.','Stockholm, Sweden','https://spotify.com','2006','5,001-10,000','spotify'],
    ['AWS','Cloud Computing','Amazon Web Services offers a broad set of cloud computing services that help organizations scale, innovate, and operate reliably.','Seattle, WA','https://aws.amazon.com','2006','10,000+','aws'],
    ['Vercel','Developer Tools','Vercel gives developers the frameworks, workflows, and infrastructure to build a faster, more personalized web. We care deeply about performance and developer experience.','San Francisco, CA','https://vercel.com','2015','201-500','vercel'],
    ['Figma','Design Software','Figma is a collaborative design platform where teams build better products together. We make design accessible, collaborative, and part of every product conversation.','San Francisco, CA','https://figma.com','2012','1,001-5,000','figma'],
    ['Google Cloud','Cloud & AI','Google Cloud helps organizations modernize with data, AI, and open cloud infrastructure. Our teams work on problems that span search, analytics, and applied machine learning.','Mountain View, CA','https://cloud.google.com','2008','10,000+','google-cloud'],
    ['Atlassian','Collaboration Software','Atlassian builds tools that help teams organize, discuss, and complete work. We believe in transparent, asynchronous collaboration and empowered teams.','Sydney, Australia','https://atlassian.com','2002','5,001-10,000','atlassian'],
    ['Uber','Mobility & Delivery','Uber uses technology to move people and things around the world. Our product teams focus on reliable, delightful experiences at global scale.','San Francisco, CA','https://uber.com','2009','10,000+','uber'],
    ['Lumina AI','Applied AI','Lumina AI builds practical AI products that help teams turn information into clear action. We pair strong product thinking with rigorous evaluation and responsible UX.','New York, NY','https://luminaai.example','2021','51-200','lumina-ai'],
    ['Shopify','Commerce Platform','Shopify gives entrepreneurs the tools to start, grow, and scale commerce. Our teams build reliable infrastructure and elegant products for millions of merchants.','Ottawa, Canada','https://shopify.com','2006','5,001-10,000','shopify'],
    ['HubSpot','Marketing & CRM','HubSpot helps growing companies attract customers, close deals, and delight teams. We build an integrated CRM platform with a strong focus on education and content.','Cambridge, MA','https://hubspot.com','2006','5,001-10,000','hubspot'],
    ['Netflix','Entertainment & Streaming','Netflix brings stories to life for audiences around the world. Our engineering teams build streaming, data, and recommendation systems that work at global scale.','Los Gatos, CA','https://netflix.com','1997','10,000+','netflix'],
  ]
  for (let i = 0; i < companyData.length; i++) {
    const c = companyData[i]
    const key = `demo-company-${String(i + 1).padStart(2, '0')}`
    await s`INSERT INTO companies (name,industry,description,headquarters,website,founded,company_size,logo,cover_photo,demo_key)
      SELECT ${c[0]},${c[1]},${c[2]},${c[3]},${c[4]},${c[5]},${c[6]},${`/assets/logos/${c[7]}.svg`},${cover(`company-${i + 1}`)},${key}
      WHERE NOT EXISTS (SELECT 1 FROM companies WHERE name=${c[0]})
      ON CONFLICT (demo_key) DO NOTHING`
  }
  for (const [uid, companyName] of [[P,'Horizon Labs'],[S,'Stripe'],[A,'Figma'],[E,'Netflix'],[N,'Vercel'],[RY,'Lumina AI']]) {
    const company = (await s`SELECT id FROM companies WHERE name=${companyName} ORDER BY id LIMIT 1`)[0]
    if (company) await s`INSERT INTO company_follows (user_id,company_id) SELECT ${uid},${company.id}
      WHERE NOT EXISTS (SELECT 1 FROM company_follows WHERE user_id=${uid} AND company_id=${company.id})
      ON CONFLICT (user_id, company_id) DO NOTHING`
  }

  const exps = [
    [A,'Senior Product Designer','CloudScale','2022','Present','San Francisco, CA','Leading design for the core platform and design system.'],
    [A,'Product Designer','BrightApps','2019','2022','San Francisco, CA','Shipped mobile and web experiences used by 2M+ users.'],
    [P,'Software Engineer','NovaTech','2023','Present','Bengaluru, India','Building scalable web applications with React and Node.js.'],
    [P,'Frontend Developer','PixelCraft','2021','2023','Bengaluru, India','Built accessible UI components and dashboards.'],
    [D,'Technical Recruiter','Horizon Labs','2021','Present','Austin, Texas','Hiring engineers and designers for high-growth teams.'],
    [S,'Product Manager','Stripe','2022','Present','New York, NY','Driving platform product strategy and roadmap.'],
    [M,'Engineering Manager','Microsoft','2020','Present','Seattle, WA','Leading a cloud services team of 12 engineers.'],
    [E,'Data Scientist','Spotify','2021','Present','London, UK','Personalization models and experimentation.'],
    [J,'DevOps Engineer','AWS','2022','Present','Toronto, Canada','Kubernetes platforms and CI/CD reliability.'],
    [L,'Marketing Lead','Figma','2020','Present','Los Angeles, CA','Global brand and product launch campaigns.'],
    [N,'Frontend Engineer','Vercel','2022','Present','San Francisco, CA','Improving web performance and developer experience.'],
    [O,'UX Researcher','Airbnb','2021','Present','Portland, OR','Leading generative and evaluative research studies.'],
    [ET,'Cybersecurity Analyst','CrowdStrike','2023','Present','Washington, DC','Monitoring threats and improving cloud security posture.'],
    [MI,'HR Business Partner','Shopify','2020','Present','Chicago, IL','Partnering with leaders on hiring and culture.'],
    [LI,'Mobile Engineer','Uber','2022','Present','San Jose, CA','Building reliable rider-facing mobile features.'],
    [AV,'Content Strategist','HubSpot','2021','Present','Boston, MA','Leading editorial strategy for B2B growth.'],
    [BE,'Solutions Architect','Google Cloud','2019','Present','Atlanta, GA','Designing cloud solutions for enterprise customers.'],
    [SO,'QA Lead','Atlassian','2020','Present','Sydney, Australia','Leading quality strategy across product teams.'],
    [LU,'Data Engineer','Netflix','2021','Present','Los Angeles, CA','Building streaming data pipelines at scale.'],
    [Z,'Founder','BrightPath','2019','Present','Denver, CO','Career coaching and professional development programs.'],
    [RY,'AI Product Engineer','Lumina AI','2023','Present','New York, NY','Shipping LLM-powered product features.'],
    [H,'Operations Manager','Notion','2022','Present','Dublin, Ireland','Scaling operations and internal systems.'],
  ]
  for (let i = 0; i < exps.length; i++) {
    const e = exps[i]
    const key = `demo-experience-${String(i + 1).padStart(2, '0')}`
    await s`INSERT INTO experiences (user_id,title,company,start_date,end_date,location,description,demo_key)
      SELECT ${e[0]},${e[1]},${e[2]},${e[3]},${e[4]},${e[5]},${e[6]},${key}
      WHERE NOT EXISTS (SELECT 1 FROM experiences WHERE user_id=${e[0]} AND title=${e[1]} AND company=${e[2]})
      ON CONFLICT (demo_key) DO NOTHING`
  }

  const edus = [
    [A,'Parsons School of Design','BFA','Design & Technology','2014','2018'],
    [P,'IIT Hyderabad','B.Tech','Computer Science','2018','2022'],
    [S,'Stanford University','MBA','Business','2018','2020'],
    [M,'University of Washington','B.S.','Computer Science','2010','2014'],
    [E,'University of Oxford','MSc','Data Science','2018','2019'],
    [J,'University of Toronto','B.Eng','Software Engineering','2015','2019'],
    [L,'UCLA','B.A.','Communications','2012','2016'],
    [D,'University of Texas','B.A.','Psychology','2014','2018'],
    [N,'UC Berkeley','B.S.','Computer Science','2016','2020'],
    [O,'Carnegie Mellon University','MS','HCI','2017','2019'],
    [ET,'Georgia Tech','B.S.','Cybersecurity','2018','2022'],
    [MI,'Northwestern University','M.S.','Human Resources','2015','2017'],
    [LI,'San Jose State University','B.S.','Software Engineering','2017','2021'],
    [AV,'Boston University','B.A.','Marketing','2014','2018'],
    [BE,'Georgia Tech','M.S.','Computer Science','2012','2014'],
    [SO,'University of Sydney','B.S.','Information Technology','2013','2017'],
    [LU,'USP','B.S.','Computer Engineering','2014','2018'],
    [Z,'University of Colorado','B.A.','Psychology','2010','2014'],
    [RY,'Columbia University','B.S.','Computer Science','2016','2020'],
    [H,'Trinity College Dublin','B.A.','Business','2013','2017'],
  ]
  for (let i = 0; i < edus.length; i++) {
    const e = edus[i]
    const key = `demo-education-${String(i + 1).padStart(2, '0')}`
    await s`INSERT INTO educations (user_id,school,degree,field,start_year,end_year,demo_key)
      SELECT ${e[0]},${e[1]},${e[2]},${e[3]},${e[4]},${e[5]},${key}
      WHERE NOT EXISTS (SELECT 1 FROM educations WHERE user_id=${e[0]} AND school=${e[1]})
      ON CONFLICT (demo_key) DO NOTHING`
  }

  const skillMap = {
    [A]: ['UI/UX Design','Figma','Design Systems','Prototyping','Accessibility'],
    [P]: ['React','Node.js','TypeScript','PostgreSQL','REST APIs'],
    [S]: ['Product Strategy','Roadmapping','User Research','Agile','Stakeholder Management'],
    [M]: ['Leadership','Cloud Architecture','Distributed Systems','C#','Mentoring'],
    [E]: ['Python','Machine Learning','SQL','Experimentation','Data Visualization'],
    [J]: ['Kubernetes','AWS','Terraform','CI/CD','Linux'],
    [L]: ['Brand Strategy','Content Marketing','Go-to-Market','Copywriting','Analytics'],
    [D]: ['Technical Recruiting','Sourcing','Interviewing','Employer Branding','Negotiation'],
    [N]: ['Next.js','Performance','React','Edge Functions','TypeScript'],
    [O]: ['User Research','Usability Testing','Synthesis','Journey Mapping','Figma'],
    [ET]: ['Security Operations','Threat Modeling','SIEM','Cloud Security','Incident Response'],
    [MI]: ['People Operations','Talent Development','Hiring','Coaching','Culture'],
    [LI]: ['Swift','Kotlin','React Native','Mobile Architecture','Testing'],
    [AV]: ['SEO','Content Strategy','Copywriting','Analytics','Email Marketing'],
    [BE]: ['Solution Architecture','GCP','Data Engineering','APIs','AI'],
    [SO]: ['Test Automation','Quality Strategy','Playwright','CI/CD','Agile'],
    [LU]: ['Data Pipelines','Spark','Python','SQL','Kafka'],
    [Z]: ['Career Coaching','Public Speaking','Workshops','Leadership','Networking'],
    [RY]: ['LLMs','Prompt Engineering','TypeScript','Product Thinking','APIs'],
    [H]: ['Operations','Process Design','Documentation','Project Management','Notion'],
  }
  for (const [uid, arr] of Object.entries(skillMap)) for (const sk of arr) await s`INSERT INTO skills (user_id,name)
    SELECT ${Number(uid)}, ${sk} WHERE NOT EXISTS (SELECT 1 FROM skills WHERE user_id=${Number(uid)} AND name=${sk})
    ON CONFLICT DO NOTHING`

  const projects = [
    [A,'Design System 2.0','A scalable component library adopted across 6 product teams.','https://example.com'],
    [P,'Open Source Dashboard','A real-time analytics dashboard built with React and WebSockets.','https://example.com'],
    [E,'Music Recs Prototype','A prototype recommendation model for personalized playlists.','https://example.com'],
    [N,'Web Vitals Toolkit','A toolkit for monitoring and improving Core Web Vitals.','https://example.com'],
    [RY,'AI Meeting Notes','An LLM app that summarizes meetings into action items.','https://example.com'],
  ]
  for (let i = 0; i < projects.length; i++) {
    const p = projects[i]
    const key = `demo-project-${String(i + 1).padStart(2, '0')}`
    await s`INSERT INTO projects (user_id,title,description,link,demo_key)
      SELECT ${p[0]},${p[1]},${p[2]},${p[3]},${key}
      WHERE NOT EXISTS (SELECT 1 FROM projects WHERE user_id=${p[0]} AND title=${p[1]})
      ON CONFLICT (demo_key) DO NOTHING`
  }

  const certifications = [
    [A,'Google UX Design Professional Certificate','Google','2023','GC-UX-4821','https://example.com/certificate'],
    [A,'Design Systems Foundations','Interaction Design Foundation','2022','DSF-7710',''],
    [P,'Meta Front-End Developer Certificate','Meta','2024','MFE-2284','https://example.com/certificate'],
    [E,'Machine Learning Specialization','Stanford Online','2023','MLS-1199',''],
    [J,'Certified Kubernetes Administrator','CNCF','2024','CKA-8820','https://example.com/certificate'],
    [ET,'CompTIA Security+','CompTIA','2023','SEC-4417',''],
  ]
  for (let i = 0; i < certifications.length; i++) {
    const c = certifications[i]
    const key = `demo-certification-${String(i + 1).padStart(2, '0')}`
    await s`INSERT INTO certifications (user_id,name,issuer,issued_date,credential_id,link,demo_key)
      SELECT ${c[0]},${c[1]},${c[2]},${c[3]},${c[4]},${c[5]},${key}
      WHERE NOT EXISTS (SELECT 1 FROM certifications WHERE user_id=${c[0]} AND name=${c[1]})
      ON CONFLICT (demo_key) DO NOTHING`
  }

  const pairs = [[A,P],[A,S],[A,M],[A,N],[A,D],[A,L],[P,D],[P,S],[P,E],[P,N],[P,RY],[S,M],[S,L],[S,AV],[M,J],[M,BE],[E,L],[E,LU],[E,RY],[J,M],[J,ET],[J,BE],[L,S],[L,AV],[N,RY],[O,A],[O,S],[MI,D],[MI,Z],[LI,N],[BE,RY],[SO,J],[LU,E],[Z,MI],[H,S],[H,MI]];
  for (const [x,y] of pairs) {
    const a = Math.min(x,y), b = Math.max(x,y)
    await s`INSERT INTO connections (user_a,user_b) SELECT ${a},${b}
      WHERE NOT EXISTS (SELECT 1 FROM connections WHERE user_a=${a} AND user_b=${b})
      ON CONFLICT (user_a, user_b) DO NOTHING`
  }

  for (const [follower, following] of [[P,A],[S,A],[D,A],[N,A],[A,P],[M,P],[E,S],[J,M],[L,A],[RY,P],[O,A],[MI,Z],[Z,A],[BE,M],[LU,E],[AV,L]]) {
    await s`INSERT INTO follows (follower_id,following_id) SELECT ${follower},${following}
      WHERE NOT EXISTS (SELECT 1 FROM follows WHERE follower_id=${follower} AND following_id=${following})
      ON CONFLICT (follower_id, following_id) DO NOTHING`
  }

  const postData = [
    [A,'Excited to share that our team just launched a refreshed design system!\n\nConsistency, accessibility, and speed were our north stars. Huge thanks to everyone who contributed across product and engineering. #designsystems #ux','/assets/posts/post-01.svg', 90],
    [P,'Just shipped a new feature end-to-end: React frontend, Node API, and Postgres.\n\nNothing beats the feeling of seeing real users benefit from something you built. #webdev #react','/assets/posts/post-02.svg', 300],
    [D,'We are hiring! Horizon Labs is looking for frontend engineers and product designers.\n\nIf you love building meaningful products, drop a comment or DM me. #hiring #jobs','/assets/posts/post-03.svg', 1440],
    [S,'Hot take: the best product specs are the ones that make engineers ask fewer questions, not more.\n\nClarity > length. Always. #productmanagement', '', 180],
    [M,'Proud of my team for hitting 99.99% uptime this quarter. Reliability is a feature — and it takes real craft. #engineering #leadership','/assets/posts/post-05.svg', 420],
    [E,'I published a short write-up on how we evaluate recommendation models without hurting user trust.\n\nResponsible ML is not a nice-to-have — it is the product. #machinelearning #ai','', 720],
    [J,'Automated our deployment pipeline this week. What used to take 45 minutes now takes 6.\n\nInvest in developer experience. It pays back every single day. #devops #kubernetes','/assets/posts/post-07.svg', 260],
    [L,'Just wrapped a product launch campaign with an incredible cross-functional team.\n\nThe best marketing tells a true story — and this one was worth telling. #marketing #brand','/assets/posts/post-08.svg', 540],
    [A,'Accessibility tip: color contrast is the floor, not the ceiling.\n\nDesign for real humans in real environments — bright sun, low vision, tired eyes. #a11y #design','', 60],
    [P,'My favorite debugging trick: explain the bug out loud. Half the time you solve it before you finish the sentence.\n\nThe other half? It was a missing await. #javascript #coding','', 30],
    [S,'Roadmaps should be direction, not fiction.\n\nThe moment a roadmap becomes a promise no one can change, you stop learning. #product','', 1100],
    [M,'Mentoring junior engineers is the highest-leverage thing I do each week.\n\nIf you are senior: make time for it. Someone once made time for you. #mentorship #careers','/assets/posts/post-12.svg', 960],
    [E,'SQL is still the most underrated superpower in data.\n\nFancy models are great, but a solid query answers most real business questions. #data #sql','', 800],
    [D,'A quick hiring tip: the best candidates are evaluating you too.\n\nBe clear, be kind, and respect their time. It matters more than you think. #recruiting','', 360],
    [J,'Kubernetes tip: set resource requests AND limits. Your future on-call self will thank you. #sre #cloud','', 150],
    [L,'Creativity loves constraints. Some of our best campaigns came from the tightest briefs. #creativity #marketing','/assets/posts/post-16.svg', 200],
    [N,'Web performance is product quality.\n\nWe cut LCP by 35% this month by fixing image loading and reducing JS. Users feel the difference. #webperf #frontend','/assets/posts/post-17.svg', 75],
    [O,'The best user interview question I learned: “Tell me about the last time you…”\n\nReal stories beat hypothetical opinions every time. #uxresearch','', 500],
    [ET,'Security reminder: MFA blocks a huge share of account takeover attempts.\n\nTurn it on everywhere you can. Simple step, big impact. #cybersecurity','/assets/posts/post-19.svg', 640],
    [MI,'A strong onboarding plan is a retention strategy.\n\nThe first 30 days shape how people see your culture. #hr #peopleops','', 1300],
    [LI,'Mobile lesson: small performance wins add up.\n\nWe shaved 400ms off app start time and saw engagement move. #mobile #ios #android','/assets/posts/post-21.svg', 210],
    [AV,'Content that works: answer one real question clearly.\n\nNot ten questions vaguely. #contentmarketing #seo','', 460],
    [BE,'Cloud migrations succeed when teams align on ownership early.\n\nTechnology is the easy part. Operating model is the real work. #cloud #architecture','/assets/posts/post-23.svg', 860],
    [SO,'A flaky test is worse than no test.\n\nIt trains teams to ignore failures. Fix it or delete it. #qa #testing','', 390],
    [LU,'Data pipelines should be boring.\n\nBoring means reliable, observable, and easy to debug. #dataengineering','/assets/posts/post-25.svg', 610],
    [Z,'Career advice: don’t just collect skills — collect proof.\n\nProjects, writing, talks, and real outcomes tell your story. #career #growth','', 240],
    [RY,'We added an AI feature this week, but the real win was the eval suite.\n\nIf you can’t measure quality, you can’t ship confidently. #ai #llm #product','/assets/posts/post-27.svg', 50],
    [H,'Great operations is invisible when it works.\n\nClear docs, clear owners, clear handoffs. #operations','', 760],
    [A,'Design critique tip: critique the work, not the person.\n\nAsk ‘what problem are we solving?’ before ‘do I like it?’ #designculture','', 1200],
    [P,'Learning in public has been the best career accelerator for me.\n\nShare what you build. Share what broke. People relate to both. #learninginpublic','/assets/posts/post-30.svg', 330],
    [N,'Article: How we think about frontend performance budgets\n\nA performance budget is a product decision. Decide what ‘fast enough’ means, then protect it in CI and code review. Your users don’t care why the page is slow — they just leave. #webperf','/assets/posts/post-31.svg', 1550],
    [S,'Article: Writing product specs that teams actually use\n\nA good spec answers: what problem, for whom, why now, what success looks like, and what we are NOT doing. Keep it short. Link to details. Invite questions early. #productmanagement','', 1700],
    [RY,'Quick demo: AI meeting notes in action.\n\n40 seconds, no slides — feedback welcome. #ai #product #demo','/assets/posts/post-33.svg', 40],
  ];
  const postIds = [];
  for (let i = 0; i < postData.length; i++) {
    const p = postData[i]
    const key = `demo-post-${String(i + 1).padStart(2, '0')}`
    await s`INSERT INTO posts (author_id,content,image,created_at,demo_key)
      SELECT ${p[0]}, ${p[1]}, ${p[2]}, NOW() - (${p[3]} * INTERVAL '1 minute'), ${key}
      WHERE NOT EXISTS (SELECT 1 FROM posts WHERE demo_key = ${key})
      ON CONFLICT (demo_key) DO NOTHING`
    const row = (await s`SELECT id FROM posts WHERE demo_key = ${key} ORDER BY id LIMIT 1`)[0]
    postIds.push(row.id)
  }

  const reactionTypes = ['like','celebrate','support','insightful','funny'];
  for (let i=0;i<postIds.length;i++){
    const count = 4 + (i % 7);
    for (let k=0;k<count;k++){
      const uid = all[(i + k*2) % all.length];
      const type = reactionTypes[(i + k) % reactionTypes.length];
      await s`INSERT INTO post_reactions (post_id,user_id,type) SELECT ${postIds[i]},${uid},${type}
        WHERE NOT EXISTS (SELECT 1 FROM post_reactions WHERE post_id=${postIds[i]} AND user_id=${uid})
        ON CONFLICT (post_id, user_id) DO NOTHING`;
      await s`INSERT INTO post_likes (post_id,user_id) SELECT ${postIds[i]},${uid}
        WHERE NOT EXISTS (SELECT 1 FROM post_likes WHERE post_id=${postIds[i]} AND user_id=${uid})
        ON CONFLICT (post_id, user_id) DO NOTHING`;
    }
  }

  const comments = [
    [postIds[0],P,'Love this! The accessibility focus is awesome.'],
    [postIds[0],S,'Design systems pay off so much over time. Congrats!'],
    [postIds[0],O,'The consistency point is huge for usability.'],
    [postIds[1],A,'Clean work. Shipping end-to-end is the best feeling.'],
    [postIds[1],M,'Love seeing full-stack ownership like this.'],
    [postIds[2],P,'Commenting for reach — great team!'],
    [postIds[2],MI,'Great opportunity. Sharing with my network.'],
    [postIds[4],J,'99.99% is no joke. Well done!'],
    [postIds[4],BE,'Reliability work deserves way more celebration.'],
    [postIds[6],M,'That is a massive DX win.'],
    [postIds[6],SO,'Faster pipelines help quality too.'],
    [postIds[9],D,'I felt this. The missing await gets me every time.'],
    [postIds[11],A,'Could not agree more. Mentoring compounds.'],
    [postIds[16],P,'35% LCP improvement is impressive.'],
    [postIds[18],J,'MFA is such an easy win.'],
    [postIds[22],J,'Ownership alignment saves months later.'],
    [postIds[26],P,'Evals are the real foundation for AI features.'],
    [postIds[29],N,'Learning in public helped me too.'],
  ];
  for (let i = 0; i < comments.length; i++) {
    const c = comments[i]
    const key = `demo-comment-${String(i + 1).padStart(2, '0')}`
    await s`INSERT INTO comments (post_id,author_id,text,demo_key)
      SELECT ${c[0]},${c[1]},${c[2]},${key}
      WHERE NOT EXISTS (SELECT 1 FROM comments WHERE demo_key = ${key})
      ON CONFLICT (demo_key) DO NOTHING`
  }

  const jobs = [
    [D,'Frontend Engineer','Horizon Labs','Remote','Remote','Full-time','$120k - $160k','Build beautiful, performant user interfaces for our flagship product.','3+ years React experience\nStrong CSS/Tailwind skills\nComfortable with APIs','React,TypeScript,Tailwind CSS'],
    [D,'Product Designer','Horizon Labs','Austin, Texas','Hybrid','Full-time','$110k - $145k','Design intuitive experiences across web and mobile.','Portfolio of product work\nFigma expertise\nUser research experience','Figma,UI/UX,Prototyping'],
    [S,'Associate Product Manager','Stripe','New York, NY','Hybrid','Full-time','$130k - $160k','Work with engineering and design to ship payments features.','1-3 years product experience\nStrong analytical skills\nExcellent communication','Product,SQL,Analytics'],
    [M,'Senior Backend Engineer','Microsoft','Seattle, WA','On-site','Full-time','$160k - $210k','Build scalable cloud services powering enterprise customers.','5+ years backend experience\nDistributed systems knowledge\nC# or Java','C#,Azure,Distributed Systems'],
    [E,'Machine Learning Engineer','Spotify','London, UK','Hybrid','Full-time','$140k - $180k','Build personalization systems that help listeners discover music.','ML production experience\nPython proficiency\nExperimentation mindset','Python,ML,PyTorch'],
    [J,'Site Reliability Engineer','AWS','Toronto, Canada','Remote','Full-time','$140k - $185k','Improve reliability and observability for cloud platforms.','Kubernetes experience\nStrong Linux fundamentals\nOn-call maturity','AWS,Kubernetes,Terraform'],
    [N,'Senior Frontend Engineer','Vercel','San Francisco, CA','Remote','Full-time','$170k - $220k','Ship fast, delightful web experiences at the edge.','Deep React/Next.js experience\nPerformance mindset\nStrong UI craft','Next.js,React,Performance'],
    [L,'Growth Marketing Manager','Figma','New York, NY','Hybrid','Full-time','$125k - $155k','Lead growth campaigns for product adoption.','B2B growth experience\nStrong analytics\nCross-functional collaboration','Marketing,Analytics,Growth'],
    [BE,'Cloud Solutions Architect','Google Cloud','Atlanta, GA','Hybrid','Full-time','$150k - $200k','Help enterprise customers design modern cloud architectures.','Cloud architecture experience\nCustomer-facing skills\nSecurity fundamentals','GCP,Architecture,Security'],
    [SO,'Senior QA Engineer','Atlassian','Sydney, Australia','Remote','Full-time','$130k - $165k','Build automation and quality practices for product teams.','Automation experience\nCI/CD familiarity\nStrong communication','Playwright,Testing,CI/CD'],
    [LI,'iOS Engineer','Uber','San Jose, CA','On-site','Full-time','$155k - $195k','Build high-quality iOS experiences used globally.','Swift expertise\nProduct sense\nTesting discipline','Swift,iOS,Mobile'],
    [RY,'AI Product Engineer','Lumina AI','New York, NY','Hybrid','Full-time','$150k - $190k','Build LLM-powered features with strong UX and evals.','TypeScript/React\nLLM app experience\nProduct thinking','LLMs,TypeScript,React'],
    [MI,'People Operations Specialist','Shopify','Chicago, IL','Remote','Full-time','$90k - $120k','Support hiring, onboarding, and employee programs.','HR operations experience\nExcellent communication\nDetail oriented','HR,Operations,People'],
    [AV,'Content Marketing Manager','HubSpot','Boston, MA','Hybrid','Full-time','$105k - $135k','Own content strategy that drives qualified growth.','Content strategy\nSEO knowledge\nEditorial leadership','SEO,Content,Marketing'],
    [LU,'Data Engineer','Netflix','Los Gatos, CA','Remote','Full-time','$170k - $230k','Build reliable data pipelines for streaming analytics.','Spark/SQL/Python\nData modeling\nProduction systems','Spark,SQL,Python'],
  ];
  for (let i = 0; i < jobs.length; i++) {
    const j = jobs[i]
    const key = `demo-job-${String(i + 1).padStart(2, '0')}`
    await s`INSERT INTO jobs (posted_by,title,company,location,workplace_type,employment_type,salary,description,requirements,skills,demo_key)
      SELECT ${j[0]},${j[1]},${j[2]},${j[3]},${j[4]},${j[5]},${j[6]},${j[7]},${JSON.stringify(j[8].split('\n'))},${JSON.stringify(j[9].split(','))},${key}
      WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE demo_key = ${key})
      ON CONFLICT (demo_key) DO NOTHING`
  }

  // notifications (stable keys prevent duplicates on re-runs)
  const notes = [
    [A, P, 'like', 'Priya Sharma reacted to your post.', '/'],
    [A, P, 'comment', 'Priya Sharma commented on your post.', '/'],
    [A, D, 'connection_accepted', 'Daniel Kim accepted your connection request.', '/network'],
    [A, S, 'like', 'Sarah Chen celebrated your post.', '/'],
    [A, MI, 'connection_request', 'Mia Thompson sent you a connection request.', '/network'],
    [A, RY, 'message', 'Ryan Gupta sent you a message.', '/messaging'],
    [A, N, 'share', 'Noah Williams shared your post with their network.', '/'],
    [A, O, 'follow', 'Olivia Brown started following you.', '/profile/1'],
    [P, E, 'endorsement', 'Emily Rodriguez endorsed you for React.', '/profile/2'],
  ]
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i]
    const key = `demo-notification-${String(i + 1).padStart(2, '0')}`
    await s`INSERT INTO notifications (user_id,actor_id,type,message,link,demo_key)
      SELECT ${n[0]},${n[1]},${n[2]},${n[3]},${n[4]},${key}
      WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE demo_key = ${key})
      ON CONFLICT (demo_key) DO NOTHING`
  }

  const ensureConversation = async (key) => {
    const inserted = (await s`INSERT INTO conversations (demo_key) VALUES (${key})
      ON CONFLICT (demo_key) DO NOTHING RETURNING id`)[0]
    if (inserted) return { id: inserted.id, created: true }
    const found = (await s`SELECT id FROM conversations WHERE demo_key = ${key} ORDER BY id LIMIT 1`)[0]
    return { id: found.id, created: false }
  }
  const insertDemoMessage = async (key, conversationId, senderId, text, minutesAgo) => {
    await s`INSERT INTO messages (conversation_id,sender_id,text,created_at,demo_key)
      SELECT ${conversationId},${senderId},${text},NOW() - (${minutesAgo} * INTERVAL '1 minute'),${key}
      WHERE NOT EXISTS (SELECT 1 FROM messages WHERE demo_key = ${key})
      ON CONFLICT (demo_key) DO NOTHING`
  }

  const c1 = await ensureConversation('demo-conversation-01')
  await s`INSERT INTO conversation_participants (conversation_id,user_id,last_read_at) VALUES (${c1.id},${A},NOW()),(${c1.id},${P},NOW() - INTERVAL '1 hour')
    ON CONFLICT (conversation_id, user_id) DO NOTHING`
  await insertDemoMessage('demo-message-01', c1.id, P, 'Hey Alex! Loved the new design system launch.', 120)
  await insertDemoMessage('demo-message-02', c1.id, A, 'Thanks Priya! Appreciate it — your dashboard work has been inspiring too.', 60)
  if (c1.created) await s`UPDATE conversations SET updated_at = NOW() - INTERVAL '1 hour' WHERE id=${c1.id}`

  const c2 = await ensureConversation('demo-conversation-02')
  await s`INSERT INTO conversation_participants (conversation_id,user_id,last_read_at) VALUES (${c2.id},${A},NOW()),(${c2.id},${D},'1970-01-01T00:00:00Z')
    ON CONFLICT (conversation_id, user_id) DO NOTHING`
  await insertDemoMessage('demo-message-03', c2.id, D, 'Hi Alex — are you open to chatting about a design role at Horizon Labs?', 180)
  if (c2.created) await s`UPDATE conversations SET updated_at = NOW() - INTERVAL '3 hours' WHERE id=${c2.id}`

  const c3 = await ensureConversation('demo-conversation-03')
  await s`INSERT INTO conversation_participants (conversation_id,user_id,last_read_at) VALUES (${c3.id},${A},'1970-01-01T00:00:00Z'),(${c3.id},${RY},NOW())
    ON CONFLICT (conversation_id, user_id) DO NOTHING`
  await insertDemoMessage('demo-message-04', c3.id, RY, 'Loved your post on design systems. Would be great to swap notes on AI UX sometime.', 30)
  if (c3.created) await s`UPDATE conversations SET updated_at = NOW() - INTERVAL '30 minutes' WHERE id=${c3.id}`

  const [userCount, postCount, jobCount] = await Promise.all([
    s`SELECT COUNT(*)::int AS c FROM users`,
    s`SELECT COUNT(*)::int AS c FROM posts`,
    s`SELECT COUNT(*)::int AS c FROM jobs`,
  ])
  console.log(`Demo data ready: ${userCount[0].c} users, ${postCount[0].c} posts, ${jobCount[0].c} jobs`)
}

export function nowIso() { return new Date().toISOString() }

export async function getUserRow(id) {
  const rows = await sql`SELECT id, name, headline, bio, location, avatar, cover_photo AS "coverPhoto", profile_views AS "profileViews", post_impressions AS "postImpressions", created_at AS "createdAt" FROM users WHERE id=${id}`
  return rows[0] || null
}

export async function getConnections(userId) {
  const rows = await sql`SELECT CASE WHEN user_a=${userId} THEN user_b ELSE user_a END AS id FROM connections WHERE user_a=${userId} OR user_b=${userId}`
  return rows.map(r => r.id)
}

export async function fullUser(row) {
  if (!row) return null
  const [exp, edu, skillRows, conn, projects, certifications, followerRows, followingRows] = await Promise.all([
    sql`SELECT id, title, company, start_date AS "startDate", end_date AS "endDate", location, description FROM experiences WHERE user_id=${row.id} ORDER BY sort_order DESC, id DESC`,
    sql`SELECT id, school, degree, field, start_year AS "startYear", end_year AS "endYear" FROM educations WHERE user_id=${row.id} ORDER BY sort_order DESC, id DESC`,
    sql`SELECT s.id, s.name, (SELECT COUNT(*)::int FROM skill_endorsements se WHERE se.skill_id=s.id) AS endorsements,
        EXISTS(SELECT 1 FROM skill_endorsements se WHERE se.skill_id=s.id AND se.user_id=${row.id}) AS "endorsedByMe"
        FROM skills s WHERE s.user_id=${row.id} ORDER BY s.id DESC`,
    getConnections(row.id),
    sql`SELECT id, title, description, link FROM projects WHERE user_id=${row.id} ORDER BY sort_order DESC, id DESC`,
    sql`SELECT id, name, issuer, issued_date AS "issuedDate", credential_id AS "credentialId", link FROM certifications WHERE user_id=${row.id} ORDER BY sort_order DESC, id DESC`,
    sql`SELECT COUNT(*)::int AS c FROM follows WHERE following_id=${row.id}`,
    sql`SELECT COUNT(*)::int AS c FROM follows WHERE follower_id=${row.id}`,
  ])
  return { ...row, connections: conn, experience: exp, education: edu, projects, certifications, followersCount: followerRows[0]?.c || 0, followingCount: followingRows[0]?.c || 0, skills: skillRows.map(s => ({ ...s, endorsedByMe: !!s.endorsedByMe })) }
}

export async function briefUser(id) { return getUserRow(id) }

export async function listUsers() {
  const users = await sql`SELECT id, name, headline, bio, location, avatar, cover_photo AS "coverPhoto", profile_views AS "profileViews", post_impressions AS "postImpressions", created_at AS "createdAt" FROM users ORDER BY id`
  const [conns, follows] = await Promise.all([
    sql`SELECT user_a, user_b FROM connections`,
    sql`SELECT follower_id, following_id FROM follows`,
  ])
  return users.map(u => ({
    ...u,
    connections: conns.filter(c => c.user_a === u.id || c.user_b === u.id).map(c => c.user_a === u.id ? c.user_b : c.user_a),
    following: follows.filter(f => f.follower_id === u.id).map(f => f.following_id),
    followersCount: follows.filter(f => f.following_id === u.id).length,
    followingCount: follows.filter(f => f.follower_id === u.id).length,
  }))
}

export async function searchUsers(query, limit = 20) {
  const q = `%${query}%`
  return await sql`SELECT id, name, headline, location, avatar, cover_photo AS "coverPhoto" FROM users
    WHERE name ILIKE ${q} OR headline ILIKE ${q} OR location ILIKE ${q} ORDER BY name LIMIT ${limit}`
}

export async function mapPost(row, viewerId) {
  const [likes, reactions, comments, saved] = await Promise.all([
    sql`SELECT user_id FROM post_likes WHERE post_id=${row.id}`,
    sql`SELECT user_id, type FROM post_reactions WHERE post_id=${row.id}`,
    sql`SELECT c.id, c.author_id AS "authorId", c.text, c.created_at AS "createdAt", u.name, u.headline, u.avatar
        FROM comments c JOIN users u ON u.id=c.author_id WHERE c.post_id=${row.id} ORDER BY c.id ASC`,
    sql`SELECT 1 FROM saved_posts WHERE post_id=${row.id} AND user_id=${viewerId} LIMIT 1`,
  ])
  const reactionRows = reactions.length ? reactions : likes.map(l => ({ user_id: l.user_id, type: 'like' }))
  const myReaction = reactionRows.find(r => String(r.user_id) === String(viewerId))
  const counts = { like: 0, celebrate: 0, support: 0, insightful: 0, funny: 0 }
  for (const r of reactionRows) { counts[r.type] = (counts[r.type] || 0) + 1 }
  return {
    id: row.id, authorId: row.authorId, content: row.content, image: row.image || '', video: row.video || '',
    createdAt: row.createdAt, updatedAt: row.updatedAt || null,
    likes: reactionRows.map(l => l.user_id), saved: saved.length > 0,
    reactionCounts: counts,
    myReaction: myReaction?.type || null,
    comments: comments.map(c => ({ id: c.id, authorId: c.authorId, text: c.text, createdAt: c.createdAt, author: { id: c.authorId, name: c.name, headline: c.headline, avatar: c.avatar || '' } })),
  }
}

export async function getPost(postId, viewerId) {
  const rows = await sql`SELECT id, author_id AS "authorId", content, image, video, created_at AS "createdAt", updated_at AS "updatedAt" FROM posts WHERE id=${postId}`
  if (!rows[0]) return null
  return mapPost(rows[0], viewerId)
}

export async function listPosts(viewerId) {
  const rows = await sql`SELECT id, author_id AS "authorId", content, image, video, created_at AS "createdAt", updated_at AS "updatedAt" FROM posts ORDER BY created_at DESC, id DESC LIMIT 100`
  return Promise.all(rows.map(r => mapPost(r, viewerId)))
}

export async function mapJob(row, viewerId) {
  const [saved, applied, applicationRow] = await Promise.all([
    sql`SELECT 1 FROM job_saves WHERE job_id=${row.id} AND user_id=${viewerId} LIMIT 1`,
    sql`SELECT 1 FROM job_applications WHERE job_id=${row.id} AND user_id=${viewerId} LIMIT 1`,
    sql`SELECT id, status, created_at AS "appliedAt" FROM job_applications WHERE job_id=${row.id} AND user_id=${viewerId} LIMIT 1`,
  ])
  const level = row.experienceLevel || (() => {
    const title = String(row.title || '').toLowerCase()
    if (/intern|associate|junior|graduate|entry/.test(title)) return 'Entry level'
    if (/staff|principal|lead|senior|director|head|architect/.test(title)) return 'Senior level'
    return 'Mid level'
  })()
  return {
    id: row.id, postedBy: row.postedBy, title: row.title, company: row.company, location: row.location,
    workplaceType: row.workplaceType, employmentType: row.employmentType, jobType: row.employmentType, type: row.employmentType,
    experienceLevel: level,
    salary: row.salary, description: row.description, requirements: safeJson(row.requirements, []), skills: safeJson(row.skills, []),
    easyApply: !!row.easyApply, createdAt: row.createdAt, saved: saved.length > 0, applied: applied.length > 0,
    application: applicationRow[0] ? { ...applicationRow[0], status: applicationRow[0].status || 'Submitted' } : null,
  }
}
export async function mapJobLegacy(row, viewerId) {
  const [saved, applied] = await Promise.all([
    sql`SELECT 1 FROM job_saves WHERE job_id=${row.id} AND user_id=${viewerId} LIMIT 1`,
    sql`SELECT 1 FROM job_applications WHERE job_id=${row.id} AND user_id=${viewerId} LIMIT 1`,
  ])
  return {
    id: row.id, postedBy: row.postedBy, title: row.title, company: row.company, location: row.location,
    workplaceType: row.workplaceType, employmentType: row.employmentType, jobType: row.employmentType, type: row.employmentType,
    salary: row.salary, description: row.description, requirements: safeJson(row.requirements, []), skills: safeJson(row.skills, []),
    easyApply: !!row.easyApply, createdAt: row.createdAt, saved: saved.length > 0, applied: applied.length > 0,
  }
}

export async function listJobs(viewerId) {
  const rows = await sql`SELECT id, posted_by AS "postedBy", title, company, location, workplace_type AS "workplaceType", employment_type AS "employmentType", experience_level AS "experienceLevel", salary, description, requirements, skills, easy_apply AS "easyApply", created_at AS "createdAt" FROM jobs ORDER BY created_at DESC, id DESC`
  return Promise.all(rows.map(r => mapJob(r, viewerId)))
}

function shapeCompany(row) {
  return {
    ...row,
    following: !!row.following,
    logo: row.logo || '/assets/logos/default.svg',
    coverPhoto: row.coverPhoto || '',
  }
}

export async function listCompanies(viewerId = 0) {
  const rows = await sql`SELECT c.id, c.name, c.industry, c.description, c.headquarters, c.website, c.logo, c.cover_photo AS "coverPhoto", c.founded, c.company_size AS "companySize",
      (SELECT COUNT(*)::int FROM jobs j WHERE LOWER(j.company)=LOWER(c.name)) AS "jobsCount",
      (SELECT COUNT(*)::int FROM company_follows cf WHERE cf.company_id=c.id) AS "followersCount",
      (SELECT COUNT(DISTINCT u.id)::int FROM users u LEFT JOIN experiences e ON e.user_id=u.id
        WHERE LOWER(u.headline) LIKE '%' || LOWER(c.name) || '%' OR LOWER(e.company)=LOWER(c.name)) AS "peopleCount",
      EXISTS(SELECT 1 FROM company_follows cf WHERE cf.company_id=c.id AND cf.user_id=${viewerId}) AS "following"
    FROM companies c ORDER BY c.name`
  return rows.map(shapeCompany)
}

export async function getCompany(id, viewerId = 0) {
  const rows = await sql`SELECT c.id, c.name, c.industry, c.description, c.headquarters, c.website, c.logo, c.cover_photo AS "coverPhoto", c.founded, c.company_size AS "companySize",
      (SELECT COUNT(*)::int FROM jobs j WHERE LOWER(j.company)=LOWER(c.name)) AS "jobsCount",
      (SELECT COUNT(*)::int FROM company_follows cf WHERE cf.company_id=c.id) AS "followersCount",
      (SELECT COUNT(DISTINCT u.id)::int FROM users u LEFT JOIN experiences e ON e.user_id=u.id
        WHERE LOWER(u.headline) LIKE '%' || LOWER(c.name) || '%' OR LOWER(e.company)=LOWER(c.name)) AS "peopleCount",
      EXISTS(SELECT 1 FROM company_follows cf WHERE cf.company_id=c.id AND cf.user_id=${viewerId}) AS "following"
    FROM companies c WHERE c.id=${id} LIMIT 1`
  const company = rows[0]
  if (!company) return null
  const name = company.name
  const [people, jobRows, postRows] = await Promise.all([
    sql`SELECT DISTINCT u.id, u.name, u.headline, u.location, u.avatar
      FROM users u LEFT JOIN experiences e ON e.user_id=u.id
      WHERE LOWER(u.headline) LIKE ${`%${name.toLowerCase()}%`} OR LOWER(e.company)=LOWER(${name})
      ORDER BY u.name LIMIT 12`,
    sql`SELECT id, posted_by AS "postedBy", title, company, location, workplace_type AS "workplaceType", employment_type AS "employmentType", experience_level AS "experienceLevel", salary, description, requirements, skills, easy_apply AS "easyApply", created_at AS "createdAt"
      FROM jobs WHERE LOWER(company)=LOWER(${name}) ORDER BY created_at DESC, id DESC LIMIT 20`,
    sql`SELECT id, author_id AS "authorId", content, image, video, created_at AS "createdAt", updated_at AS "updatedAt"
      FROM posts WHERE content ILIKE ${`%${name}%`} ORDER BY created_at DESC, id DESC LIMIT 8`,
  ])
  return {
    ...shapeCompany(company),
    people: people.map((p) => ({ ...p, avatar: p.avatar || '' })),
    jobs: await Promise.all(jobRows.map((r) => mapJob(r, viewerId))),
    posts: await Promise.all(postRows.map((r) => mapPost(r, viewerId))),
  }
}

export async function toggleCompanyFollow(userId, companyId) {
  const existing = await sql`SELECT 1 FROM company_follows WHERE user_id=${userId} AND company_id=${companyId} LIMIT 1`
  if (existing.length) {
    await sql`DELETE FROM company_follows WHERE user_id=${userId} AND company_id=${companyId}`
    return false
  }
  await sql`INSERT INTO company_follows (user_id,company_id) VALUES (${userId},${companyId}) ON CONFLICT DO NOTHING`
  return true
}

export async function listApplications(userId) {
  const rows = await sql`SELECT a.id, a.status, a.cover_letter AS "coverLetter", a.created_at AS "appliedAt",
      j.id AS "jobId", j.title, j.company, j.location, j.employment_type AS "employmentType"
    FROM job_applications a JOIN jobs j ON j.id=a.job_id
    WHERE a.user_id=${userId} ORDER BY a.created_at DESC, a.id DESC`
  return rows.map((r) => ({
    id: r.id, status: r.status, coverLetter: r.coverLetter, appliedAt: r.appliedAt,
    jobId: r.jobId,
    job: { id: r.jobId, title: r.title, company: r.company, location: r.location, employmentType: r.employmentType },
  }))
}

function safeJson(v, fallback) { try { return typeof v === 'string' ? JSON.parse(v) : (v ?? fallback) } catch { return fallback } }

export async function notify({ userId, actorId = null, type, message, link = '/' }) {
  if (!userId || userId === actorId) return null
  const rows = await sql`INSERT INTO notifications (user_id, actor_id, type, message, link)
    VALUES (${userId}, ${actorId}, ${type}, ${message}, ${link})
    RETURNING id, user_id AS "userId", actor_id AS "actorId", type, message, link, read, created_at AS "createdAt"`
  return rows[0] || null
}

export async function mapRequest(row) {
  const from = await briefUser(row.fromUserId)
  return {
    id: row.id, fromUserId: row.fromUserId, toUserId: row.toUserId, status: row.status, createdAt: row.createdAt,
    fromUser: from ? { id: from.id, name: from.name, headline: from.headline, avatar: from.avatar || '' } : null,
  }
}

export async function getViewer() {
  await ensureDb()
  const rows = await sql`SELECT id, name, headline, bio, location, avatar, cover_photo AS "coverPhoto", created_at AS "createdAt"
    FROM users ORDER BY CASE WHEN email = 'alex@example.com' THEN 0 ELSE 1 END, id ASC LIMIT 1`
  return rows[0] || null
}
