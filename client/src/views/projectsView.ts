import type { ProjectRecord } from '../types';

export function mountProjectsView(
  container: HTMLElement,
  projects: ProjectRecord[],
  onUpdateProgress: (id: string, nextPct: number) => Promise<void>
) {
  container.innerHTML = `
    <div class="rpg-window">
      <div style="font-size:1.1rem;font-weight:800;color:#facc15;margin-bottom:10px;">
        🏗️ 白山台生活實驗室・工作坊專案看板
      </div>
      <div class="card-list">
        ${projects
          .map(
            (p) => `
          <div class="sub-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <div>
                <span class="pill">${p.type}</span>
                <strong style="margin-left:8px;font-size:1rem;">${p.title}</strong>
              </div>
              <div class="controls-row">
                <button class="rpg-btn" data-proj="${p.id}" data-val="${Math.max(0, p.progressPct - 10)}">-10%</button>
                <strong style="min-width:48px;text-align:center;color:#facc15;">${p.progressPct}%</strong>
                <button class="rpg-btn primary" data-proj="${p.id}" data-val="${Math.min(100, p.progressPct + 10)}">+10%</button>
              </div>
            </div>
            <div style="font-size:0.84rem;color:#cbd5e1;margin:6px 0;">${p.description}</div>
            <div class="stat-bar-wrap"><div class="stat-bar-fill exp-fill" style="width:${p.progressPct}%"></div></div>
          </div>`
          )
          .join('')}
      </div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-proj]').forEach((btn) => {
    btn.onclick = () => void onUpdateProgress(btn.dataset.proj!, Number(btn.dataset.val));
  });
}
