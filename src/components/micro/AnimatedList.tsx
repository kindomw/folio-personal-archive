import {
  KeyboardEvent,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { motion } from 'framer-motion';
import { SPRING_TRANSITION } from '../../types';

export interface AnimatedListProps<T> {
  items: T[];
  getKey: (item: T, index: number) => string;
  renderItem: (
    item: T,
    index: number,
    state: { isHighlighted: boolean; isKeyboardSelected: boolean }
  ) => ReactNode;
  onItemSelect?: (item: T, index: number) => void;
  showGradients?: boolean;
  enableArrowNavigation?: boolean;
  maxHeight?: number | string;
  stagger?: number;
  className?: string;
  listClassName?: string;
  itemClassName?: string;
  ariaLabel?: string;
}

/**
 * Apple 温润浅色规范版 AnimatedList：
 * - 入场采用 0.035s 级联微弹簧浮现
 * - 悬停/键盘选中态采用极浅 Apple 蓝微光高亮框 rgba(0, 113, 227, 0.05) + 细边框
 * - 长列表自动呈现上下纯白透明渐隐遮罩
 * - 支持键盘上下方向键与回车快捷选择
 */
export function AnimatedList<T>({
  items,
  getKey,
  renderItem,
  onItemSelect,
  showGradients = false,
  enableArrowNavigation = true,
  maxHeight,
  stagger = 0.035,
  className = '',
  listClassName = 'space-y-3',
  itemClassName = '',
  ariaLabel,
}: AnimatedListProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [hoveredIndex, setHoveredIndex] = useState<number>(-1);
  const [topFade, setTopFade] = useState(false);
  const [bottomFade, setBottomFade] = useState(false);

  const updateFades = useCallback(() => {
    const el = scrollRef.current;
    if (!el || !showGradients) {
      setTopFade(false);
      setBottomFade(false);
      return;
    }
    const scrollable = el.scrollHeight > el.clientHeight + 2;
    setTopFade(scrollable && el.scrollTop > 4);
    setBottomFade(
      scrollable && el.scrollTop + el.clientHeight < el.scrollHeight - 4
    );
  }, [showGradients]);

  useEffect(() => {
    setSelectedIndex((prev) =>
      prev >= items.length ? Math.max(-1, items.length - 1) : prev
    );
    const raf = window.requestAnimationFrame(updateFades);
    return () => window.cancelAnimationFrame(raf);
  }, [items.length, updateFades]);

  useEffect(() => {
    if (selectedIndex < 0) return;
    const node = itemRefs.current[selectedIndex];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedIndex]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!enableArrowNavigation || items.length === 0) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < items.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : items.length - 1));
    } else if (e.key === 'Enter' && selectedIndex >= 0 && items[selectedIndex]) {
      e.preventDefault();
      onItemSelect?.(items[selectedIndex], selectedIndex);
    }
  };

  return (
    <div
      className={`relative ${className}`.trim()}
      onKeyDown={handleKeyDown}
      tabIndex={enableArrowNavigation ? 0 : undefined}
      aria-label={ariaLabel}
      style={{ outline: 'none' }}
    >
      {showGradients && topFade && (
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-8 z-20 bg-gradient-to-b from-white via-white/80 to-transparent" />
      )}

      <div
        ref={scrollRef}
        onScroll={updateFades}
        className={
          maxHeight ? 'overflow-y-auto no-scrollbar pr-0.5' : undefined
        }
        style={maxHeight ? { maxHeight } : undefined}
      >
        <div className={listClassName}>
          {items.map((item, index) => {
            const isKeyboardSelected = selectedIndex === index;
            const isHighlighted = hoveredIndex === index || isKeyboardSelected;

            return (
              <motion.div
                key={getKey(item, index)}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                layout="position"
                initial={{ opacity: 0, y: 10, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  ...SPRING_TRANSITION,
                  delay: Math.min(index * stagger, 0.35),
                }}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() =>
                  setHoveredIndex((prev) => (prev === index ? -1 : prev))
                }
                onClick={() => {
                  setSelectedIndex(index);
                  onItemSelect?.(item, index);
                }}
                className={`relative rounded-[13px] transition-all duration-150 ${itemClassName}`.trim()}
                style={{
                  backgroundColor: isHighlighted
                    ? 'rgba(0, 113, 227, 0.05)'
                    : 'transparent',
                  boxShadow: isHighlighted
                    ? 'inset 0 0 0 1px rgba(0, 113, 227, 0.16)'
                    : 'inset 0 0 0 1px transparent',
                }}
              >
                {renderItem(item, index, { isHighlighted, isKeyboardSelected })}
              </motion.div>
            );
          })}
        </div>
      </div>

      {showGradients && bottomFade && (
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 z-20 bg-gradient-to-t from-white via-white/85 to-transparent" />
      )}
    </div>
  );
}
