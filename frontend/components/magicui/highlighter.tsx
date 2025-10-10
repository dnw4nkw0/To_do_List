/**
 * Highlighter Component
 * ====================
 * A text highlighter that mimics the effect of a human-drawn marker stroke.
 * From Magic UI: https://magicui.design/docs/components/highlighter
 * 
 * Props:
 * - children: The content to be highlighted/annotated
 * - color: The color of the highlight (default: "#ffd1dc")
 * - action: Type of annotation ("highlight" | "circle" | "box" | "bracket" | "crossed-off" | "strike-through" | "underline")
 * - strokeWidth: Width of the annotation stroke (default: 1.5px)
 * - animationDuration: Duration of animation in ms (default: 500ms)
 * - iterations: Number of times to draw (adds sketchy effect when > 1, default: 2)
 * - padding: Padding between element and annotation (default: 2px)
 * - multiline: Whether to annotate across multiple lines (default: true)
 * - isView: Controls whether animation starts only when element enters viewport (default: false)
 */

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface HighlighterProps {
  children: React.ReactNode;
  color?: string;
  action?: 'highlight' | 'circle' | 'box' | 'bracket' | 'crossed-off' | 'strike-through' | 'underline';
  strokeWidth?: number;
  animationDuration?: number;
  iterations?: number;
  padding?: number;
  multiline?: boolean;
  isView?: boolean;
  className?: string;
}

export default function Highlighter({
  children,
  color = '#ffd1dc',
  action = 'highlight',
  strokeWidth = 1.5,
  animationDuration = 500,
  iterations = 2,
  padding = 2,
  multiline = true,
  isView = false,
  className,
}: HighlighterProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [isVisible, setIsVisible] = useState(!isView);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!containerRef.current) return;

    // Get dimensions
    const rect = containerRef.current.getBoundingClientRect();
    setDimensions({ width: rect.width, height: rect.height });

    // Intersection observer for viewport detection
    if (isView) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        },
        { threshold: 0.1 }
      );

      observer.observe(containerRef.current);

      return () => {
        if (containerRef.current) {
          observer.unobserve(containerRef.current);
        }
      };
    }
  }, [isView]);

  const getSvgPath = () => {
    const w = dimensions.width + padding * 2;
    const h = dimensions.height + padding * 2;
    const halfStroke = strokeWidth / 2;

    switch (action) {
      case 'highlight':
        // Highlight effect - filled rectangle with slight wave
        return `M ${halfStroke},${h * 0.7} Q ${w * 0.25},${h * 0.65} ${w * 0.5},${h * 0.7} T ${w - halfStroke},${h * 0.7} L ${w - halfStroke},${h - halfStroke} Q ${w * 0.75},${h - halfStroke + 2} ${w * 0.5},${h - halfStroke} T ${halfStroke},${h - halfStroke} Z`;
      
      case 'underline':
        // Wavy underline
        return `M ${halfStroke},${h - padding} Q ${w * 0.25},${h - padding - 2} ${w * 0.5},${h - padding} T ${w - halfStroke},${h - padding}`;
      
      case 'circle':
        // Rough circle
        const cx = w / 2;
        const cy = h / 2;
        const rx = w / 2 - padding;
        const ry = h / 2 - padding;
        return `M ${cx + rx},${cy} Q ${cx + rx},${cy + ry} ${cx},${cy + ry} Q ${cx - rx},${cy + ry} ${cx - rx},${cy} Q ${cx - rx},${cy - ry} ${cx},${cy - ry} Q ${cx + rx},${cy - ry} ${cx + rx},${cy}`;
      
      case 'box':
        // Rough box
        return `M ${halfStroke},${halfStroke} L ${w - halfStroke},${halfStroke} L ${w - halfStroke},${h - halfStroke} L ${halfStroke},${h - halfStroke} Z`;
      
      case 'bracket':
        // Left and right brackets
        return `M ${w * 0.1},${halfStroke} L ${halfStroke},${halfStroke} L ${halfStroke},${h - halfStroke} L ${w * 0.1},${h - halfStroke} M ${w * 0.9},${halfStroke} L ${w - halfStroke},${halfStroke} L ${w - halfStroke},${h - halfStroke} L ${w * 0.9},${h - halfStroke}`;
      
      case 'crossed-off':
        // X through the text
        return `M ${halfStroke},${halfStroke} L ${w - halfStroke},${h - halfStroke} M ${w - halfStroke},${halfStroke} L ${halfStroke},${h - halfStroke}`;
      
      case 'strike-through':
        // Line through middle
        return `M ${halfStroke},${h / 2} L ${w - halfStroke},${h / 2}`;
      
      default:
        return '';
    }
  };

  return (
    <span
      ref={containerRef}
      className={cn('relative inline-block', className)}
      style={{ position: 'relative' }}
    >
      <span style={{ position: 'relative', zIndex: 2 }}>{children}</span>
      
      {dimensions.width > 0 && dimensions.height > 0 && (
        <svg
          className="absolute pointer-events-none"
          style={{
            left: -padding,
            top: -padding,
            width: dimensions.width + padding * 2,
            height: dimensions.height + padding * 2,
            zIndex: 1,
          }}
          xmlns="http://www.w3.org/2000/svg"
        >
          {Array.from({ length: iterations }).map((_, i) => (
            <path
              key={i}
              d={getSvgPath()}
              stroke={action === 'highlight' ? 'none' : color}
              fill={action === 'highlight' ? color : 'none'}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                opacity: isVisible ? 0.7 - i * 0.1 : 0,
                transition: `opacity ${animationDuration}ms ease-in-out`,
                transitionDelay: `${i * 50}ms`,
              }}
            />
          ))}
        </svg>
      )}
    </span>
  );
}

