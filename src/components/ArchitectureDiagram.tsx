import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { uiAudio } from '../audio/uiAudio';
import { MOTION_DURATION, MOTION_EASE } from '../motion/motionTokens';
import type { ProjectArchitectureEdge, ProjectArchitectureNode } from '../data/projects';

interface ArchitectureDiagramProps {
  nodes: ProjectArchitectureNode[];
  edges: ProjectArchitectureEdge[];
  accentHex: string;
  secondaryHex: string;
  disclaimer: string;
  projectTitle: string;
}

export function ArchitectureDiagram({
  nodes,
  edges,
  accentHex,
  secondaryHex,
  disclaimer,
  projectTitle,
}: ArchitectureDiagramProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeId = hoveredId ?? selectedId;
  const selectedNode = nodes.find((n) => n.id === activeId) ?? nodes[0];

  return (
    <div className="border border-white/[0.11] bg-[#0C0E14]">
      {/* Diagram Header */}
      <div className="flex flex-col gap-2 border-b border-white/[0.09] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-mono-tabular text-[11px] tracking-[0.12em] text-[#9BA2B4] uppercase">
          Interactive System Flow · {projectTitle}
        </span>
        <span className="text-[11px] text-[#6E7588]">
          Hover or select any stage to inspect
        </span>
      </div>

      {/* Progressive Scroll-Revealed Interactive Node Graph */}
      <div className="p-5 md:p-7">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4 lg:items-stretch">
          {nodes.map((node, index) => {
            const isSelected = node.id === selectedNode?.id;
            const outgoingEdge = edges.find((e) => e.from === node.id);

            return (
              <motion.div
                key={node.id}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  delay: reducedMotion ? 0 : index * 0.08,
                  duration: 0.36,
                  ease: MOTION_EASE.expo,
                }}
                className="relative flex flex-col"
              >
                <button
                  type="button"
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    uiAudio.playTick();
                    setSelectedId(node.id);
                  }}
                  aria-pressed={isSelected}
                  className={`group flex h-full flex-col justify-between border p-4 text-left transition-all duration-200 sm:p-5 ${
                    isSelected
                      ? 'bg-[#151924]'
                      : 'border-white/[0.1] bg-[#090B10] hover:border-white/25 hover:bg-[#10131C]'
                  }`}
                  style={
                    isSelected
                      ? { borderColor: accentHex, boxShadow: `0 0 18px ${accentHex}24` }
                      : undefined
                  }
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono-tabular text-[11px]"
                        style={{ color: isSelected ? accentHex : '#6E7588' }}
                      >
                        Stage {node.phase}
                      </span>
                      <span className="font-mono-tabular text-[10px] tracking-[0.08em] text-[#6E7588] uppercase">
                        {node.layer}
                      </span>
                    </div>

                    <h4 className="font-display mt-3 text-base font-medium leading-[1.2] text-[#F2F3F7] sm:text-lg">
                      {node.label}
                    </h4>
                  </div>

                  <p className="mt-4 text-xs leading-[1.55] text-[#9BA2B4]">
                    {outgoingEdge?.label ? `→ ${outgoingEdge.label}` : 'Pipeline output'}
                  </p>
                </button>

                {/* Animated connector arrow + flowing data packet on desktop */}
                {index < nodes.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none hidden lg:flex lg:items-center lg:justify-center lg:absolute lg:top-1/2 lg:-right-4 lg:z-10 lg:w-4 lg:-translate-y-1/2"
                  >
                    <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
                      <line
                        x1="0"
                        y1="6"
                        x2="13"
                        y2="6"
                        stroke={isSelected ? accentHex : secondaryHex}
                        strokeOpacity={isSelected ? 0.95 : 0.45}
                        strokeWidth="1.5"
                      />
                      <path
                        d="M9 2L14 6L9 10"
                        stroke={isSelected ? accentHex : secondaryHex}
                        strokeOpacity={isSelected ? 0.95 : 0.45}
                        strokeWidth="1.5"
                      />
                      {!reducedMotion && (
                        <motion.circle
                          r="2"
                          cy="6"
                          fill={accentHex}
                          initial={{ cx: 1, opacity: 0 }}
                          animate={{ cx: 13, opacity: [0, 1, 0] }}
                          transition={{
                            duration: 1.4,
                            delay: index * 0.3,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        />
                      )}
                    </svg>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Selected Node Detail Inspector */}
        {selectedNode && (
          <motion.div
            key={selectedNode.id}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MOTION_DURATION.micro, ease: MOTION_EASE.expo }}
            className="mt-6 grid grid-cols-1 gap-4 border-t border-white/[0.09] pt-5 md:grid-cols-12 md:items-center"
          >
            <div className="md:col-span-3">
              <p className="font-mono-tabular text-[11px] tracking-[0.1em] text-[#6E7588] uppercase">
                Active · {selectedNode.phase}
              </p>
              <p className="font-display mt-1 text-base font-medium text-[#F2F3F7]">
                {selectedNode.label}
              </p>
            </div>
            <div className="md:col-span-7">
              <p className="text-sm leading-[1.6] text-[#B8BFD1]">{selectedNode.detail}</p>
            </div>
            <div className="md:col-span-2 md:text-right">
              <span
                className="font-mono-tabular text-[11px]"
                style={{ color: selectedNode.verifiedStatus === 'documented' ? accentHex : '#9BA2B4' }}
              >
                {selectedNode.verifiedStatus === 'documented' ? 'Documented' : 'Conceptual'}
              </span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Transparent Grounding Disclaimer */}
      <div className="border-t border-white/[0.08] bg-[#090B10] px-5 py-3 text-xs leading-[1.55] text-[#6E7588]">
        {disclaimer}
      </div>
    </div>
  );
}
