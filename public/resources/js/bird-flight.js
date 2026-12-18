// Two hummingbird flight options: one bird across the whole site, or a three-bird flock.
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const startVideo = (bird, { offset = 0, rate = 1 } = {}) => {
  if (!bird) return;
  const video = bird.querySelector('video');
  if (!video) return;
  video.muted = true;
  const play = () => {
    try { video.currentTime = offset; } catch (error) { /* metadata not ready */ }
    video.playbackRate = rate;
    video.play().catch(() => {});
  };
  if (video.readyState >= 1) play();
  else video.addEventListener('loadedmetadata', play, { once: true });
};

// A gentle route that weaves through every section of the page.
const route = [
  [0.30, 0.58, -8],
  [0.66, 0.28, 8],
  [0.24, 0.46, -10],
  [0.76, 0.62, 10],
  [0.36, 0.30, -6],
  [0.70, 0.48, 8],
  [0.28, 0.68, -10],
  [0.62, 0.34, 6]
];

// Option 1: one hummingbird flying through the entire page.
const flightBirdOne = () => {
  if (reduceMotion()) return;
  const bird = document.querySelector('.bird-1');
  if (!bird) return;
  startVideo(bird, { offset: 1.2, rate: 0.92 });

  const vw = (value) => window.innerWidth * value;
  const vh = (value) => window.innerHeight * value;
  const point = (index) => route[index];

  gsap.set(bird, {
    x: () => vw(point(0)[0]),
    y: () => vh(point(0)[1]),
    rotation: point(0)[2],
    scale: 1,
    opacity: 0.94,
    transformOrigin: '50% 50%'
  });

  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.1,
      invalidateOnRefresh: true
    }
  });

  for (let i = 1; i < route.length; i += 1) {
    const target = point(i);
    timeline.to(bird, {
      x: () => vw(target[0]),
      y: () => vh(target[1]),
      rotation: target[2],
      scale: i % 2 === 0 ? 0.97 : 1.03,
      duration: 1,
      ease: 'sine.inOut'
    });
  }

  ScrollTrigger.addEventListener('refresh', () => timeline.invalidate());
};

// Option 2 (three-bird page): a single hummingbird that flies through the page and lands at the end.
const flightBirdThree = () => {
  if (reduceMotion()) return;

  const birds = [
    { el: document.querySelector('.bird-lead'), offset: 0.0, rate: 1.00, opacity: 0.95, scale: 1.00, lag: 0.00, dx: 0, dy: 0, land: [0.5, 0.74] }
  ].filter((item) => item.el);

  if (!birds.length) return;

  const vw = (value) => window.innerWidth * value;
  const vh = (value) => window.innerHeight * value;

  birds.forEach((bird) => {
    bird.video = bird.el.querySelector('video');
    bird.still = bird.el.querySelector('.bird-still');
    startVideo(bird.el, { offset: bird.offset, rate: bird.rate });
    gsap.set(bird.el, {
      x: () => vw(route[0][0] + bird.dx),
      y: () => vh(route[0][1] + bird.dy),
      rotation: route[0][2],
      scale: bird.scale,
      opacity: bird.opacity,
      transformOrigin: '50% 50%'
    });
    if (bird.still) gsap.set(bird.still, { opacity: 0 });
  });

  let landed = false;
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (self.progress > 0.86 && !landed) {
          landed = true;
          birds.forEach((bird) => {
            if (bird.video) bird.video.pause();
          });
        } else if (self.progress <= 0.86 && landed) {
          landed = false;
          birds.forEach((bird) => {
            if (bird.video) bird.video.play().catch(() => {});
          });
        }
      }
    }
  });

  for (let i = 1; i < route.length; i += 1) {
    const target = route[i];
    birds.forEach((bird) => {
      timeline.to(bird.el, {
        x: () => vw(target[0] + bird.dx),
        y: () => vh(target[1] + bird.dy),
        rotation: target[2],
        scale: bird.scale * (i % 2 === 0 ? 0.97 : 1.03),
        duration: 1,
        ease: 'sine.inOut'
      }, i - 1 + bird.lag);
    });
  }

  // At the very end, the bird slows down and settles to a gentle landing.
  birds.forEach((bird) => {
    const start = 7.05 + bird.lag;
    timeline.to(bird.el, {
      x: () => vw(bird.land[0]),
      y: () => vh(bird.land[1]),
      rotation: 0,
      scale: bird.scale * 0.92,
      duration: 1.1,
      ease: 'sine.out'
    }, start);

    if (bird.video) {
      timeline.to(bird.video, { opacity: 0, duration: 0.45, ease: 'none' }, start + 0.5);
    }
    if (bird.still) {
      timeline.to(bird.still, { opacity: 1, duration: 0.45, ease: 'none' }, start + 0.5);
    }
  });

  ScrollTrigger.addEventListener('refresh', () => timeline.invalidate());
};

export { flightBirdOne, flightBirdThree };
