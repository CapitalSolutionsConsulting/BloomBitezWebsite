/**
 * Plays silent clips (video[data-reel]) only while they are on screen and pauses them when
 * scrolled away. With reduced motion they never autoplay; native controls let visitors start them.
 */
export function initAutoplayVideos(root: ParentNode = document) {
  const videos = root.querySelectorAll<HTMLVideoElement>('video[data-reel]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || !('IntersectionObserver' in window)) {
    videos.forEach((v) => {
      v.controls = true;
      v.preload = 'metadata';
    });
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) {
          v.play().catch(() => {
            v.controls = true;
          });
        } else {
          v.pause();
        }
      }
    },
    { threshold: 0.35 },
  );
  videos.forEach((v) => io.observe(v));
}
