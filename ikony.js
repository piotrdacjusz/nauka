// Ikony tuszem: jedna kreska, ten sam rozmiar, viewBox 48×48
const IKONY = {
  kartka: '<path d="M13 6h16l8 8v28H13z"/><path d="M29 6v8h8"/><path d="M18 22h14M18 28h14M18 34h9"/>',
  rzut: '<path d="M10 6v22h30V6"/><path d="M10 28 4 40h30l6-12"/><circle cx="25" cy="15" r="1.8" fill="currentColor"/><path d="M25 17v11l-4 7" stroke-dasharray="2.5 3"/>',
  kolba: '<path d="M18 6h12M20.5 6v12.5L10 37.5c-1.2 2.4.3 4.5 3 4.5h22c2.7 0 4.2-2.1 3-4.5L27.5 18.5V6"/><path d="M13.5 31c3.5-1.6 6.5 1.4 10.5 0s6.5-1.5 10.5 0"/><circle cx="21" cy="36.5" r="1.3"/><circle cx="27.5" cy="35" r="1"/>',
  matma: '<path d="M6 40h36M9 43V6"/><path d="M12 37c7-1 11-8 15-16s8-11 13-11"/><path d="M15 33 37 15" stroke-dasharray="2.5 3"/><circle cx="25.5" cy="24" r="1.8" fill="currentColor"/>',
  cyrkiel: '<circle cx="24" cy="7.5" r="2.6"/><path d="M22.6 10 13 39M25.4 10 35 39"/><path d="M17 26h14"/><path d="M8.5 37c9 7 22 7 31 0" stroke-dasharray="2.5 3"/>',
  kask: '<path d="M5.5 33.5c12 3.4 25 3.4 37 0"/><path d="M10.5 33c0-12 5.8-19.5 13.5-19.5S37.5 21 37.5 33"/><path d="M21 14v11M27 14v11"/>',
  laptop: '<path d="M11 11.5h26V30H11z"/><path d="M5 34.5h38l-2.5 4H7.5z"/><path d="M16 18h10M16 23h15"/>',
  paragraf: '<circle cx="24" cy="24" r="17"/><path d="M30 18.5a8 8 0 1 0 0 11"/>',
  klaps: '<path d="M8 21h32v19H8z"/><path d="M8 21 6.6 13.2 37.5 7.8 39 15.6"/><path d="m14 12 5 8M22 10.6l5 8M30 9.2l5 8"/>',
  wstecz: '<path d="M29 10 15 24l14 14"/>',
  kopia: '<path d="M14 8h15l7 7v25H14z"/><path d="M29 8v7h7"/><path d="M19 25l5 5 5-5M24 30V18"/>',
  ok: '<path d="m12 25 8 8 16-18"/>'
};
function ikona(n, kl = "") {
  return `<svg class="ik ${kl}" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${IKONY[n] || ""}</svg>`;
}
