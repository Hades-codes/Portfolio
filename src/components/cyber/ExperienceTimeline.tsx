import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import {
  CERTIFICATIONS,
  EDUCATION_INFO,
  EXPERIENCE_ENTRIES,
  EXTRACURRICULARS,
} from '../../data/profile';

interface TimelineMilestone {
  id: string;
  date: string;
  kind: string;
  title: string;
  subtitle: string;
  accent: string;
  summary: string;
  details: string[];
  technologies?: string[];
  outcome?: string;
}

export function ExperienceTimeline() {
  const milestones = useMemo<TimelineMilestone[]>(() => {
    const items: TimelineMilestone[] = [];

    // Independent active engineering milestone
    const independent = EXPERIENCE_ENTRIES.find((e) => e.type === 'verified-independent');
    if (independent) {
      items.push({
        id: independent.id,
        date: independent.dates,
        kind: 'Independent Build',
        title: independent.organization,
        subtitle: independent.role,
        accent: '#22D3EE',
        summary: independent.summary,
        details: independent.responsibilities,
        technologies: independent.technologies,
        outcome: independent.outcomes,
      });
    }

    // Verified Software Development Internship
    const intern = EXPERIENCE_ENTRIES.find((e) => e.type === 'verified-internship');
    if (intern) {
      items.push({
        id: intern.id,
        date: intern.dates,
        kind: 'Internship',
        title: intern.organization,
        subtitle: intern.role,
        accent: '#FF0033',
        summary: intern.summary,
        details: intern.responsibilities,
        technologies: intern.technologies,
        outcome: intern.outcomes,
      });
    }

    // Leadership & community milestone
    EXTRACURRICULARS.forEach((ex) => {
      items.push({
        id: ex.id,
        date: 'VIT Pune',
        kind: 'Leadership',
        title: ex.role,
        subtitle: 'Student Community',
        accent: '#F59E0B',
        summary: ex.detail,
        details: [],
      });
    });

    // Verified certifications combined cleanly as a milestone
    items.push({
      id: 'verified-certifications',
      date: 'Verified',
      kind: 'Certifications',
      title: 'Technical Credentials',
      subtitle: 'Resume-Verified Courses',
      accent: '#A855F7',
      summary: 'Completed industry-recognized training across Python programming, DevOps, and software engineering fundamentals.',
      details: CERTIFICATIONS.map((c) => `${c.title} — ${c.issuer}`),
    });

    // Undergraduate education milestone
    items.push({
      id: 'vit-education',
      date: EDUCATION_INFO.dates,
      kind: 'Education',
      title: EDUCATION_INFO.institution,
      subtitle: `${EDUCATION_INFO.degree} · ${EDUCATION_INFO.scoreLabel} ${EDUCATION_INFO.scoreValue}`,
      accent: '#34D399',
      summary: `Undergraduate engineering foundation in ${EDUCATION_INFO.location} spanning algorithms, databases, full-stack systems, and applied AI.`,
      details: [],
    });

    return items;
  }, []);

  const [openId, setOpenId] = useState<string | null>(
    milestones.find((m) => m.kind === 'Internship')?.id ?? milestones[0]?.id ?? null,
  );

  return (
    <div className="relative pl-7 sm:pl-9">
      {/* Animated vertical neon timeline spine */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'top' }}
        className="pointer-events-none absolute top-2 bottom-2 left-[11px] w-px bg-gradient-to-b from-[#22D3EE] via-[#FF0033] to-[#34D399] sm:left-[15px]"
      />

      <div className="space-y-4">
        {milestones.map((item, idx) => {
          const isOpen = openId === item.id;
          return (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.32, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              {/* Milestone node on timeline spine */}
              <button
                type="button"
                aria-label={`Toggle milestone: ${item.title}`}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                style={{
                  borderColor: item.accent,
                  backgroundColor: isOpen ? item.accent : '#090814',
                }}
                className="absolute top-4 -left-[22px] h-3.5 w-3.5 rounded-full border-2 transition-transform hover:scale-125 sm:-left-[27px]"
              />

              <div
                className={`border transition-colors ${
                  isOpen
                    ? 'border-white/25 bg-[#100D22]'
                    : 'border-white/10 bg-[#0C0A1B] hover:border-white/20'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start justify-between gap-3 p-4 text-left sm:p-5"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-mono-tabular text-[10px] tracking-[0.1em] uppercase">
                      <span style={{ color: item.accent }} className="font-bold">
                        {item.kind}
                      </span>
                      <span className="text-white/25">·</span>
                      <span className="text-[#CBD5E1]">{item.date}</span>
                    </p>
                    <h4 className="font-display mt-1 text-base font-bold text-white sm:text-lg">
                      {item.title}
                    </h4>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">{item.subtitle}</p>
                  </div>
                  <ChevronDown
                    className={`mt-1 h-4 w-4 shrink-0 text-[#A3AEC4] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#22D3EE]' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-white/10 px-4 pt-3 pb-4 sm:px-5 sm:pb-5">
                        <p className="text-sm leading-[1.6] text-[#CBD5E1]">{item.summary}</p>
                        {item.details.length > 0 && (
                          <ul className="mt-3 space-y-1.5 text-xs leading-[1.6] text-[#94A3B8]">
                            {item.details.map((d) => (
                              <li key={d}>— {d}</li>
                            ))}
                          </ul>
                        )}
                        {item.outcome && (
                          <p className="mt-3 text-xs leading-[1.55] text-[#E2E8F0]">
                            <span className="font-mono-tabular text-[#22D3EE]">Outcome:</span>{' '}
                            {item.outcome}
                          </p>
                        )}
                        {item.technologies && item.technologies.length > 0 && (
                          <p className="mt-3 font-mono-tabular text-[11px] text-[#22D3EE]">
                            {item.technologies.join(' · ')}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
