import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Tab } from '@toss/tds-mobile';

interface TabItem {
  key: string;
  label: string;
  content: React.ReactNode;
}

interface TabViewProps {
  tabs: TabItem[];
}

export function TabView({ tabs }: TabViewProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Reset to first tab when tabs change (new search result)
  const tabKeys = tabs.map((t) => t.key).join(',');
  useEffect(() => {
    setSelectedIndex(0);
  }, [tabKeys]);

  const activeTab = tabs[selectedIndex];

  return (
    <div>
      <div style={styles.tabBarWrap}>
        <Tab size="large" onChange={(index) => setSelectedIndex(index)}>
          {tabs.map((tab, i) => (
            <Tab.Item key={tab.key} selected={selectedIndex === i}>
              {tab.label}
            </Tab.Item>
          ))}
        </Tab>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab?.key}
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
  tabBarWrap: {
    padding: '12px 24px 0',
  },
  tabContent: {
    minHeight: 200,
  },
};
