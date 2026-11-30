/**
 * Development only. Boxi (Heavyweight) is a trial until a Web licence is
 * bought: its licence allows evaluation only, so it is never in the repo or
 * on the live site. If the trial file is present in the git-ignored
 * prototypes/local-fonts/, the poster headers use it; otherwise nothing
 * changes. Once licensed, Boxi gets a normal @font-face and this goes.
 */
export async function loadPosterTrial(): Promise<void> {
  if (!import.meta.env.DEV || typeof FontFace === 'undefined') return;
  try {
    const face = new FontFace('Boxi', 'url(/prototypes/local-fonts/HWBoxiTRIALVF.woff2)', { weight: '400', stretch: '0% 1000%' });
    document.fonts.add(await face.load());
    document.documentElement.classList.add('poster-boxi');
  } catch {
    // No trial file: keep today's display face.
  }
}
