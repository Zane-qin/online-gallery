import { preloadImages } from './utils.js'; // Import utility function to preload images
import { flightBirdOne, flightBirdThree } from './bird-flight.js'; // Import both hummingbird flight options

gsap.registerPlugin(ScrollTrigger); // Register GSAP's ScrollTrigger plugin

// Lightweight character splitter (replaces the deprecated GSAP SplitText trial).
// Keeps the original per-character animations without any external dependency.
const splitChars = (element) => {
  if (!element) return { chars: [] };
  const text = element.textContent;
  element.textContent = '';
  const chars = [];
  for (const ch of text) {
    if (ch === '\n') { element.appendChild(document.createElement('br')); continue; }
    const span = document.createElement('span');
    span.style.display = 'inline-block';
    span.style.whiteSpace = 'pre';
    span.textContent = ch;
    element.appendChild(span);
    chars.push(span);
  }
  return { chars };
};

const grid = document.querySelector('.grid'); // Select the container that holds all grid items
const gridImages = grid.querySelectorAll('.grid__item-imgwrap'); // Select all elements with the class '.grid__item-imgwrap'

const marqueeInner = document.querySelector('.mark > .mark__inner'); // Select the inner element of the marquee

const textElement = document.querySelector('.text'); // Select the text element
var splitTextEl = splitChars(textElement); // Split the text into individual characters for animation

const gridFull = document.querySelector('.grid--full'); // Select the full grid container

const creditsTexts = document.querySelectorAll('.credits'); // Select all elements with the class '.credits'

// Helper function to determine if the element is on the left or right side of the viewport
const isLeftSide = (element) => {
  const elementCenter = element.getBoundingClientRect().left + element.offsetWidth / 2; // Calculate the center of the element
  const viewportCenter = window.innerWidth / 2; // Calculate the center of the viewport
  return elementCenter < viewportCenter; // Return true if the element's center is to the left of the viewport's center
};

// Function to animate the grid items as they scroll into and out of view
const animateScrollGrid = () => {
  gridImages.forEach(imageWrap => {
    const imgEl = imageWrap.querySelector('.grid__item-img'); // Select the image element inside the grid item
    const leftSide = isLeftSide(imageWrap); // Check if the element is on the left side of the viewport

    // Create a GSAP timeline with ScrollTrigger for each grid item
    gsap.timeline({
      scrollTrigger: {
        trigger: imageWrap,               // Trigger the animation when this element enters the viewport
        start: 'top bottom+=10%',         // Start when the top of the element is 10% past the bottom of the viewport
        end: 'bottom top-=25%',           // End when the bottom of the element is 25% past the top of the viewport
        scrub: true,                      // Smooth scrub animation
      }
    })
    .from(imageWrap, {
      // Initial state when the element enters the viewport
      startAt: { filter: 'blur(0px) brightness(100%) contrast(100%)' }, // Ensure no blur or brightness adjustments at the start
      z: 300,                             // Translate the item 300px closer on the Z-axis
      rotateX: 70,                        // Start with a rotation of 70 degrees on the X-axis
      rotateZ: leftSide ? 5 : -5,         // Rotate 5 degrees if on the left, -5 degrees if on the right
      xPercent: leftSide ? -40 : 40,      // Horizontal translation: -40% if on the left, 40% if on the right
      skewX: leftSide ? -20 : 20,         // Skew the element on the X-axis
      yPercent: 100,                      // Start with the element below the viewport
      filter: 'blur(7px) brightness(0%) contrast(400%)', // Start with a blur, low brightness, and high contrast
      ease: 'sine',                       
    })
    .to(imageWrap, {
      // Animation when the element exits the viewport
      z: 300,                             // Move back to original Z-translation (300px)
      rotateX: -50,                       // Rotate -50 degrees on the X-axis
      rotateZ: leftSide ? -1 : 1,         // Slightly rotate on the Z-axis (-1 or 1 depending on side)
      xPercent: leftSide ? -20 : 20,      // Move slightly left (-20%) or right (20%) on exit
      skewX: leftSide ? 10 : -10,         // Skew slightly on exit
      filter: 'blur(4px) brightness(0%) contrast(500%)', // Add blur and reduce brightness on exit
      ease: 'sine.in',                    
    })
    .from(imgEl, {
      // Additional animation on the image itself (scale along the Y-axis)
      scaleY: 1.8,                        // Scale Y-axis by 1.8
      ease: 'sine',                       
    }, 0)
    .to(imgEl, {
      scaleY: 1.8,                        // Return to normal scaling
      ease: 'sine.in'                     
    }, '>');
  });
};

// Function to animate the horizontal marquee as the user scrolls
const animateMarquee = () => {
  if (!marqueeInner) return; // The scrolling name marquee has been removed
  gsap.timeline({
    scrollTrigger: {
      trigger: grid,                     // Trigger the animation based on the grid's position
      start: 'top bottom',               // Start the animation when the top of the grid is at the bottom of the viewport
      end: 'bottom top',                 // End the animation when the bottom of the grid is at the top of the viewport
      scrub: true,                       // Smooth scrub
    }
  })
  .fromTo(marqueeInner, {
    x: '100vw'                           // Start the marquee off-screen to the right
  }, {
    x: '-100%',                          // Move the marquee to the left (completely across the screen)
    ease: 'sine',
  });
};

// Function to animate text (split into characters) as it scrolls into view
const animateTextElement = () => {
  gsap.timeline({
    scrollTrigger: {
      trigger: textElement,              // Trigger the animation when the text element enters the viewport
      start: 'top bottom',               // Start when the top of the text hits the bottom of the viewport
      end: 'center center-=25%',         // End when the center of the text is near the center of the viewport
      scrub: true,                       // Smooth scrub
    }
  })
  .from(splitTextEl.chars, {
    // Animate each character individually
    ease: 'sine',
    yPercent: 300,                       // Move characters from below the viewport
    autoAlpha: 0,                        // Start with opacity 0
    stagger: {                           // Stagger the animation for each character
      each: 0.04,                        // 0.04 seconds between each character's animation
      from: 'center'                     // Animate characters from the center outward
    }
  });
};

// Function to animate the full grid with staggered delays per column
const gridFullTimelines = []; // Keep timelines so they can be rebuilt when the column count changes

const buildGridFullAnimation = () => {
  gridFullTimelines.forEach(timeline => timeline.scrollTrigger && timeline.scrollTrigger.kill());
  gridFullTimelines.length = 0;
  gsap.set(gridFull.querySelectorAll('.grid__item'), { clearProps: 'transform,opacity,visibility' });

  const gridFullItems = gridFull.querySelectorAll('.grid__item'); // Select all items in the full grid

  // Calculate the number of columns in the grid--full
  const numColumns = getComputedStyle(gridFull).getPropertyValue('grid-template-columns').split(' ').filter(Boolean).length;
  const middleColumnIndex = Math.floor((numColumns - 1) / 2); // Find the index of the center column

  // Organize items by columns
  const columns = Array.from({ length: numColumns }, () => []); // Initialize empty arrays for each column
  gridFullItems.forEach((item, index) => {
    const columnIndex = index % numColumns; // Determine which column the item belongs to
    columns[columnIndex].push(item); // Add the item to the respective column
  });

  // Animate each column, starting from the center column, with staggered delays for adjacent columns
  columns.forEach((columnItems, columnIndex) => {
    const delayFactor = Math.abs(columnIndex - middleColumnIndex) * 0.2; // Delay based on distance from the center

    // GSAP timeline for the entire column
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: gridFull,               // Trigger the animation when the full grid section comes into view
        start: 'top bottom',             // Start when the top of the grid hits the bottom of the viewport
        end: 'center center',            // End when the bottom of the grid hits the center of the viewport
        scrub: true,                     // Smooth scrub
      }
    });
    gridFullTimelines.push(timeline);

    timeline
    .from(columnItems, {
      // Animate the column items into view
      yPercent: 450,                     // Start with items far below the viewport
      autoAlpha: 0,                      // Fade in from opacity 0
      delay: delayFactor,                // Delay based on distance from the center
      ease: 'sine',
    })
    .from(columnItems.map(item => item.querySelector('.grid__item-img')), {
      // Apply rotation to the images inside each grid item
      transformOrigin: '50% 0%',          // Set the transform origin for the 3D effect
      ease: 'sine',
    }, 0); // Start the rotation at the same time as the translation
  });
};

const animateGridFull = () => {
  buildGridFullAnimation();
  // Rebuild column grouping only when the responsive column count actually changes.
  let lastColumns = getComputedStyle(gridFull).getPropertyValue('grid-template-columns').split(' ').filter(Boolean).length;
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const currentColumns = getComputedStyle(gridFull).getPropertyValue('grid-template-columns').split(' ').filter(Boolean).length;
      if (currentColumns !== lastColumns) {
        lastColumns = currentColumns;
        buildGridFullAnimation();
        ScrollTrigger.refresh();
      }
    }, 200);
  });
};

const animateOutro = () => {
  const outro = document.querySelector('.outro');
  if (!outro) return;
  const items = outro.querySelectorAll('.outro__line, .outro__title');
  gsap.fromTo(items, {
    y: 38,
    opacity: 0
  }, {
    y: 0,
    opacity: 1,
    duration: 1.1,
    ease: 'power3.out',
    stagger: 0.12,
    immediateRender: false,
    scrollTrigger: {
      trigger: outro,
      start: 'top 78%',
      toggleActions: 'play none none reverse'
    }
  });
};

const animateCredits = () => {
  creditsTexts.forEach(creditsText => {
    const splitCredits = splitChars(creditsText); // Split each credits text into characters

    // GSAP timeline for the credits animation
    gsap.timeline({
      scrollTrigger: {
        trigger: creditsText,              // Trigger the animation for each credits element
        start: 'top bottom',               // Start when the top of the element hits the bottom of the viewport
        end: 'clamp(bottom top)',          // End when the bottom of the element hits the top of the viewport
        scrub: true,                       // Smooth scrub as you scroll
      }
    })
    .fromTo(splitCredits.chars, {
      x: (index) => index * 80 - ((splitCredits.chars.length * 80) / 2),  // Start with extra spacing between characters, centered
    }, {
      x: 0,                               // Animate the characters back to their original position
      ease: 'sine'
    });
  });
};


// The index of works: head settles, rows come up one after another
const animateWorks = () => {
  const works = document.querySelector('.works');
  if (!works) return;

  gsap.fromTo(works.querySelectorAll('.works__eyebrow, .works__title, .works__note'), {
    y: 26,
    opacity: 0
  }, {
    y: 0,
    opacity: 1,
    duration: 0.95,
    ease: 'power3.out',
    stagger: 0.1,
    immediateRender: false,
    scrollTrigger: {
      trigger: works,
      start: 'top 78%',
      toggleActions: 'play none none reverse'
    }
  });

  gsap.fromTo(works.querySelectorAll('.works__row'), {
    y: 34,
    opacity: 0
  }, {
    y: 0,
    opacity: 1,
    duration: 0.9,
    ease: 'power3.out',
    stagger: 0.12,
    immediateRender: false,
    scrollTrigger: {
      trigger: works.querySelector('.works__list'),
      start: 'top 85%',
      toggleActions: 'play none none reverse'
    }
  });
};


// The ring under the title glides down to the wall instead of jumping to it.
const scrollCue = document.querySelector('.outro__scroll');
if (scrollCue) {
  scrollCue.addEventListener('click', (event) => {
    const wall = document.getElementById('wall');
    if (!wall) return; // let the browser follow the href
    event.preventDefault();
    if (window.lenisInstance) {
      window.lenisInstance.scrollTo(wall, { offset: 0 });
    } else {
      wall.scrollIntoView({ behavior: 'smooth' });
    }
  });
}

// Remember where the visitor left the wall, so the artwork page's "返回"
// can bring them back to the very picture they clicked.
const RETURN_KEY = 'hummingbird:return';

const rememberPosition = () => {
  try {
    sessionStorage.setItem(RETURN_KEY, String(Math.round(window.scrollY || window.pageYOffset || 0)));
  } catch (err) {
    /* private mode — history still works, just without the exact offset */
  }
};

document.querySelectorAll('.grid__item-link, .works__link').forEach((link) => {
  link.addEventListener('click', rememberPosition);
  link.addEventListener('auxclick', rememberPosition);
});

const savedPosition = () => {
  try {
    return parseInt(sessionStorage.getItem(RETURN_KEY) || '0', 10) || 0;
  } catch (err) {
    return 0;
  }
};

const isReturning = () => {
  const entry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  return !!entry && entry.type === 'back_forward';
};

const settleScroll = () => {
  const top = isReturning() ? savedPosition() : 0;
  if (window.lenisInstance) {
    window.lenisInstance.scrollTo(top, { immediate: true, force: true });
  } else {
    window.scrollTo(0, top);
  }
};

// Main initialization function
const init = () => {
  animateScrollGrid();    // Animate the grid items on scroll
  animateMarquee();       // Animate the marquee on scroll
  animateTextElement();   // Animate the split text on scroll
  animateGridFull();      // Animate the full grid with staggered delay
  animateCredits();       // Call the credits animation
  animateWorks();         // Reveal the index of works
  animateOutro();         // Reveal the closing screen line by line
  if (document.body.dataset.birdMode === 'three') {
    flightBirdThree();    // Launch the three-bird flock
  } else {
    flightBirdOne();      // Launch the single bird
  }
};

// Preload images and initialize animations after the images have loaded
// The first screen is type only, so there is nothing worth waiting for:
// reveal right away and let the wall's pictures stream in behind it.
const firstScreenReady = new Promise((resolve) => window.setTimeout(resolve, 400));

Promise.race([preloadImages('.grid__item-img'), firstScreenReady]).then(() => {
  document.body.classList.remove('loading'); // Remove the 'loading' class from the body
  init(); // Initialize the animations
  settleScroll(); // Top on a fresh visit, the same picture on the way back
  // Fonts and freshly laid-out rows can shift the height; settle once more.
  window.setTimeout(() => {
    ScrollTrigger.refresh();
    settleScroll();
  }, 260);
});
