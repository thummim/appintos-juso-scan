import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface Tab {
  key: string;
  label: string;
  content: React.ReactNode;
}

interface TabViewProps {
  tabs: Tab[];
}

export function TabView({ tabs }: TabViewProps) {
  const [activeKey, setActiveKey] = useState(tabs[0]?.key);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const barRef = useRef<HTMLDivElement>(null);

  const activeTab = tabs.find((t) => t.key === activeKey);

  // Reset to first tab when tabs change (new search result)
  const tabKeys = tabs.map((t) => t.key).join(',');
  useEffect(() => {
    setActiveKey(tabs[0]?.key);
  }, [tabKeys]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = tabRefs.current.get(activeKey);
    const bar = barRef.current;
    if (el && bar) {
      const barRect = bar.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      setIndicatorStyle({
        left: elRect.left - barRect.left,
        width: elRect.width,
      });
    }
  }, [activeKey]);

  return (
    <div>
      <div ref={barRef} style={styles.tabBar}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            ref={(el) => {
              if (el) tabRefs.current.set(tab.key, el);
            }}
            style={{
              ...styles.tabBtn,
              color: tab.key === activeKey ? '#191F28' : '#B0B8C1',
            }}
            onClick={() => setActiveKey(tab.key)}
          >
            {tab.label}
          </button>
        ))}
        <motion.div
          style={styles.indicator}
          animate={{
            left: indicatorStyle.left,
            width: indicatorStyle.width,
          }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        />
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeKey}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          style={styles.tabContent}
        >
          {activeTab?.content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  tabBar: {
    position: 'relative',
    display: 'flex',
    gap: 4,
    padding: '12px 24px 0',
    overflowX: 'auto',
  },
  tabBtn: {
    flex: 1,
    padding: '10px 2px 12px',
    border: 'none',
    borderBottom: '2px solid transparent',
    backgroundColor: 'transparent',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'color 0.2s',
    minWidth: 0,
  },
  indicator: {
    position: 'absolute',
    bottom: 0,
    height: 2,
    backgroundColor: '#191F28',
    borderRadius: 1,
  },
  tabContent: {
    minHeight: 200,
  },
};
