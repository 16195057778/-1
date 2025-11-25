import React, { useState } from 'react';
import { Scan, BookOpen, MessageCircle, Sprout } from 'lucide-react';
import Scanner from './components/Scanner';
import StoryTeller from './components/StoryTeller';
import ChatBot from './components/ChatBot';

enum Tab {
  SCANNER = 'scanner',
  STORY = 'story',
  CHAT = 'chat',
}

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.SCANNER);

  return (
    <div className="min-h-screen bg-gradient-to-br from-lime-50 to-green-100 flex flex-col">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-lime-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-lime-500 p-2 rounded-xl text-white">
              <Sprout size={24} />
            </div>
            <h1 className="text-xl font-extrabold text-lime-900 tracking-tight">
              油甘果<span className="text-lime-600">智眼</span>
            </h1>
          </div>
          
          <nav className="flex bg-slate-100/50 p-1 rounded-full border border-slate-200">
            <button
              onClick={() => setActiveTab(Tab.SCANNER)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === Tab.SCANNER
                  ? 'bg-white text-lime-700 shadow-md ring-1 ring-black/5'
                  : 'text-slate-500 hover:text-lime-600'
              }`}
            >
              <Scan size={18} />
              <span className="hidden sm:inline">品质检测</span>
            </button>
            <button
              onClick={() => setActiveTab(Tab.STORY)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === Tab.STORY
                  ? 'bg-white text-orange-600 shadow-md ring-1 ring-black/5'
                  : 'text-slate-500 hover:text-orange-500'
              }`}
            >
              <BookOpen size={18} />
              <span className="hidden sm:inline">儿童故事</span>
            </button>
            <button
              onClick={() => setActiveTab(Tab.CHAT)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all duration-200 ${
                activeTab === Tab.CHAT
                  ? 'bg-white text-blue-600 shadow-md ring-1 ring-black/5'
                  : 'text-slate-500 hover:text-blue-500'
              }`}
            >
              <MessageCircle size={18} />
              <span className="hidden sm:inline">智能问答</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl mx-auto w-full p-4 md:p-6 pb-24">
        <div className="transition-all duration-300 ease-in-out">
          {activeTab === Tab.SCANNER && <Scanner />}
          {activeTab === Tab.STORY && <StoryTeller />}
          {activeTab === Tab.CHAT && <ChatBot />}
        </div>
      </main>
      
      {/* Footer */}
      <footer className="text-center py-6 text-slate-400 text-sm">
        <p>由 Gemini 3.0 Pro & 2.5 Flash 驱动</p>
      </footer>
    </div>
  );
};

export default App;