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

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];

  return (
    <div className="border border-white/[0.11] bg-[#0C0E14]">
      {/* Diagram Header */}
      <div className="flex flex-col gap-2 border-b border-white/[0.09] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-mono-tabular text-[11px] tracking-[0.12em] text-[#9BA2B4] uppercase">
          Conceptual System Flow · {projectTitle}
        </span>
        <span className="text-[11px] text-[#6E7588]">
          Select any stage to inspect details
        </span>
      </div>

      {/* Responsive Interactive Node Graph */}
      <div className="p-6 md:p-8">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4 lg:items-stretch">
          {nodes.map((node, index) => {
            const isSelected = node.id === selectedNode?.id;
            const outgoingEdge = edges.find((e) => e.from === node.id);

            return (
              <div key={node.id} className="relative flex flex-col">
                <button
                  type="button"
                  onClick={() => {
                    uiAudio.playTick();
                    setSelectedId(node.id);
                  }}
                  aria-pressed={isSelected}
                  className={`group flex h-full flex-col justify-between border p-5 text-left transition-colors duration-200 ${
                    isSelected
                      ? 'bg-[#151924]'
                      : 'border-white/[0.1] bg-[#090B10] hover:border-white/25 hover:bg-[#10131C]'
                  }`}
                  style={isSelected ? { borderColor: accentHex } : undefined}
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

                    <h4 className="font-display mt-3 text-lg font-medium leading-[1.2] text-[#F2F3F7]">
                      {node.label}
                    </h4>
                  </div>

                  <p className="mt-4 text-xs leading-[1.55] text-[#9BA2B4]">
                    {outgoingEdge?.label ? `→ ${outgoingEdge.label}` : 'End of conceptual flow'}
                  </p>
                </button>

                {/* Subtle horizontal connector indicator on desktop */}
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
                        stroke={isSelected ? secondaryHex : 'rgba(242,243,247,0.28)'}
                        strokeWidth="1.5"
                      />
                      <path
                        d="M9 2L14 6L9 10"
                        stroke={isSelected ? secondaryHex : 'rgba(242,243,247,0.28)'}
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>
                )}
              </div>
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
                Selected · {selectedNode.phase}
              </p>
              <p className="font-display mt-1 text-base font-medium text-[#F2F3F7]">
                {selectedNode.label}
              </p>
            </div>
            <div className="md:col-span-7">
              <p className="text-sm leading-[1.6] text-[#B8BFD1]">{selectedNode.detail}</p>
            </div>
            <div className="md:col-span-2 md:text-right">
              <span className="font-mono-tabular text-[11px] text-[#9BA2B4]">
                {selectedNode.verifiedStatus === 'documented' ? 'Documented' : 'Conceptual'}
              </span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Transparent Grounding Disclaimer */}
      <div className="border-t border-white/[0.08] bg-[#090B10] px-6 py-3.5 text-xs leading-[1.55] text-[#6E7588]">
        {disclaimer}
      </div>
    </div>
  );
}
