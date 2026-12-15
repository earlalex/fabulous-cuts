// pages/education/education.js
import { contentDB } from '../../core/db.js';
import { store } from '../../core/store.js';
import { toast } from '../../utils/toast.js';
import { escapeHtml } from '../../utils/sanitize.js';
import {
  computeCourseStats,
  getCourseBadgeConfig,
  getCourseCertificateConfig
} from '../../core/achievements.js';

export async function initEducationPage() {
  console.log('[Education Page]: Initializing...');

  // 1. Load Customizable Hero Override
  try {
    const pageData = await contentDB.getCustomPageBySlug('education');
    if (pageData && pageData.hero) {
      const hero = pageData.hero;
      const heroSection = document.getElementById('education-hero');
      const titleEl = document.getElementById('edu-hero-title');
      const subtitleEl = document.getElementById('edu-hero-subtitle');
      const primaryCta = document.getElementById('edu-hero-primary-cta');
      const secondaryCta = document.getElementById('edu-hero-secondary-cta');

      if (heroSection) {
        if (hero.enabled === false) {
          heroSection.style.display = 'none';
        } else {
          heroSection.style.display = 'block';
          if (hero.backgroundGradient) {
            heroSection.style.background = hero.backgroundGradient;
          }
          if (hero.heroImageUrl) {
            heroSection.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url('${hero.heroImageUrl}')`;
            heroSection.style.backgroundSize = 'cover';
            heroSection.style.backgroundPosition = 'center';
          }
        }
      }

      if (titleEl && hero.title) titleEl.textContent = hero.title;
      if (subtitleEl && hero.subtitle) subtitleEl.textContent = hero.subtitle;

      if (primaryCta) {
        if (hero.primaryCtaText) primaryCta.textContent = hero.primaryCtaText;
        if (hero.primaryCtaUrl) primaryCta.setAttribute('href', hero.primaryCtaUrl);
      }
      if (secondaryCta) {
        if (hero.secondaryCtaText) secondaryCta.textContent = hero.secondaryCtaText;
        if (hero.secondaryCtaUrl) secondaryCta.setAttribute('href', hero.secondaryCtaUrl);
      }
    }
  } catch (err) {
    console.warn('[Education Page]: Hero loader failed.', err);
  }

  // 2. Load and Filter Interactive Course Cards with REAL Authenticated Progress
  const container = document.getElementById('education-courses-container');
  if (!container) return;

  try {
    const courses = await contentDB.getContentByType('education', 25);
    const user = store.state.user;

    if (!courses || courses.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 2rem; color: #a0aec0;">
          No education courses scheduled yet. Create some inside the backoffice (Admin → Products &amp; Courses → Courses).
        </div>
      `;
      return;
    }

    // Fetch real per-user progress, achievements, and certificates for authenticated learners
    const progressByCourse = new Map();
    let userAchievements = [];
    let userCertificates = [];

    if (user?.uid) {
      const [allProg, achs, certs] = await Promise.all([
        contentDB.getUserAllProgress(user.uid),
        contentDB.getUserAchievements(user.uid),
        contentDB.getUserCertificates(user.uid)
      ]);
      (allProg || []).forEach((p) => {
        if (p?.courseId) progressByCourse.set(p.courseId, p);
      });
      userAchievements = achs || [];
      userCertificates = certs || [];
    }

    const totalXp = userAchievements.reduce((sum, a) => sum + Number(a?.xp || 0), 0);

    const renderCourses = (skillFilter = 'all') => {
      const filtered = courses.filter(course => {
        if (skillFilter === 'all') return true;
        const tags = course.tags || [];
        return tags.some(t => String(t).toLowerCase() === skillFilter.toLowerCase());
      });

      const learnerBanner = user?.uid
        ? `
          <div style="grid-column: 1 / -1; background: linear-gradient(135deg, #eff6ff 0%, #f5f3ff 100%); border: 1px solid #bfdbfe; border-radius: 10px; padding: 1rem 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
            <div style="display: flex; align-items: center; gap: 1.25rem; flex-wrap: wrap;">
              <div>
                <span style="font-size: 0.72rem; text-transform: uppercase; font-weight: 800; color: #1e40af; letter-spacing: 0.5px;">Authenticated Learner Tracker</span>
                <div style="font-size: 1rem; font-weight: 800; color: #0f172a;">${escapeHtml(user.displayName || user.name || user.email)}</div>
              </div>
              <div style="display: flex; gap: 0.75rem; flex-wrap: wrap; font-size: 0.82rem; font-weight: 700;">
                <span style="background: #ffffff; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 20px; color: #1d4ed8;">⚡ ${totalXp} XP</span>
                <span style="background: #ffffff; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 20px; color: #b45309;">🏅 ${userAchievements.length} Badge${userAchievements.length === 1 ? '' : 's'}</span>
                <span style="background: #ffffff; border: 1px solid #cbd5e1; padding: 4px 10px; border-radius: 20px; color: #0f766e;">📜 ${userCertificates.length} Certificate${userCertificates.length === 1 ? '' : 's'}</span>
              </div>
            </div>
            <button type="button" id="btn-edu-open-achievements" style="padding: 8px 14px; background: #1e3a8a; color: white; border: none; border-radius: 6px; font-size: 0.82rem; font-weight: 700; cursor: pointer;">
              View My Achievements &amp; Certificates &rarr;
            </button>
          </div>
        `
        : '';

      if (filtered.length === 0) {
        container.innerHTML = learnerBanner + `<p style="grid-column:1/-1;text-align:center;color:#a0aec0;">No courses found matching this topic.</p>`;
        return;
      }

      container.innerHTML = learnerBanner + filtered.map(course => {
        const id = escapeHtml(course.id);
        const title = escapeHtml(course.title || 'Interactive Course');
        const description = escapeHtml(course.description || '');
        const tags = Array.isArray(course.tags) && course.tags.length > 0 ? course.tags : ['Education'];

        const prog = progressByCourse.get(course.id) || { completedLessons: [], h5pScores: {} };
        const stats = computeCourseStats(course, prog);
        const badgeCfg = getCourseBadgeConfig(course);
        const certCfg = getCourseCertificateConfig(course);
        const hasCert = userCertificates.some((c) => c.courseId === course.id);

        const tagsHtml = tags.map(tag => `
          <a href="/tag/${encodeURIComponent(tag)}" style="background: #edf2f7; color: #4a5568; font-size: 0.72rem; font-weight: bold; text-decoration: none; padding: 2px 6px; border-radius: 4px;" class="tag-chip">🏷️ ${escapeHtml(tag)}</a>
        `).join(' ');

        const rewardChips = `
          <div style="display: flex; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 1rem;">
            ${badgeCfg.enabled ? `<span style="font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 12px; background: #fefce8; color: #854d0e; border: 1px solid #fde047;">${escapeHtml(badgeCfg.icon)} ${escapeHtml(badgeCfg.title)} (+${badgeCfg.xp} XP)</span>` : ''}
            ${certCfg.enabled ? `<span style="font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 12px; background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4;">📜 ${hasCert ? 'Certificate Earned ✓' : 'Certificate Included'}</span>` : ''}
          </div>
        `;

        const progressLabel = user?.uid
          ? (stats.totalLessons > 0
              ? `${stats.percentage}% Complete (${stats.completedCount}/${stats.totalLessons} lessons)`
              : 'Curriculum Coming Soon')
          : `${stats.totalLessons} Lesson${stats.totalLessons === 1 ? '' : 's'} · Sign in to track progress`;

        const btnLabel = stats.isCompleted
          ? '🏆 Completed — Review & Certificate'
          : (stats.completedCount > 0 ? `▶ Continue Course (${stats.percentage}%)` : 'Start Course →');

        return `
          <div class="card" style="display: flex; flex-direction: column; justify-content: space-between; border: 1px solid var(--theme-color-border, #e2e8f0); border-radius: 8px; padding: 1.5rem; background: white; box-shadow: 0 4px 6px rgba(0,0,0,0.02); height: 100%;">
            <div>
              <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.75rem;">
                ${tagsHtml}
              </div>
              <h3 style="margin: 0 0 0.5rem 0; font-size: 1.25rem; font-weight: 800; color: var(--theme-color-text-primary, #1a202c);">${title}</h3>
              <p style="margin: 0 0 1rem 0; font-size: 0.9rem; color: var(--theme-color-text-secondary, #4a5568); line-height: 1.5; min-height: 3rem;">${description}</p>
              ${rewardChips}

              <!-- Real Progress Indicator -->
              <div style="margin-bottom: 1.5rem;">
                <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--theme-color-text-secondary); font-weight: bold; margin-bottom: 4px;">
                  <span>Course Progress</span>
                  <span>${escapeHtml(progressLabel)}</span>
                </div>
                <div style="height: 7px; background: #e2e8f0; border-radius: 4px; width: 100%; overflow: hidden;">
                  <div style="height: 100%; background: ${stats.isCompleted ? '#16a34a' : 'var(--theme-color-accent, #2b6cb0)'}; width: ${user?.uid ? stats.percentage : 0}%; transition: width 0.3s;"></div>
                </div>
              </div>
            </div>

            <button class="btn-primary btn-enroll" data-id="${id}" style="width: 100%; text-align: center; font-weight: bold; padding: 10px; border-radius: 6px; background: ${stats.isCompleted ? '#15803d' : 'var(--theme-color-primary, #2b6cb0)'}; color: white; border: none; cursor: pointer;">
              ${btnLabel}
            </button>
          </div>
        `;
      }).join('');

      document.getElementById('btn-edu-open-achievements')?.addEventListener('click', () => {
        sessionStorage.setItem('foundation_account_initial_tab', 'achievements');
        window.router?.navigateTo('/account');
      });

      container.querySelectorAll('.btn-enroll').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const cid = e.currentTarget.getAttribute('data-id');
          if (window.router) {
            window.router.navigateTo(`/detail?id=${encodeURIComponent(cid)}`);
          } else {
            window.location.href = `/detail?id=${encodeURIComponent(cid)}`;
          }
        });
      });
    };

    renderCourses('all');

    // Wire up dynamic skill category filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-btn').forEach(b => {
          b.classList.remove('active');
          b.style.background = 'white';
          b.style.color = 'var(--theme-color-text-secondary)';
        });
        e.target.classList.add('active');
        e.target.style.background = 'var(--theme-color-primary, #2b6cb0)';
        e.target.style.color = 'white';

        const filterSkill = e.target.getAttribute('data-skill');
        renderCourses(filterSkill);
      });
    });

  } catch (err) {
    console.error('[Education Page Grid]: Failed to load courses.', err);
    container.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#ef4444;">Error loading courses.</p>`;
  }
}
