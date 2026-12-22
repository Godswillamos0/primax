import { motion, type Variants } from 'motion/react';
import { cn } from '@/lib/utils';

const EASE = [0.22, 1, 0.36, 1] as const;

const word: Variants = {
  hidden: { y: '110%' },
  show: { y: 0, transition: { duration: 0.7, ease: EASE } },
};

/** Words rise out of a mask, one after another. Used for headings only. */
export function TextReveal({
  text,
  as = 'h2',
  className,
  delay = 0,
  onView = false,
}: {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  delay?: number;
  onView?: boolean;
}) {
  const Tag = motion[as];
  const trigger = onView
    ? { whileInView: 'show', viewport: { once: true, amount: 0.6 } }
    : { animate: 'show' };
  return (
    <Tag
      key={text}
      aria-label={text}
      className={cn('text-balance', className)}
      initial="hidden"
      variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: delay } } }}
      {...trigger}
    >
      {text.split(' ').map((w, i) => (
        <span key={i} aria-hidden="true">
          <span className="-mb-[0.18em] inline-block overflow-hidden pb-[0.18em] align-bottom">
            <motion.span className="inline-block" variants={word}>
              {w}
            </motion.span>
          </span>{' '}
        </span>
      ))}
    </Tag>
  );
}
