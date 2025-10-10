/**
 * Text Highlighter Component
 * ===========================
 * Animated text with highlight effect
 * From Magic UI
 */

'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface TextHighlighterProps {
  text: string;
  className?: string;
  highlightClassName?: string;
  words?: string[]; // Specific words to highlight
  duration?: number; // Animation duration in ms
  animateOnMount?: boolean;
}

export default function TextHighlighter({
  text,
  className,
  highlightClassName,
  words = [],
  duration = 2000,
  animateOnMount = true,
}: TextHighlighterProps) {
  const [highlightedIndices, setHighlightedIndices] = useState<Set<number>>(new Set());
  const [isAnimating, setIsAnimating] = useState(false);

  const textArray = text.split(' ');

  // Find indices of words to highlight
  const wordsToHighlight = words.length > 0 
    ? textArray.map((word, index) => 
        words.some(w => word.toLowerCase().includes(w.toLowerCase())) ? index : -1
      ).filter(i => i !== -1)
    : textArray.map((_, index) => index); // Highlight all if no specific words

  useEffect(() => {
    if (animateOnMount && !isAnimating) {
      setIsAnimating(true);
      
      // Animate highlighting word by word
      wordsToHighlight.forEach((wordIndex, i) => {
        setTimeout(() => {
          setHighlightedIndices(prev => new Set([...prev, wordIndex]));
        }, (duration / wordsToHighlight.length) * i);
      });
    }
  }, [animateOnMount, isAnimating, duration, wordsToHighlight.length]);

  return (
    <span className={cn('inline-block', className)}>
      {textArray.map((word, index) => {
        const isHighlighted = highlightedIndices.has(index);
        
        return (
          <span
            key={index}
            className={cn(
              'inline-block transition-all duration-300 mr-1',
              isHighlighted && (
                highlightClassName ||
                'bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent font-bold'
              )
            )}
            style={{
              transform: isHighlighted ? 'scale(1.05)' : 'scale(1)',
            }}
          >
            {word}
            {index < textArray.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Alternative: Typing Animation with Highlight
 */
export function TypingHighlight({
  text,
  className,
  typingSpeed = 50,
  highlightColor = 'from-blue-600 to-blue-400',
}: {
  text: string;
  className?: string;
  typingSpeed?: number;
  highlightColor?: string;
}) {
  const [displayedText, setDisplayedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex < text.length) {
      const timeout = setTimeout(() => {
        setDisplayedText(prev => prev + text[currentIndex]);
        setCurrentIndex(prev => prev + 1);
      }, typingSpeed);

      return () => clearTimeout(timeout);
    }
  }, [currentIndex, text, typingSpeed]);

  return (
    <span className={cn('inline-block', className)}>
      <span
        className={cn(
          'bg-gradient-to-r bg-clip-text text-transparent',
          `${highlightColor}`
        )}
      >
        {displayedText}
      </span>
      {currentIndex < text.length && (
        <span className="animate-pulse ml-0.5">|</span>
      )}
    </span>
  );
}

