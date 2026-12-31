import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const adminApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({ projectId: firebaseConfig.projectId });

const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
const adminAuth = getAuth(adminApp);

const DEFAULT_ISSUES = [
  {
    id: 'default-economy-fiscal-policy',
    slug: 'economy-fiscal-policy',
    title: 'Economy & Fiscal Policy',
    category: 'Economic',
    summary:
      'Balancing public investment and progressive taxation against lower tax rates, deregulation, and federal spending limits.',
    left_label: 'Public investment & progressive taxation',
    right_label: 'Lower taxes & reduced federal spending',
    default_weight: 9,
    position: 1,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-health-care-policy',
    slug: 'health-care-policy',
    title: 'Health Care Coverage',
    category: 'Health',
    summary:
      'The balance between expanding publicly backed health coverage versus encouraging private, market-driven health plans.',
    left_label: 'Expanded public coverage & cost controls',
    right_label: 'Market-based private insurance & competition',
    default_weight: 8,
    position: 2,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-immigration-border-policy',
    slug: 'immigration-border-policy',
    title: 'Immigration & Border Policy',
    category: 'Governance',
    summary:
      'Emphasizing legal pathways and humanitarian admissions versus prioritizing stricter border enforcement and admission caps.',
    left_label: 'Expanded legal pathways & humanitarian relief',
    right_label: 'Stricter border enforcement & lower limits',
    default_weight: 8,
    position: 3,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-crime-public-safety',
    slug: 'crime-public-safety',
    title: 'Crime & Public Safety',
    category: 'Governance',
    summary:
      'Focusing on criminal justice reform and preventive community programs versus expanded policing and stricter sentencing.',
    left_label: 'Community prevention & justice reform',
    right_label: 'Expanded policing & tougher enforcement',
    default_weight: 7,
    position: 4,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-environment-energy',
    slug: 'environment-energy',
    title: 'Environment & Energy Transition',
    category: 'Environment',
    summary:
      'Accelerating renewable energy transitions and emissions standards versus prioritizing domestic fossil-fuel output and deregulation.',
    left_label: 'Clean energy transition & climate regulation',
    right_label: 'Domestic energy production & deregulation',
    default_weight: 7,
    position: 5,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-gun-policy',
    slug: 'gun-policy',
    title: 'Firearm & Gun Policy',
    category: 'Rights & Safety',
    summary:
      'Weighing broader firearm regulations and universal background checks against strong protections for gun ownership rights.',
    left_label: 'Stricter firearm regulations & restrictions',
    right_label: 'Broad Second Amendment protections',
    default_weight: 7,
    position: 6,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-reproductive-policy',
    slug: 'reproductive-policy',
    title: 'Abortion & Reproductive Policy',
    category: 'Social',
    summary:
      'Federal and state legal frameworks governing access to abortion and reproductive health services.',
    left_label: 'Broad legal access to abortion care',
    right_label: 'Legal restrictions on abortion',
    default_weight: 7,
    position: 7,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-social-safety-net',
    slug: 'social-safety-net',
    title: 'Social Safety Net & Government Role',
    category: 'Economic',
    summary:
      'The scope of federal assistance programs for housing, nutrition, and income support versus targeted, limited government aid.',
    left_label: 'Broader federal assistance programs',
    right_label: 'Targeted aid & limited federal scope',
    default_weight: 6,
    position: 8,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-voting-election-policy',
    slug: 'voting-election-policy',
    title: 'Voting & Election Administration',
    category: 'Governance',
    summary:
      'Expanding early voting and mail-in ballot access versus tightening voter identification and verification rules.',
    left_label: 'Broader mail-in & early voting access',
    right_label: 'Stricter voter ID & verification rules',
    default_weight: 6,
    position: 9,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-foreign-policy-aid',
    slug: 'foreign-policy-aid',
    title: 'Foreign Policy & International Aid',
    category: 'Foreign Policy',
    summary:
      'Prioritizing multilateral alliances and international aid versus focusing resources primarily on domestic priorities.',
    left_label: 'Multilateral alliances & international aid',
    right_label: 'Domestic prioritization & selective engagement',
    default_weight: 5,
    position: 10,
    active: true,
    isDefault: true,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-corporate-high-earner-taxes',
    slug: 'corporate-high-earner-taxes',
    title: 'Corporate & High-Earner Taxes',
    category: 'Economic',
    summary:
      'Raising tax rates on corporations and higher-income households versus keeping top rates lower to encourage private investment.',
    left_label: 'Higher corporate & top-bracket taxes',
    right_label: 'Lower corporate & top-bracket tax rates',
    default_weight: 8,
    position: 11,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center (Economic Policy)',
  },
  {
    id: 'default-trade-tariffs',
    slug: 'trade-tariffs',
    title: 'Trade & Tariffs',
    category: 'Economic',
    summary:
      'Maintaining lower tariffs and multilateral trade agreements versus using higher tariffs to protect domestic industry and workers.',
    left_label: 'Lower tariffs & multilateral trade agreements',
    right_label: 'Higher tariffs to protect domestic production',
    default_weight: 7,
    position: 12,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center (Apr 2025)',
  },
  {
    id: 'default-labor-unions-wages',
    slug: 'labor-unions-wages',
    title: 'Labor Unions & Minimum Wage',
    category: 'Economic',
    summary:
      'Strengthening collective bargaining protections and raising the federal minimum wage versus favoring right-to-work rules and market-set wages.',
    left_label: 'Stronger union protections & higher minimum wage',
    right_label: 'Right-to-work policies & market-set wages',
    default_weight: 6,
    position: 13,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center (Feb 2024)',
  },
  {
    id: 'default-social-security-medicare',
    slug: 'social-security-medicare',
    title: 'Social Security & Medicare',
    category: 'Health',
    summary:
      'Preserving or expanding benefits funded through higher payroll or top-earner taxes versus structural reforms and spending restraint.',
    left_label: 'Protect & expand benefits via higher revenue',
    right_label: 'Structural reforms & long-term spending restraint',
    default_weight: 8,
    position: 14,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center (Dec 2025)',
  },
  {
    id: 'default-student-loans-higher-ed',
    slug: 'student-loans-higher-ed',
    title: 'Higher Education & Student Loans',
    category: 'Education',
    summary:
      'Expanding federal student debt relief and public college subsidies versus limiting loan forgiveness and emphasizing borrower repayment.',
    left_label: 'Expanded student debt relief & tuition aid',
    right_label: 'Limit federal forgiveness & emphasize repayment',
    default_weight: 6,
    position: 15,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center / Pew (Dec 2024)',
  },
  {
    id: 'default-k12-school-choice',
    slug: 'k12-school-choice',
    title: 'K–12 Education & School Choice',
    category: 'Education',
    summary:
      'Directing public funding primarily to traditional public schools versus expanding private-school vouchers and parental choice programs.',
    left_label: 'Prioritize traditional public school funding',
    right_label: 'Expand school vouchers & parental choice',
    default_weight: 6,
    position: 16,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center (Education Policy)',
  },
  {
    id: 'default-dei-policy',
    slug: 'dei-policy',
    title: 'Diversity, Equity & Inclusion (DEI)',
    category: 'Social',
    summary:
      'Supporting institutional DEI programs to address disparities versus ending DEI mandates in favor of colorblind merit standards.',
    left_label: 'Support institutional DEI initiatives',
    right_label: 'End DEI mandates for colorblind merit rules',
    default_weight: 6,
    position: 17,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center (Apr 2025)',
  },
  {
    id: 'default-lgbtq-gender-policy',
    slug: 'lgbtq-gender-policy',
    title: 'LGBTQ+ & Gender Policy',
    category: 'Social',
    summary:
      'Expanding federal nondiscrimination protections and gender-affirming policies versus prioritizing religious liberty exemptions and sex-based legal distinctions.',
    left_label: 'Broad federal LGBTQ+ & gender protections',
    right_label: 'Religious exemptions & sex-based legal standards',
    default_weight: 6,
    position: 18,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
  {
    id: 'default-supreme-court-judiciary',
    slug: 'supreme-court-judiciary',
    title: 'Supreme Court & Judicial Role',
    category: 'Governance',
    summary:
      'Supporting judicial reforms such as term limits and evolving constitutional interpretation versus preserving current Court structure and originalist interpretation.',
    left_label: 'Court reforms & living constitutionalism',
    right_label: 'Preserve Court structure & originalism',
    default_weight: 6,
    position: 19,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center (Jul 2026)',
  },
  {
    id: 'default-ai-tech-regulation',
    slug: 'ai-tech-regulation',
    title: 'AI & Technology Regulation',
    category: 'Technology',
    summary:
      'Enacting stronger federal safeguards on AI safety, worker displacement, and platform power versus lighter-touch regulation to accelerate innovation.',
    left_label: 'Stronger federal AI & platform safeguards',
    right_label: 'Lighter-touch regulation to speed innovation',
    default_weight: 5,
    position: 20,
    active: true,
    isDefault: true,
    seedBatch: 2,
    ownerId: '',
    source_attribution: 'Pew Research Center (2025–2026)',
  },
];

const SAMPLE_CANDIDATES = [
  {
    id: 'sample-progressive',
    name: 'Public-Investment Progressive Platform',
    affiliation_label: 'Sample Archetype · Left',
    office: 'Illustrative Policy Template',
    bio: 'Emphasizes expanded public health coverage, climate regulation, stronger social safety nets, and broad voting access.',
    source_url: '',
    is_sample: true,
    ownerId: '',
    positions: {
      'default-economy-fiscal-policy': 15,
      'default-health-care-policy': 10,
      'default-immigration-border-policy': 20,
      'default-crime-public-safety': 22,
      'default-environment-energy': 10,
      'default-gun-policy': 12,
      'default-reproductive-policy': 10,
      'default-social-safety-net': 15,
      'default-voting-election-policy': 15,
      'default-foreign-policy-aid': 25,
      'default-corporate-high-earner-taxes': 10,
      'default-trade-tariffs': 35,
      'default-labor-unions-wages': 10,
      'default-social-security-medicare': 12,
      'default-student-loans-higher-ed': 12,
      'default-k12-school-choice': 15,
      'default-dei-policy': 12,
      'default-lgbtq-gender-policy': 10,
      'default-supreme-court-judiciary': 15,
      'default-ai-tech-regulation': 18,
    },
  },
  {
    id: 'sample-center-left',
    name: 'Pragmatic Center-Left Platform',
    affiliation_label: 'Sample Archetype · Center-Left',
    office: 'Illustrative Policy Template',
    bio: 'Combines targeted social programs and clean-energy incentives with moderate stances on fiscal balance and public safety.',
    source_url: '',
    is_sample: true,
    ownerId: '',
    positions: {
      'default-economy-fiscal-policy': 35,
      'default-health-care-policy': 30,
      'default-immigration-border-policy': 42,
      'default-crime-public-safety': 48,
      'default-environment-energy': 28,
      'default-gun-policy': 30,
      'default-reproductive-policy': 25,
      'default-social-safety-net': 35,
      'default-voting-election-policy': 30,
      'default-foreign-policy-aid': 32,
      'default-corporate-high-earner-taxes': 30,
      'default-trade-tariffs': 38,
      'default-labor-unions-wages': 28,
      'default-social-security-medicare': 30,
      'default-student-loans-higher-ed': 35,
      'default-k12-school-choice': 35,
      'default-dei-policy': 35,
      'default-lgbtq-gender-policy': 28,
      'default-supreme-court-judiciary': 35,
      'default-ai-tech-regulation': 36,
    },
  },
  {
    id: 'sample-center-right',
    name: 'Pragmatic Center-Right Platform',
    affiliation_label: 'Sample Archetype · Center-Right',
    office: 'Illustrative Policy Template',
    bio: 'Prioritizes fiscal restraint, private-sector growth, and border security alongside moderate positions on select social policies.',
    source_url: '',
    is_sample: true,
    ownerId: '',
    positions: {
      'default-economy-fiscal-policy': 72,
      'default-health-care-policy': 65,
      'default-immigration-border-policy': 68,
      'default-crime-public-safety': 72,
      'default-environment-energy': 62,
      'default-gun-policy': 68,
      'default-reproductive-policy': 58,
      'default-social-safety-net': 66,
      'default-voting-election-policy': 68,
      'default-foreign-policy-aid': 55,
      'default-corporate-high-earner-taxes': 74,
      'default-trade-tariffs': 60,
      'default-labor-unions-wages': 68,
      'default-social-security-medicare': 62,
      'default-student-loans-higher-ed': 72,
      'default-k12-school-choice': 72,
      'default-dei-policy': 72,
      'default-lgbtq-gender-policy': 62,
      'default-supreme-court-judiciary': 70,
      'default-ai-tech-regulation': 68,
    },
  },
  {
    id: 'sample-conservative',
    name: 'Market-Oriented Conservative Platform',
    affiliation_label: 'Sample Archetype · Right',
    office: 'Illustrative Policy Template',
    bio: 'Prioritizes lower taxes, deregulation, domestic energy production, strong border enforcement, and strict Second Amendment protections.',
    source_url: '',
    is_sample: true,
    ownerId: '',
    positions: {
      'default-economy-fiscal-policy': 88,
      'default-health-care-policy': 85,
      'default-immigration-border-policy': 90,
      'default-crime-public-safety': 86,
      'default-environment-energy': 88,
      'default-gun-policy': 92,
      'default-reproductive-policy': 86,
      'default-social-safety-net': 85,
      'default-voting-election-policy': 86,
      'default-foreign-policy-aid': 78,
      'default-corporate-high-earner-taxes': 90,
      'default-trade-tariffs': 82,
      'default-labor-unions-wages': 88,
      'default-social-security-medicare': 78,
      'default-student-loans-higher-ed': 90,
      'default-k12-school-choice': 90,
      'default-dei-policy': 92,
      'default-lgbtq-gender-policy': 88,
      'default-supreme-court-judiciary': 88,
      'default-ai-tech-regulation': 84,
    },
  },
];

// --- Pure Scoring Logic (identical to Rails Scoring::Normalizer & Calculators) ---
function normalizeScore(rawScore, scaleMax) {
  const max = Number(scaleMax);
  if (max !== 5 && max !== 10) {
    throw new Error('scale_max must be 5 or 10');
  }
  const raw = Number(rawScore);
  if (!Number.isInteger(raw) || raw < 1 || raw > max) {
    throw new Error(`raw_score must be an integer between 1 and ${max}`);
  }
  return Number((((raw - 1) / (max - 1)) * 100).toFixed(2));
}

function toSpectrum(norm) {
  return Number(((Number(norm) - 50) * 2).toFixed(2));
}

function leaningLabel(norm) {
  const s = Number(norm);
  if (s <= 22) return 'Strongly Left';
  if (s <= 38) return 'Left-Leaning';
  if (s <= 46) return 'Center-Left';
  if (s < 54) return 'Balanced / Center';
  if (s < 62) return 'Center-Right';
  if (s < 78) return 'Right-Leaning';
  return 'Strongly Right';
}

function randomCode(prefix, length) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return `${prefix}-${out}`;
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

// --- Idempotent Firestore Seed ---
let seedPromise = null;
function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = (async () => {
      const now = new Date().toISOString();

      // Batch 1 (issues 1-10): seed only if catalog is completely empty
      const existingIssues = await db
        .collection('issues')
        .where('isDefault', '==', true)
        .limit(1)
        .get();

      if (existingIssues.empty) {
        const batch = db.batch();
        for (const issue of DEFAULT_ISSUES) {
          const { id, ...data } = issue;
          batch.set(db.collection('issues').doc(id), {
            ...data,
            createdAt: now,
            updatedAt: now,
          });
        }
        await batch.commit();
      } else {
        // Batch 2 (issues 11-20): backfill once into existing 10-issue databases
        const existingBatch2 = await db
          .collection('issues')
          .where('seedBatch', '==', 2)
          .limit(1)
          .get();

        if (existingBatch2.empty) {
          const batch = db.batch();
          for (const issue of DEFAULT_ISSUES.filter((i) => i.seedBatch === 2)) {
            const { id, ...data } = issue;
            batch.set(db.collection('issues').doc(id), {
              ...data,
              createdAt: now,
              updatedAt: now,
            });
          }
          await batch.commit();
        }
      }

      const existingSamples = await db
        .collection('candidate_profiles')
        .where('is_sample', '==', true)
        .get();

      if (existingSamples.empty) {
        const batch = db.batch();
        for (const cand of SAMPLE_CANDIDATES) {
          const { id, ...data } = cand;
          batch.set(db.collection('candidate_profiles').doc(id), {
            ...data,
            createdAt: now,
            updatedAt: now,
          });
        }
        await batch.commit();
      } else {
        // Backfill missing positions for issues 11-20 on existing sample platform templates
        const sampleDocsById = new Map(existingSamples.docs.map((d) => [d.id, d]));
        const batch = db.batch();
        let needsUpdate = false;
        for (const cand of SAMPLE_CANDIDATES) {
          const existingDoc = sampleDocsById.get(cand.id);
          if (!existingDoc) continue;
          const currentPos = existingDoc.data().positions || {};
          if (currentPos['default-corporate-high-earner-taxes'] === undefined) {
            batch.update(existingDoc.ref, {
              positions: { ...cand.positions, ...currentPos },
              updatedAt: now,
            });
            needsUpdate = true;
          }
        }
        if (needsUpdate) {
          await batch.commit();
        }
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

const ADMIN_EMAIL = 'timothyf@gmail.com';

function isAdminUser(user) {
  return Boolean(
    user &&
      user.email_verified === true &&
      user.email &&
      user.email.toLowerCase() === ADMIN_EMAIL
  );
}

function requireAdmin(req, res, next) {
  if (!isAdminUser(req.user)) {
    return res.status(403).json({ error: 'Administrator access required' });
  }
  next();
}

function recordUsageEvent({
  event_type,
  uid = '',
  actor_name = '',
  summary = '',
  referrer_source = '',
}) {
  const doc = {
    event_type: String(event_type || 'unknown').slice(0, 60),
    uid: String(uid || '').slice(0, 128),
    actor_name: String(actor_name || '').slice(0, 80),
    summary: String(summary || '').slice(0, 200),
    createdAt: new Date().toISOString(),
  };
  if (referrer_source) {
    doc.referrer_source = String(referrer_source).slice(0, 120);
  }
  db.collection('usage_events').add(doc).catch(() => {});
}

async function recordUserReferrer(
  userUid,
  { referred_by_uid, referred_by_name, referred_by_code, referral_type }
) {
  if (!userUid || !referred_by_uid || userUid === referred_by_uid) return;
  try {
    const ref = db.collection('users').doc(userUid);
    const snap = await ref.get();
    if (!snap.exists) return;
    const data = snap.data();
    if (data.referred_by_uid) return; // preserve first-touch inviter

    const patch = {
      referred_by_uid: String(referred_by_uid).slice(0, 128),
      referred_by_name: String(referred_by_name || 'Member').slice(0, 80),
      referred_by_code: String(referred_by_code || '').slice(0, 24),
      referral_type: String(referral_type || 'friend_invite').slice(0, 30),
      updatedAt: new Date().toISOString(),
    };
    if (!data.referrer_source || data.referrer_source === 'Direct') {
      patch.referrer_source =
        referral_type === 'group_invite' ? 'Group Invite Link' : 'Friend Invite Link';
    }
    await ref.update(patch);
  } catch {
    // non-blocking attribution helper
  }
}

// --- Auth Middleware (Firebase Admin SDK verifyIdToken) ---
async function verifyBearer(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const decoded = await adminAuth.verifyIdToken(token);
  return {
    uid: decoded.uid,
    email: decoded.email || '',
    email_verified: Boolean(decoded.email_verified),
    auth_provider: String(decoded.firebase?.sign_in_provider || 'google.com').slice(0, 40),
    name: decoded.name || decoded.email?.split('@')[0] || 'Member',
  };
}

async function optionalAuth(req, res, next) {
  try {
    req.user = await verifyBearer(req);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

async function requireAuth(req, res, next) {
  try {
    const user = await verifyBearer(req);
    if (!user) {
      return res.status(401).json({ error: 'Sign in to continue' });
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

async function ensureUserProfile(user) {
  const ref = db.collection('users').doc(user.uid);
  const snap = await ref.get();
  if (snap.exists) {
    const data = snap.data();
    if (!data.auth_provider && user.auth_provider) {
      await ref.update({
        auth_provider: user.auth_provider,
        updatedAt: new Date().toISOString(),
      });
      return { id: snap.id, ...data, auth_provider: user.auth_provider };
    }
    return { id: snap.id, ...data };
  }
  const now = new Date().toISOString();
  const profile = {
    uid: user.uid,
    display_name: String(user.name || 'Member').slice(0, 80),
    email: String(user.email || '').slice(0, 160),
    auth_provider: String(user.auth_provider || 'google.com').slice(0, 40),
    share_code: randomCode('CC', 6),
    createdAt: now,
    updatedAt: now,
  };
  await ref.set(profile);
  recordUsageEvent({
    event_type: 'user_joined',
    uid: user.uid,
    actor_name: profile.display_name,
    summary: `Signed up via ${profile.auth_provider} (${profile.share_code})`,
  });
  return { id: user.uid, ...profile };
}

async function listIssuesForUser(_uid, activeOnly = false) {
  await ensureSeeded();
  const defaultSnap = await db
    .collection('issues')
    .where('isDefault', '==', true)
    .get();

  let items = defaultSnap.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .sort(
      (a, b) => (a.position || 999) - (b.position || 999) || a.title.localeCompare(b.title)
    );
  if (activeOnly) {
    items = items.filter((i) => i.active !== false);
  }
  return items;
}

async function latestAssessmentForUser(uid) {
  const snap = await db
    .collection('assessments')
    .where('ownerId', '==', uid)
    .get();
  if (snap.empty) return null;
  const sorted = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(b.completed_at || '').localeCompare(String(a.completed_at || '')));
  return sorted[0];
}

async function listMatchedCandidates(uid, specificAssessment = null) {
  await ensureSeeded();
  const [issues, sampleSnap, customSnap, assessment] = await Promise.all([
    listIssuesForUser(uid, true),
    db.collection('candidate_profiles').where('is_sample', '==', true).get(),
    uid
      ? db.collection('candidate_profiles').where('ownerId', '==', uid).get()
      : Promise.resolve({ docs: [] }),
    specificAssessment
      ? Promise.resolve(specificAssessment)
      : uid
      ? latestAssessmentForUser(uid)
      : Promise.resolve(null),
  ]);

  const issuesById = new Map(issues.map((i) => [i.id, i]));
  const ratingsByIssue = new Map(
    (assessment?.ratings || []).map((r) => [String(r.issue_id), r])
  );

  const profiles = [...sampleSnap.docs, ...customSnap.docs].map((d) => ({
    id: d.id,
    ...d.data(),
  }));

  const scored = profiles.map((prof) => {
    const posMap = prof.positions || {};
    let weightedDiff = 0;
    let totalWeight = 0;

    const comparisons = issues
      .filter((i) => posMap[i.id] !== undefined)
      .map((issue) => {
        const candNorm = Number(posMap[issue.id]);
        const userRating = ratingsByIssue.get(String(issue.id));
        if (userRating) {
          const userNorm = Number(userRating.normalized_score);
          const weight = Number(userRating.weight);
          const diff = Math.abs(userNorm - candNorm);
          weightedDiff += diff * weight;
          totalWeight += weight;
          return {
            issue_id: issue.id,
            issue_title: issue.title,
            candidate_normalized_score: candNorm,
            user_normalized_score: userNorm,
            weight,
            issue_alignment_pct: Number((100 - diff).toFixed(1)),
          };
        }
        return {
          issue_id: issue.id,
          issue_title: issuesById.get(issue.id)?.title || issue.id,
          candidate_normalized_score: candNorm,
          user_normalized_score: null,
          weight: null,
          issue_alignment_pct: null,
        };
      });

    const alignmentPct =
      totalWeight > 0
        ? Number(Math.max(0, Math.min(100, 100 - weightedDiff / totalWeight)).toFixed(1))
        : null;

    return {
      id: prof.id,
      name: prof.name,
      affiliation_label: prof.affiliation_label,
      office: prof.office || '',
      bio: prof.bio || '',
      source_url: prof.source_url || '',
      is_sample: Boolean(prof.is_sample),
      alignment_pct: alignmentPct,
      issue_comparisons: comparisons,
    };
  });

  return scored.sort((a, b) => (b.alignment_pct ?? -1) - (a.alignment_pct ?? -1));
}

// --- Express App ---
const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/v1/profile', requireAuth, async (req, res) => {
  try {
    const profile = await ensureUserProfile(req.user);
    const groupsSnap = await db
      .collection('friend_groups')
      .where('memberIds', 'array-contains', req.user.uid)
      .get();
    res.json({
      profile: {
        ...profile,
        group_count: groupsSnap.size,
        is_admin: isAdminUser(req.user),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/v1/profile', requireAuth, async (req, res) => {
  try {
    await ensureUserProfile(req.user);
    const displayName = String(req.body?.profile?.display_name || '').trim().slice(0, 80);
    if (!displayName) {
      return res.status(422).json({ error: 'Display name is required' });
    }
    const ref = db.collection('users').doc(req.user.uid);
    await ref.update({
      display_name: displayName,
      updatedAt: new Date().toISOString(),
    });
    const updated = await ref.get();
    res.json({
      profile: {
        id: updated.id,
        ...updated.data(),
        is_admin: isAdminUser(req.user),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/profile/attribution', requireAuth, async (req, res) => {
  try {
    const profile = await ensureUserProfile(req.user);
    const source = String(req.body?.referrer_source || '').trim().slice(0, 120);
    const url = String(req.body?.referrer_url || '').trim().slice(0, 300);

    const patch = {};
    if (source && !profile.referrer_source) {
      patch.referrer_source = source;
    }
    if (url && !profile.referrer_url) {
      patch.referrer_url = url;
    }

    if (Object.keys(patch).length > 0) {
      patch.updatedAt = new Date().toISOString();
      await db.collection('users').doc(req.user.uid).update(patch);
    }
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/issues', optionalAuth, async (req, res) => {
  try {
    const activeOnly = !isAdminUser(req.user) || req.query.active_only === 'true';
    const issues = await listIssuesForUser(req.user?.uid || null, activeOnly);
    res.json({ issues });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/issues', requireAuth, async (req, res) => {
  try {
    if (!isAdminUser(req.user)) {
      return res.status(403).json({
        error: 'Only an administrator can add political issues.',
      });
    }

    const input = req.body?.issue || {};
    const title = String(input.title || '').trim().slice(0, 120);
    const leftLabel = String(input.left_label || '').trim().slice(0, 140);
    const rightLabel = String(input.right_label || '').trim().slice(0, 140);
    const defaultWeight = Number(input.default_weight || 5);

    if (!title || !leftLabel || !rightLabel) {
      return res.status(422).json({ error: 'Title, left anchor, and right anchor are required' });
    }
    if (!Number.isInteger(defaultWeight) || defaultWeight < 1 || defaultWeight > 10) {
      return res.status(422).json({ error: 'Default weight must be an integer between 1 and 10' });
    }

    const existing = await listIssuesForUser(req.user.uid, false);
    const nextPos = existing.reduce((m, i) => Math.max(m, i.position || 0), 0) + 1;
    const requestedPos = Number(input.position);
    const position =
      Number.isInteger(requestedPos) && requestedPos >= 1 ? requestedPos : nextPos;
    const now = new Date().toISOString();

    const docData = {
      slug: `${slugify(title)}-${crypto.randomBytes(2).toString('hex')}`,
      title,
      category: String(input.category || 'Policy').trim().slice(0, 60) || 'Policy',
      summary: String(input.summary || '').trim().slice(0, 500),
      left_label: leftLabel,
      right_label: rightLabel,
      default_weight: defaultWeight,
      position,
      active: input.active !== false,
      isDefault: true,
      ownerId: '',
      source_attribution: String(input.source_attribution || 'Civic Compass')
        .trim()
        .slice(0, 120),
      createdAt: now,
      updatedAt: now,
    };

    const ref = await db.collection('issues').add(docData);
    res.status(201).json({ issue: { id: ref.id, ...docData } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/v1/issues/:id', requireAuth, async (req, res) => {
  try {
    if (!isAdminUser(req.user)) {
      return res.status(403).json({
        error: 'Only an administrator can modify political issues.',
      });
    }

    const ref = db.collection('issues').doc(req.params.id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Issue not found' });

    const input = req.body?.issue || {};
    const patch = { updatedAt: new Date().toISOString() };
    if (typeof input.active === 'boolean') patch.active = input.active;
    if (input.default_weight !== undefined) {
      const w = Number(input.default_weight);
      if (!Number.isInteger(w) || w < 1 || w > 10) {
        return res.status(422).json({ error: 'Default weight must be between 1 and 10' });
      }
      patch.default_weight = w;
    }
    if (input.position !== undefined) {
      const pos = Number(input.position);
      if (!Number.isInteger(pos) || pos < 1 || pos > 999) {
        return res.status(422).json({ error: 'Display order must be between 1 and 999' });
      }
      patch.position = pos;
    }
    if (input.title !== undefined) {
      const title = String(input.title).trim().slice(0, 120);
      if (!title) return res.status(422).json({ error: 'Title cannot be empty' });
      patch.title = title;
    }
    if (input.category !== undefined) {
      const category = String(input.category).trim().slice(0, 60);
      if (category) patch.category = category;
    }
    if (input.summary !== undefined) {
      patch.summary = String(input.summary).trim().slice(0, 500);
    }
    if (input.left_label !== undefined) {
      const leftLabel = String(input.left_label).trim().slice(0, 140);
      if (!leftLabel) return res.status(422).json({ error: 'Left anchor cannot be empty' });
      patch.left_label = leftLabel;
    }
    if (input.right_label !== undefined) {
      const rightLabel = String(input.right_label).trim().slice(0, 140);
      if (!rightLabel) return res.status(422).json({ error: 'Right anchor cannot be empty' });
      patch.right_label = rightLabel;
    }
    if (input.source_attribution !== undefined) {
      patch.source_attribution = String(input.source_attribution).trim().slice(0, 120);
    }

    await ref.update(patch);
    const updated = await ref.get();
    res.json({ issue: { id: updated.id, ...updated.data() } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/v1/issues/:id', requireAuth, async (req, res) => {
  try {
    if (!isAdminUser(req.user)) {
      return res.status(403).json({
        error: 'Only an administrator can delete political issues.',
      });
    }

    const ref = db.collection('issues').doc(req.params.id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Issue not found' });

    await ref.delete();
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/assessments/current', requireAuth, async (req, res) => {
  try {
    const latest = await latestAssessmentForUser(req.user.uid);
    res.json({ assessment: latest });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/assessments', requireAuth, async (req, res) => {
  try {
    const snap = await db
      .collection('assessments')
      .where('ownerId', '==', req.user.uid)
      .get();
    const list = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.completed_at || '').localeCompare(String(a.completed_at || '')))
      .slice(0, 20);
    res.json({ assessments: list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/assessments', requireAuth, async (req, res) => {
  try {
    await ensureUserProfile(req.user);
    const body = req.body?.assessment || {};
    const rawRatings = Array.isArray(body.ratings) ? body.ratings : [];
    if (rawRatings.length === 0) {
      return res.status(422).json({ error: 'At least one issue rating is required' });
    }

    const issues = await listIssuesForUser(req.user.uid, false);
    const issuesById = new Map(issues.map((i) => [String(i.id), i]));

    let weightedSum = 0;
    let totalWeight = 0;
    const computedRatings = [];

    for (const r of rawRatings) {
      const issue = issuesById.get(String(r.issue_id));
      if (!issue) continue;
      const scaleMax = Number(r.scale_max);
      const rawScore = Number(r.raw_score);
      const weight =
        r.weight === undefined || r.weight === null ? issue.default_weight : Number(r.weight);

      if (!Number.isInteger(weight) || weight < 0 || weight > 10) {
        return res.status(422).json({ error: 'Weight must be an integer between 0 and 10' });
      }

      const norm = normalizeScore(rawScore, scaleMax);
      weightedSum += norm * weight;
      totalWeight += weight;

      computedRatings.push({
        issue_id: issue.id,
        issue_title: issue.title,
        issue_category: issue.category,
        raw_score: rawScore,
        scale_max: scaleMax,
        normalized_score: norm,
        spectrum_score: toSpectrum(norm),
        weight,
      });
    }

    if (computedRatings.length === 0) {
      return res.status(422).json({ error: 'No valid issue ratings supplied' });
    }

    const totalNormalized =
      totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(2)) : 50.0;

    const finalRatings = computedRatings.map((item) => {
      const share = totalWeight > 0 ? Number(((item.weight / totalWeight) * 100).toFixed(1)) : 0;
      return {
        ...item,
        weight_share_pct: share,
        weighted_contribution: Number(((item.normalized_score * share) / 100).toFixed(2)),
      };
    });

    const now = new Date().toISOString();
    const docData = {
      ownerId: req.user.uid,
      title: String(body.title || 'Political Issue Evaluation').trim().slice(0, 120),
      total_normalized_score: totalNormalized,
      spectrum_score: toSpectrum(totalNormalized),
      leaning_label: leaningLabel(totalNormalized),
      total_weight: totalWeight,
      rated_count: finalRatings.length,
      ratings: finalRatings,
      completed_at: now,
      created_at: now,
    };

    const ref = await db.collection('assessments').add(docData);
    const saved = { id: ref.id, ...docData };
    const alignments = await listMatchedCandidates(req.user.uid, saved);

    recordUsageEvent({
      event_type: 'assessment_saved',
      uid: req.user.uid,
      actor_name: req.user.name,
      summary: `${saved.leaning_label} (${saved.total_normalized_score.toFixed(1)}/100 · ${saved.rated_count} issues)`,
    });

    res.status(201).json({ assessment: saved, candidate_alignments: alignments });
  } catch (err) {
    res.status(422).json({ error: err.message });
  }
});

app.get('/api/v1/candidates', optionalAuth, async (req, res) => {
  try {
    const candidates = await listMatchedCandidates(req.user?.uid || null);
    res.json({ candidates });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/candidates', requireAuth, async (req, res) => {
  try {
    const input = req.body?.candidate || {};
    const name = String(input.name || '').trim().slice(0, 120);
    if (!name) return res.status(422).json({ error: 'Candidate name is required' });

    const positions = {};
    for (const p of Array.isArray(input.positions) ? input.positions : []) {
      const score = Number(p.normalized_score);
      if (Number.isFinite(score) && score >= 0 && score <= 100) {
        positions[String(p.issue_id)] = Number(score.toFixed(1));
      }
    }

    const now = new Date().toISOString();
    const docData = {
      name,
      affiliation_label:
        String(input.affiliation_label || 'Independent / Custom').trim().slice(0, 80) ||
        'Independent / Custom',
      office: String(input.office || '').trim().slice(0, 80),
      bio: String(input.bio || '').trim().slice(0, 600),
      source_url: String(input.source_url || '').trim().slice(0, 300),
      is_sample: false,
      ownerId: req.user.uid,
      positions,
      createdAt: now,
      updatedAt: now,
    };

    const ref = await db.collection('candidate_profiles').add(docData);
    recordUsageEvent({
      event_type: 'candidate_created',
      uid: req.user.uid,
      actor_name: req.user.name,
      summary: `Added custom candidate "${name}"`,
    });
    const matched = (await listMatchedCandidates(req.user.uid)).find((c) => c.id === ref.id);
    res.status(201).json({ candidate: matched || { id: ref.id, ...docData } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/v1/candidates/:id', requireAuth, async (req, res) => {
  try {
    const ref = db.collection('candidate_profiles').doc(req.params.id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Candidate not found' });
    const data = snap.data();
    if (data.is_sample || data.ownerId !== req.user.uid) {
      return res.status(403).json({ error: 'Only your own custom candidates can be removed' });
    }
    await ref.delete();
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function serializeFriendGroup(doc, currentUid) {
  const data = doc.data();
  const memberIds = Array.isArray(data.memberIds) ? data.memberIds : [];

  const members = await Promise.all(
    memberIds.map(async (uid) => {
      const [userSnap, latest] = await Promise.all([
        db.collection('users').doc(uid).get(),
        latestAssessmentForUser(uid),
      ]);
      const u = userSnap.exists ? userSnap.data() : { display_name: 'Member', share_code: '' };
      return {
        user_id: uid,
        display_name: u.display_name || 'Member',
        share_code: u.share_code || '',
        is_current_user: uid === currentUid,
        latest_normalized_score: latest ? latest.total_normalized_score : null,
        leaning_label: latest ? latest.leaning_label : null,
      };
    })
  );

  const scored = members
    .map((m) => m.latest_normalized_score)
    .filter((s) => s !== null && s !== undefined);
  const avg =
    scored.length > 0
      ? Number((scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(1))
      : null;

  return {
    id: doc.id,
    name: data.name,
    invite_code: data.invite_code,
    member_count: members.length,
    average_normalized_score: avg,
    members,
  };
}

app.get('/api/v1/friend_groups', requireAuth, async (req, res) => {
  try {
    const snap = await db
      .collection('friend_groups')
      .where('memberIds', 'array-contains', req.user.uid)
      .get();

    const groups = await Promise.all(
      snap.docs.map((d) => serializeFriendGroup(d, req.user.uid))
    );
    res.json({ friend_groups: groups });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/friend_groups', requireAuth, async (req, res) => {
  try {
    await ensureUserProfile(req.user);
    const name = String(req.body?.friend_group?.name || '').trim().slice(0, 80);
    if (!name) return res.status(422).json({ error: 'Group name is required' });

    const docData = {
      name,
      ownerId: req.user.uid,
      invite_code: randomCode('GRP', 5),
      memberIds: [req.user.uid],
      createdAt: new Date().toISOString(),
    };
    const ref = await db.collection('friend_groups').add(docData);
    const snap = await ref.get();
    recordUsageEvent({
      event_type: 'group_created',
      uid: req.user.uid,
      actor_name: req.user.name,
      summary: `Created group "${name}" (${docData.invite_code})`,
    });
    res.status(201).json({ friend_group: await serializeFriendGroup(snap, req.user.uid) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/friend_groups/join', requireAuth, async (req, res) => {
  try {
    const myProfile = await ensureUserProfile(req.user);
    const code = String(req.body?.invite_code || '').trim().toUpperCase();
    if (!code) return res.status(422).json({ error: 'Invite code is required' });

    const snap = await db
      .collection('friend_groups')
      .where('invite_code', '==', code)
      .limit(1)
      .get();

    if (snap.empty) {
      return res.status(404).json({ error: 'No friend group found for that invite code' });
    }

    const groupRef = snap.docs[0].ref;
    const groupData = snap.docs[0].data();
    await groupRef.update({
      memberIds: FieldValue.arrayUnion(req.user.uid),
    });

    if (
      !myProfile.referred_by_uid &&
      groupData.ownerId &&
      groupData.ownerId !== req.user.uid
    ) {
      const ownerSnap = await db.collection('users').doc(groupData.ownerId).get();
      const ownerData = ownerSnap.exists ? ownerSnap.data() : null;
      const fromInvite = Boolean(req.body?.from_invite);
      const ownerEarlier =
        ownerData?.createdAt && myProfile.createdAt
          ? ownerData.createdAt <= myProfile.createdAt
          : true;
      if (fromInvite || ownerEarlier) {
        await recordUserReferrer(req.user.uid, {
          referred_by_uid: groupData.ownerId,
          referred_by_name: ownerData?.display_name || groupData.name || 'Group Host',
          referred_by_code: code,
          referral_type: 'group_invite',
        });
      }
    }

    const updated = await groupRef.get();
    recordUsageEvent({
      event_type: 'group_joined',
      uid: req.user.uid,
      actor_name: req.user.name,
      summary: `Joined group "${updated.data()?.name || code}"`,
    });
    res.json({ friend_group: await serializeFriendGroup(updated, req.user.uid) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- 1-on-1 Friends & Shareable Invite Links ---
function computePeerAlignment(myAssessment, peerAssessment) {
  if (!myAssessment?.ratings?.length || !peerAssessment?.ratings?.length) return null;
  const peerByIssue = new Map(
    peerAssessment.ratings.map((r) => [String(r.issue_id), Number(r.normalized_score)])
  );
  let diffSum = 0;
  let weightSum = 0;
  for (const r of myAssessment.ratings) {
    const peerNorm = peerByIssue.get(String(r.issue_id));
    if (peerNorm === undefined) continue;
    const w = Math.max(0, Number(r.weight) || 0);
    diffSum += Math.abs(Number(r.normalized_score) - peerNorm) * w;
    weightSum += w;
  }
  if (weightSum <= 0) return null;
  return Number(Math.max(0, Math.min(100, 100 - diffSum / weightSum)).toFixed(1));
}

async function serializeFriend(friendUid, myAssessment, connectedAt, requestedByMe = false) {
  const [userSnap, peerAssessment] = await Promise.all([
    db.collection('users').doc(friendUid).get(),
    latestAssessmentForUser(friendUid),
  ]);
  const u = userSnap.exists ? userSnap.data() : { display_name: 'Friend', share_code: '' };
  return {
    user_id: friendUid,
    display_name: u.display_name || 'Friend',
    share_code: u.share_code || '',
    latest_normalized_score: peerAssessment ? peerAssessment.total_normalized_score : null,
    spectrum_score: peerAssessment ? peerAssessment.spectrum_score : null,
    leaning_label: peerAssessment ? peerAssessment.leaning_label : null,
    alignment_pct: computePeerAlignment(myAssessment, peerAssessment),
    connected_at: connectedAt || null,
    requested_by_me: Boolean(requestedByMe),
  };
}

app.get('/api/v1/invite_preview', optionalAuth, async (req, res) => {
  try {
    const code = String(req.query.code || '').trim().toUpperCase();
    if (!code) return res.status(400).json({ error: 'Code is required' });

    if (/^CC-[A-Z0-9]{6}$/.test(code)) {
      const snap = await db
        .collection('users')
        .where('share_code', '==', code)
        .limit(1)
        .get();
      if (snap.empty) return res.status(404).json({ error: 'Invite code not found' });
      const u = snap.docs[0].data();
      return res.json({
        invite: {
          type: 'friend',
          code,
          display_name: u.display_name || 'A friend',
        },
      });
    }

    if (/^GRP-[A-Z0-9]{5}$/.test(code)) {
      const snap = await db
        .collection('friend_groups')
        .where('invite_code', '==', code)
        .limit(1)
        .get();
      if (snap.empty) return res.status(404).json({ error: 'Group invite code not found' });
      const g = snap.docs[0].data();
      return res.json({
        invite: {
          type: 'group',
          code,
          name: g.name,
          member_count: Array.isArray(g.memberIds) ? g.memberIds.length : 0,
        },
      });
    }

    return res.status(422).json({ error: 'Invalid invite code format' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/friends', requireAuth, async (req, res) => {
  try {
    const [snap, myAssessment] = await Promise.all([
      db.collection('friendships').where('userIds', 'array-contains', req.user.uid).get(),
      latestAssessmentForUser(req.user.uid),
    ]);

    const friends = await Promise.all(
      snap.docs.map(async (doc) => {
        const data = doc.data();
        const otherUid = (data.userIds || []).find((id) => id !== req.user.uid);
        if (!otherUid) return null;
        return serializeFriend(
          otherUid,
          myAssessment,
          data.createdAt,
          data.requestedBy === req.user.uid
        );
      })
    );

    const list = friends
      .filter(Boolean)
      .sort((a, b) => String(b.connected_at || '').localeCompare(String(a.connected_at || '')));

    res.json({ friends: list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/friends/connect', requireAuth, async (req, res) => {
  try {
    const myProfile = await ensureUserProfile(req.user);
    const code = String(req.body?.share_code || '').trim().toUpperCase();
    if (!/^CC-[A-Z0-9]{6}$/.test(code)) {
      return res.status(422).json({ error: 'Enter a valid personal share code (e.g. CC-7K9P2M)' });
    }

    const userSnap = await db
      .collection('users')
      .where('share_code', '==', code)
      .limit(1)
      .get();

    if (userSnap.empty) {
      return res.status(404).json({ error: 'No user found for that personal share code' });
    }

    const targetUid = userSnap.docs[0].id;
    const targetData = userSnap.docs[0].data() || {};
    if (targetUid === req.user.uid) {
      return res.status(422).json({ error: 'You cannot connect with your own share code' });
    }

    const sortedIds = [req.user.uid, targetUid].sort();
    const docId = `${sortedIds[0]}_${sortedIds[1]}`;
    const ref = db.collection('friendships').doc(docId);
    const existing = await ref.get();
    const now = new Date().toISOString();

    if (!existing.exists) {
      await ref.set({
        userIds: sortedIds,
        requestedBy: req.user.uid,
        status: 'accepted',
        createdAt: now,
      });
      recordUsageEvent({
        event_type: 'friend_connected',
        uid: req.user.uid,
        actor_name: req.user.name,
        summary: `Connected with ${targetData.display_name || code}`,
      });
    }

    if (!myProfile.referred_by_uid) {
      const fromInvite = Boolean(req.body?.from_invite);
      const targetEarlier =
        targetData.createdAt && myProfile.createdAt
          ? targetData.createdAt <= myProfile.createdAt
          : true;
      if (fromInvite || targetEarlier) {
        await recordUserReferrer(req.user.uid, {
          referred_by_uid: targetUid,
          referred_by_name: targetData.display_name || code,
          referred_by_code: code,
          referral_type: 'friend_invite',
        });
      }
    }

    const myAssessment = await latestAssessmentForUser(req.user.uid);
    const friend = await serializeFriend(
      targetUid,
      myAssessment,
      existing.exists ? existing.data().createdAt : now,
      existing.exists ? existing.data().requestedBy === req.user.uid : true
    );

    res.status(existing.exists ? 200 : 201).json({ friend });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/v1/friends/:friendUid', requireAuth, async (req, res) => {
  try {
    const friendUid = String(req.params.friendUid || '').trim();
    if (!friendUid || friendUid === req.user.uid) {
      return res.status(400).json({ error: 'Invalid friend ID' });
    }
    const sortedIds = [req.user.uid, friendUid].sort();
    const docId = `${sortedIds[0]}_${sortedIds[1]}`;
    const ref = db.collection('friendships').doc(docId);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Friend connection not found' });

    const data = snap.data();
    if (!Array.isArray(data.userIds) || !data.userIds.includes(req.user.uid)) {
      return res.status(403).json({ error: 'Not authorized to remove this connection' });
    }

    await ref.delete();
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Usage Telemetry & Admin Analytics Console API ---
app.post('/api/v1/events/visit', optionalAuth, (req, res) => {
  const visitPath = String(req.body?.path || '/').slice(0, 80);
  const referrerSource = String(req.body?.referrer_source || 'Direct').trim().slice(0, 120) || 'Direct';
  recordUsageEvent({
    event_type: 'app_visit',
    uid: req.user?.uid || '',
    actor_name: req.user?.name || 'Visitor',
    referrer_source: referrerSource,
    summary:
      referrerSource && referrerSource !== 'Direct'
        ? `Visited ${visitPath} (via ${referrerSource})`
        : `Visited ${visitPath}`,
  });
  res.status(204).end();
});

const LEANING_BANDS = [
  'Strongly Left',
  'Left-Leaning',
  'Center-Left',
  'Balanced / Center',
  'Center-Right',
  'Right-Leaning',
  'Strongly Right',
];

app.get('/api/v1/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureSeeded();

    const [
      usersSnap,
      assessmentsSnap,
      issuesSnap,
      candidatesSnap,
      friendshipsSnap,
      groupsSnap,
      eventsSnap,
    ] = await Promise.all([
      db.collection('users').get(),
      db.collection('assessments').get(),
      db.collection('issues').where('isDefault', '==', true).get(),
      db.collection('candidate_profiles').get(),
      db.collection('friendships').get(),
      db.collection('friend_groups').get(),
      db.collection('usage_events').get(),
    ]);

    const nowMs = Date.now();
    const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;
    const fourteenDaysAgoMs = nowMs - 14 * 24 * 60 * 60 * 1000;

    // Build 14-day UTC buckets
    const dailyMap = new Map();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(nowMs - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });
      dailyMap.set(key, {
        date: key,
        label,
        assessments: 0,
        new_users: 0,
        visits: 0,
        social: 0,
      });
    }

    // Index friendships and groups per user
    const friendCountByUid = new Map();
    for (const doc of friendshipsSnap.docs) {
      const ids = Array.isArray(doc.data().userIds) ? doc.data().userIds : [];
      for (const uid of ids) {
        friendCountByUid.set(uid, (friendCountByUid.get(uid) || 0) + 1);
      }
    }

    const groupCountByUid = new Map();
    for (const doc of groupsSnap.docs) {
      const ids = Array.isArray(doc.data().memberIds) ? doc.data().memberIds : [];
      for (const uid of ids) {
        groupCountByUid.set(uid, (groupCountByUid.get(uid) || 0) + 1);
      }
    }

    // Process assessments & issue rating statistics
    const assessmentsByUid = new Map();
    const issueStats = new Map();
    let totalScale5 = 0;
    let totalScale10 = 0;
    let assessments7d = 0;
    const activeUids7d = new Set();

    const allAssessments = assessmentsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    for (const a of allAssessments) {
      const uid = a.ownerId;
      if (uid) {
        if (!assessmentsByUid.has(uid)) assessmentsByUid.set(uid, []);
        assessmentsByUid.get(uid).push(a);
      }

      const tsStr = a.completed_at || a.created_at || '';
      const tsMs = tsStr ? Date.parse(tsStr) : 0;
      if (tsMs >= sevenDaysAgoMs) {
        assessments7d += 1;
        if (uid) activeUids7d.add(uid);
      }
      const dayKey = tsStr.slice(0, 10);
      if (dailyMap.has(dayKey)) {
        dailyMap.get(dayKey).assessments += 1;
      }

      for (const r of Array.isArray(a.ratings) ? a.ratings : []) {
        const iid = String(r.issue_id);
        if (!issueStats.has(iid)) {
          issueStats.set(iid, {
            times_rated: 0,
            norm_sum: 0,
            weight_sum: 0,
            scale_5_count: 0,
            scale_10_count: 0,
          });
        }
        const st = issueStats.get(iid);
        st.times_rated += 1;
        st.norm_sum += Number(r.normalized_score) || 0;
        st.weight_sum += Number(r.weight) || 0;
        if (Number(r.scale_max) === 10) {
          st.scale_10_count += 1;
          totalScale10 += 1;
        } else {
          st.scale_5_count += 1;
          totalScale5 += 1;
        }
      }
    }

    // Process usage events
    let visits14d = 0;
    const visitSourceCounts = new Map();
    const allEvents = eventsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    for (const ev of allEvents) {
      const tsStr = ev.createdAt || '';
      const tsMs = tsStr ? Date.parse(tsStr) : 0;
      if (tsMs >= sevenDaysAgoMs && ev.uid) {
        activeUids7d.add(ev.uid);
      }
      const dayKey = tsStr.slice(0, 10);
      const bucket = dailyMap.get(dayKey);
      if (ev.event_type === 'app_visit') {
        if (tsMs >= fourteenDaysAgoMs) {
          visits14d += 1;
          const src = ev.referrer_source || 'Direct';
          visitSourceCounts.set(src, (visitSourceCounts.get(src) || 0) + 1);
        }
        if (bucket) bucket.visits += 1;
      } else if (
        ['friend_connected', 'group_created', 'group_joined'].includes(ev.event_type)
      ) {
        if (bucket) bucket.social += 1;
      }
    }

    // Index raw user profiles by UID first for referrer lookups & historical inference
    const rawUserByUid = new Map(usersSnap.docs.map((d) => [d.id, d.data()]));

    // Historical fallback: infer inviter from earliest friendship or group joined when referred_by_uid was not yet stored
    const inferredReferrerByUid = new Map();
    const sortedFriendships = friendshipsSnap.docs
      .map((d) => d.data())
      .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    for (const f of sortedFriendships) {
      const requester = f.requestedBy;
      const ids = Array.isArray(f.userIds) ? f.userIds : [];
      if (!requester || ids.length !== 2 || inferredReferrerByUid.has(requester)) continue;
      const otherUid = ids.find((id) => id !== requester);
      if (!otherUid) continue;
      const reqUser = rawUserByUid.get(requester);
      const otherUser = rawUserByUid.get(otherUid);
      if (
        reqUser &&
        otherUser &&
        (!reqUser.createdAt || !otherUser.createdAt || otherUser.createdAt <= reqUser.createdAt)
      ) {
        inferredReferrerByUid.set(requester, {
          referred_by_uid: otherUid,
          referred_by_name: otherUser.display_name || 'Member',
          referred_by_code: otherUser.share_code || '',
          referral_type: 'friend_invite',
        });
      }
    }
    for (const doc of groupsSnap.docs) {
      const g = doc.data();
      const ownerId = g.ownerId;
      const ownerUser = ownerId ? rawUserByUid.get(ownerId) : null;
      const memberIds = Array.isArray(g.memberIds) ? g.memberIds : [];
      for (const memberUid of memberIds) {
        if (!ownerId || memberUid === ownerId || inferredReferrerByUid.has(memberUid)) continue;
        const memberUser = rawUserByUid.get(memberUid);
        if (
          memberUser &&
          ownerUser &&
          (!memberUser.createdAt || !ownerUser.createdAt || ownerUser.createdAt <= memberUser.createdAt)
        ) {
          inferredReferrerByUid.set(memberUid, {
            referred_by_uid: ownerId,
            referred_by_name: ownerUser.display_name || g.name || 'Group Host',
            referred_by_code: g.invite_code || '',
            referral_type: 'group_invite',
          });
        }
      }
    }

    // Process users directory & leaning distribution (using each user's latest evaluation)
    const usersById = new Map();
    const leaningCounts = new Map(LEANING_BANDS.map((b) => [b, 0]));
    const latestScores = [];
    const referralsByReferrerUid = new Map();
    const userSourceCounts = new Map();

    const usersList = usersSnap.docs.map((doc) => {
      const u = doc.data();
      const uid = doc.id;
      const userAssessments = (assessmentsByUid.get(uid) || []).sort((a, b) =>
        String(b.completed_at || '').localeCompare(String(a.completed_at || ''))
      );
      const latest = userAssessments[0] || null;

      if (latest) {
        latestScores.push(Number(latest.total_normalized_score));
        const band = latest.leaning_label || leaningLabel(latest.total_normalized_score);
        if (leaningCounts.has(band)) {
          leaningCounts.set(band, leaningCounts.get(band) + 1);
        }
      }

      const createdStr = u.createdAt || '';
      const dayKey = createdStr.slice(0, 10);
      if (dailyMap.has(dayKey)) {
        dailyMap.get(dayKey).new_users += 1;
      }
      if (createdStr && Date.parse(createdStr) >= sevenDaysAgoMs) {
        activeUids7d.add(uid);
      }

      const lastActive = [
        u.updatedAt || '',
        u.createdAt || '',
        latest?.completed_at || '',
      ]
        .filter(Boolean)
        .sort()
        .pop() || null;

      const fallbackRef = inferredReferrerByUid.get(uid) || null;
      const referredByUid = u.referred_by_uid || fallbackRef?.referred_by_uid || null;
      const referredByUser = referredByUid ? rawUserByUid.get(referredByUid) : null;
      const referredByName =
        u.referred_by_name ||
        referredByUser?.display_name ||
        fallbackRef?.referred_by_name ||
        null;
      const referredByCode =
        u.referred_by_code ||
        referredByUser?.share_code ||
        fallbackRef?.referred_by_code ||
        null;
      const referralType = u.referral_type || fallbackRef?.referral_type || null;

      const referrerSource =
        u.referrer_source ||
        (referralType === 'friend_invite'
          ? 'Friend Invite Link'
          : referralType === 'group_invite'
          ? 'Group Invite Link'
          : 'Direct');

      userSourceCounts.set(
        referrerSource,
        (userSourceCounts.get(referrerSource) || 0) + 1
      );

      if (referredByUid) {
        if (!referralsByReferrerUid.has(referredByUid)) {
          referralsByReferrerUid.set(referredByUid, []);
        }
        referralsByReferrerUid.get(referredByUid).push(u.display_name || 'Member');
      }

      const row = {
        uid,
        display_name: u.display_name || 'Member',
        email: u.email || '',
        auth_provider: u.auth_provider || 'google.com',
        share_code: u.share_code || '',
        referred_by_uid: referredByUid,
        referred_by_name: referredByName,
        referred_by_code: referredByCode,
        referral_type: referralType,
        referrer_source: referrerSource,
        referrer_url: u.referrer_url || '',
        referrals_count: 0,
        created_at: u.createdAt || null,
        last_active_at: lastActive,
        assessment_count: userAssessments.length,
        latest_normalized_score: latest ? Number(latest.total_normalized_score) : null,
        latest_leaning_label: latest ? latest.leaning_label : null,
        latest_assessment_at: latest ? latest.completed_at : null,
        friend_count: friendCountByUid.get(uid) || 0,
        group_count: groupCountByUid.get(uid) || 0,
        is_admin:
          Boolean(u.email) && String(u.email).toLowerCase() === ADMIN_EMAIL,
      };
      usersById.set(uid, row);
      return row;
    });

    for (const row of usersList) {
      row.referrals_count = (referralsByReferrerUid.get(row.uid) || []).length;
    }

    usersList.sort((a, b) =>
      String(b.last_active_at || '').localeCompare(String(a.last_active_at || ''))
    );

    const topReferrers = Array.from(referralsByReferrerUid.entries())
      .map(([refUid, referredNames]) => {
        const refUser = usersById.get(refUid);
        return {
          uid: refUid,
          display_name: refUser?.display_name || 'Member',
          share_code: refUser?.share_code || '',
          referral_count: referredNames.length,
          referred_users: referredNames.slice(0, 8),
        };
      })
      .sort((a, b) => b.referral_count - a.referral_count || a.display_name.localeCompare(b.display_name));

    const allSourceKeys = new Set([
      ...userSourceCounts.keys(),
      ...visitSourceCounts.keys(),
    ]);
    const totalUsersForPct = usersList.length || 1;
    const referrerSources = Array.from(allSourceKeys)
      .map((source) => {
        const userCount = userSourceCounts.get(source) || 0;
        const visitCount = visitSourceCounts.get(source) || 0;
        return {
          source,
          user_count: userCount,
          visit_count: visitCount,
          pct:
            usersList.length > 0
              ? Number(((userCount / totalUsersForPct) * 100).toFixed(1))
              : 0,
        };
      })
      .sort(
        (a, b) =>
          b.user_count - a.user_count ||
          b.visit_count - a.visit_count ||
          a.source.localeCompare(b.source)
      );

    const referredUsersCount = usersList.filter((u) => Boolean(u.referred_by_uid)).length;

    // Issue analytics
    const issueAnalytics = issuesSnap.docs
      .map((doc) => {
        const d = doc.data();
        const st = issueStats.get(doc.id) || {
          times_rated: 0,
          norm_sum: 0,
          weight_sum: 0,
          scale_5_count: 0,
          scale_10_count: 0,
        };
        return {
          id: doc.id,
          position: d.position || 999,
          title: d.title,
          category: d.category,
          summary: d.summary || '',
          left_label: d.left_label,
          right_label: d.right_label,
          source_attribution: d.source_attribution || '',
          active: d.active !== false,
          default_weight: d.default_weight,
          times_rated: st.times_rated,
          avg_normalized_score:
            st.times_rated > 0
              ? Number((st.norm_sum / st.times_rated).toFixed(1))
              : null,
          avg_user_weight:
            st.times_rated > 0
              ? Number((st.weight_sum / st.times_rated).toFixed(1))
              : null,
          scale_5_count: st.scale_5_count,
          scale_10_count: st.scale_10_count,
        };
      })
      .sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));

    // Friend groups overview
    const friendGroupsList = groupsSnap.docs
      .map((doc) => {
        const g = doc.data();
        const memberIds = Array.isArray(g.memberIds) ? g.memberIds : [];
        const members = memberIds.map((uid) => {
          const u = usersById.get(uid);
          return {
            uid,
            display_name: u?.display_name || 'Member',
            latest_normalized_score: u?.latest_normalized_score ?? null,
            leaning_label: u?.latest_leaning_label ?? null,
          };
        });
        const scored = members
          .map((m) => m.latest_normalized_score)
          .filter((v) => v !== null);
        const avg =
          scored.length > 0
            ? Number((scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(1))
            : null;
        return {
          id: doc.id,
          name: g.name,
          invite_code: g.invite_code,
          member_count: memberIds.length,
          average_normalized_score: avg,
          created_at: g.createdAt || null,
          members,
        };
      })
      .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

    // Recent activity feed (combine usage_events + backfill recent assessments/signups if events are sparse)
    let recentActivity = allEvents.map((e) => ({
      id: e.id,
      event_type: e.event_type,
      actor_name: e.actor_name || usersById.get(e.uid)?.display_name || 'Visitor',
      summary: e.summary || '',
      created_at: e.createdAt || '',
    }));

    if (recentActivity.length < 10) {
      const existingKeys = new Set(
        recentActivity.map((e) => `${e.event_type}:${e.created_at.slice(0, 19)}`)
      );
      for (const a of allAssessments) {
        const ts = a.completed_at || a.created_at || '';
        const key = `assessment_saved:${ts.slice(0, 19)}`;
        if (ts && !existingKeys.has(key)) {
          recentActivity.push({
            id: `assess-${a.id}`,
            event_type: 'assessment_saved',
            actor_name: usersById.get(a.ownerId)?.display_name || 'Member',
            summary: `${a.leaning_label} (${Number(a.total_normalized_score).toFixed(1)}/100 · ${a.rated_count} issues)`,
            created_at: ts,
          });
        }
      }
      for (const u of usersList) {
        if (u.created_at) {
          recentActivity.push({
            id: `user-${u.uid}`,
            event_type: 'user_joined',
            actor_name: u.display_name,
            summary: `Created account (${u.share_code})`,
            created_at: u.created_at,
          });
        }
      }
    }

    recentActivity = recentActivity
      .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
      .slice(0, 40);

    const totalRatings = totalScale5 + totalScale10;
    const customCandidatesCount = candidatesSnap.docs.filter(
      (d) => !d.data().is_sample
    ).length;

    const usersWithEval = usersList.filter((u) => u.assessment_count > 0).length;
    const communityAvg =
      latestScores.length > 0
        ? Number(
            (latestScores.reduce((a, b) => a + b, 0) / latestScores.length).toFixed(1)
          )
        : null;

    const leaningDistribution = LEANING_BANDS.map((band) => {
      const count = leaningCounts.get(band) || 0;
      const pct =
        latestScores.length > 0
          ? Number(((count / latestScores.length) * 100).toFixed(1))
          : 0;
      return { label: band, count, pct };
    });

    res.json({
      generated_at: new Date().toISOString(),
      kpis: {
        total_users: usersList.length,
        active_users_7d: activeUids7d.size,
        users_with_evaluations: usersWithEval,
        total_assessments: allAssessments.length,
        assessments_7d: assessments7d,
        avg_assessments_per_active_user:
          usersWithEval > 0
            ? Number((allAssessments.length / usersWithEval).toFixed(1))
            : 0,
        visible_issues: issueAnalytics.filter((i) => i.active).length,
        total_issues: issueAnalytics.length,
        total_friendships: friendshipsSnap.size,
        total_friend_groups: groupsSnap.size,
        referred_users_count: referredUsersCount,
        referred_users_pct:
          usersList.length > 0
            ? Number(((referredUsersCount / usersList.length) * 100).toFixed(1))
            : 0,
        custom_candidates: customCandidatesCount,
        total_visits_14d: visits14d,
        total_issue_ratings: totalRatings,
        scale_5_pct:
          totalRatings > 0 ? Number(((totalScale5 / totalRatings) * 100).toFixed(1)) : 0,
        scale_10_pct:
          totalRatings > 0 ? Number(((totalScale10 / totalRatings) * 100).toFixed(1)) : 0,
        community_avg_normalized: communityAvg,
        community_avg_label:
          communityAvg !== null ? leaningLabel(communityAvg) : null,
      },
      daily_series: Array.from(dailyMap.values()),
      leaning_distribution: leaningDistribution,
      top_referrers: topReferrers,
      referrer_sources: referrerSources,
      issue_analytics: issueAnalytics,
      users: usersList,
      friend_groups: friendGroupsList,
      recent_activity: recentActivity,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve built ReactJS frontend (no-cache on index.html for instant mobile/PWA updates)
const distDir = path.join(__dirname, 'frontend', 'dist');
app.use(
  express.static(distDir, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  })
);
app.get('/{*splat}', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found' });
  }
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`Civic Compass listening on http://localhost:${port}`);
});
