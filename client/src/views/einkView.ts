import type { EinkCardPayload } from '../types';
import { renderEinkGuildCard } from '../pixel/einkRenderer';

export function mountEinkView(
  container: HTMLElement,
  card: EinkCardPayload,
  onRefresh: () => Promise<void>
) {
  let zoom = 2;

  container.innerHTML = `
    <div class="rpg-window" style="text-align:center;">
      <div style="font-size:1.1rem;font-weight:800;color:#facc15;margin-bottom:6px;">
        🪪 E-Ink 電子紙冒險者公會卡模擬器（296 × 128 px 四灰階）
      </div>
      <div style="font-size:0.84rem;color:#cbd5e1;margin-bottom:14px;">
        對應 Phase 2 ESP32-S3 + 2.9 吋電子紙實體名牌畫面；感應打卡或同步時會模擬電子紙黑白反相刷新。
      </div>

      <div class="eink-bezel" id="eink-bezel">
        <canvas id="eink-canvas" class="pixel-canvas" style="width:592px;height:256px;border-color:#475569;"></canvas>
      </div>

      <div class="controls-row" style="justify-content:center;margin-top:16px;">
        <button class="rpg-btn primary" id="eink-sync">🔄 模擬 E-Ink 刷新同步</button>
        <button class="rpg-btn" id="eink-zoom">縮放：2× (592×256)</button>
        <button class="rpg-btn warn" id="eink-dl">⬇️ 下載 296×128 四灰階 PNG</button>
      </div>

      <div class="sub-card" style="max-width:620px;margin:16px auto 0;text-align:left;font-size:0.8rem;">
        <strong>硬體 API 端點（Phase 2 ESP32 直接串接）：</strong>
        <code>GET /api/eink/${card.userId}/card</code><br/>
        <span style="color:#cbd5e1;">目前同步角色：${card.displayName}｜技能數：${card.skillCount}｜${card.deviceBonusLabel}</span>
      </div>
    </div>
  `;

  const canvas = container.querySelector<HTMLCanvasElement>('#eink-canvas')!;
  const zoomBtn = container.querySelector<HTMLButtonElement>('#eink-zoom')!;
  renderEinkGuildCard(canvas, card);

  zoomBtn.onclick = () => {
    zoom = zoom === 2 ? 1 : 2;
    canvas.style.width = `${296 * zoom}px`;
    canvas.style.height = `${128 * zoom}px`;
    zoomBtn.textContent = `縮放：${zoom}× (${296 * zoom}×${128 * zoom})`;
  };

  container.querySelector<HTMLButtonElement>('#eink-sync')!.onclick = async () => {
    canvas.classList.add('eink-flash');
    await new Promise((r) => setTimeout(r, 180));
    canvas.classList.remove('eink-flash');
    await new Promise((r) => setTimeout(r, 90));
    canvas.classList.add('eink-flash');
    await new Promise((r) => setTimeout(r, 140));
    canvas.classList.remove('eink-flash');
    await onRefresh();
  };

  container.querySelector<HTMLButtonElement>('#eink-dl')!.onclick = () => {
    const link = document.createElement('a');
    link.download = `kaga-me-eink-${card.userId}-296x128.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };
}
