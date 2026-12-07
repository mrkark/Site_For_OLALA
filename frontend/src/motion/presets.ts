import type { Transition, Variants } from 'framer-motion';

export const craftSpring: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 26,
  mass: 0.9,
};

export const gentleEase: Transition = {
  duration: 0.55,
  ease: [0.22, 1, 0.36, 1],
};

export const fadeUpVariant: Variants = {
  hidden: { opacity: 0.01, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: gentleEase,
  },
};

export const staggerGridVariant: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};
