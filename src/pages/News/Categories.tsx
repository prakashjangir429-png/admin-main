import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/UserContext';
import CategoriesList from './catList';
import SubCategoriesList from './SubCategory';

type TabType = 'statuses' | 'leads' | 'emailEditor' | 'settings';


export default function CategoriesSettings() {
    const [activeTab, setActiveTab] = useState<any>('statuses');
    const { user } = useAuth();

    const getTabLabel = (tab: TabType) => {
        const labels: Record<TabType, string> = {
            statuses: 'Categories',
            teams: 'Sub Categories',
            settings: 'Settings'
        };
        return labels[tab];
    };


    return (
        <div className="p-4 mx-auto">
            {/* ─── Animated Tabs with Framer Motion ─── */}
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full p-1.5 mb-6">
                <div className="relative flex gap-1">
                    {(user.role === 'admin' ? ['statuses', "teams"] : ['emailEditor']).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`relative flex items-center justify-center gap-2 py-2 px-5 rounded-xl text-sm font-medium transition-colors ${activeTab === tab
                                ? 'text-white'
                                : 'text-white/50 hover:text-white'
                                }`}
                        >
                            {activeTab === tab && (
                                <motion.div
                                    layoutId="activeTab"
                                    className="absolute inset-0 bg-white/30 rounded-3xl"
                                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                                />
                            )}

                            <span className="relative z-10 uppercase text-base flex items-center gap-2">
                                {getTabLabel(tab)}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* ─── Tab Content with AnimatePresence ─── */}
            <AnimatePresence mode="wait">
                {activeTab === 'statuses' && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.2 }}
                    >
                        <CategoriesList />
                    </motion.div>
                )}
                {activeTab === 'teams' && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.2 }}
                    >
                        <SubCategoriesList />
                    </motion.div>
                )}

                {activeTab === 'assets' && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.2 }}
                    >
                        jai ho
                    </motion.div>
                )}

                {activeTab === 'emailEditor' && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.2 }}
                    >
                        jai ho
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}