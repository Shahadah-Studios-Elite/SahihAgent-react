import React, { useState, useRef, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Send,
  RotateCcw,
  BookOpen,
  Database,
  Sun,
  Moon,
  Menu,
  X,
  Search,
  CheckCircle2,
  Compass,
  FlaskConical,
  Terminal,
  Info,
  Library,
} from 'lucide-react';
import hadithDatabase from './hadiths.json';
import AboutSources from './about-sources';
import './SahihAgent.css';

type VerificationStatus = 'SAHIH / VERIFIED' | 'NEEDS CONTEXT' | 'FABRICATED / UNVERIFIED';
type ActiveView = 'chat' | 'about' | 'sources';

interface HadithEntry {
  id: string;
  keywords: string[];
  claimTitle: string;
  summary: string;
  status: VerificationStatus;
  badgeClass: 'status-sahih' | 'status-caution' | 'status-false';
  sources: string[];
  sanadNote: string;
}

interface VerificationResult {
  status: VerificationStatus;
  badgeClass: 'status-sahih' | 'status-caution' | 'status-false';
  sources: string[];
  sanadNote: string;
}

interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
  verification?: VerificationResult;
}

const INITIAL_MESSAGE: Message = {
  id: 'welcome-1',
  sender: 'agent',
  text: `As-salamu alaykum! I am SahihAgent. Paste a quote, Hadith, or viral Islamic claim below, and I will cross-reference its authenticity against our ${hadithDatabase.length}-entry scholar-curated data.`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const SAMPLE_PROMPTS = [
  'Check: "Rijal al-Fajr movement"',
  'Verify: "Actions are judged by intentions"',
  'Verify: "Paradise lies under the feet of mothers"',
];

const NAV_ITEMS = [
  { label: 'Searcher', icon: Search, href: 'https://www.sahihfinder.com/searcher' },
  { label: 'Checker', icon: CheckCircle2, href: 'https://www.sahihfinder.com/checker', active: true },
  { label: 'Tasbih Counter', icon: Compass, href: 'https://www.sahihfinder.com/tasbih' },
  { label: 'Hadith Jumper', icon: BookOpen, href: 'https://www.sahihfinder.com/jumper' },
  { label: 'Labs', icon: FlaskConical, href: 'https://labs.sahihfinder.com' },
  { label: 'Devs', icon: Terminal, href: 'https://www.sahihfinder.com/developers' },
];

export const SahihAgent: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    if (activeView === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAnalyzing, activeView]);

  const findBestMatch = (query: string): HadithEntry | null => {
    const cleanQuery = query.toLowerCase().replace(/[^\w\s]/g, '');
    const entries = hadithDatabase as HadithEntry[];

    let bestEntry: HadithEntry | null = null;
    let highestScore = 0;

    for (const entry of entries) {
      let score = 0;

      for (const keyword of entry.keywords) {
        const cleanKeyword = keyword.toLowerCase();
        if (cleanQuery.includes(cleanKeyword)) {
          score += cleanKeyword.split(' ').length * 2;
        }
      }

      if (score > highestScore) {
        highestScore = score;
        bestEntry = entry;
      }
    }

    return highestScore > 0 ? bestEntry : null;
  };

  const analyzeClaim = async (query: string): Promise<Omit<Message, 'id' | 'timestamp'>> => {
    await new Promise((resolve) => setTimeout(resolve, 450));
    // Check if user is asking about a website or URL
    const urlPattern = /(https?:\/\/[^\s]+|[a-zA-Z0-9-]+\.(com|org|net|io|edu|gov|info|co))/i;
    const isSiteQuery =
      urlPattern.test(query) ||
      (query.toLowerCase().includes('verified') &&
        (query.toLowerCase().includes('site') || query.toLowerCase().includes('website')));

    if (isSiteQuery) {
      const detectedMatch = query.match(urlPattern);
      const targetSite = detectedMatch ? detectedMatch[0] : 'that website';

      return {
        sender: 'agent',
        text: `SahihAgent does not issue blanket approvals for external websites. Before trusting content from ${targetSite}, verify its individual quotes and citations directly against primary classical collections.`,
        verification: {
          status: 'NEEDS CONTEXT',
          badgeClass: 'status-caution',
          sources: [
            'Step 1: Check if quotes list exact book & Hadith numbers (e.g., Sahih al-Bukhari 1)',
            'Step 2: Cross-reference the exact wording on Sunnah.com or Dorar.net',
            'Step 3: Check the site’s "About" page to see which scholars review their material',
          ],
          sanadNote:
            'Always verify the content itself rather than relying solely on a domain name or social media branding.',
        },
      };
    }

    const match = findBestMatch(query);

    if (match) {
      return {
        sender: 'agent',
        text: match.summary,
        verification: {
          status: match.status,
          badgeClass: match.badgeClass,
          sources: match.sources,
          sanadNote: match.sanadNote,
        },
      };
    }

    return {
      sender: 'agent',
      text: 'This exact narration is not yet indexed in our offline database. Please cross-check unknown quotes against primary collections like Sahih al-Bukhari, Sahih Muslim, or our Scholarly Sources page before sharing.',
      verification: {
        status: 'NEEDS CONTEXT',
        badgeClass: 'status-caution',
        sources: [
          'SahihFinder Offline Index (No Direct Match)',
          'Check Scholarly Sources tab for Sunnah.com & Dorar.net',
        ],
        sanadNote: 'Try searching with core keywords from the narration.',
      },
    };
  };

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || isAnalyzing) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setIsAnalyzing(true);

    const response = await analyzeClaim(query);

    const agentMsg: Message = {
      id: `agent-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...response,
    };

    setMessages((prev) => [...prev, agentMsg]);
    setIsAnalyzing(false);
  };

  const renderStatusIcon = (badgeClass: VerificationResult['badgeClass']) => {
    switch (badgeClass) {
      case 'status-sahih':
        return <ShieldCheck size={14} />;
      case 'status-caution':
        return <AlertTriangle size={14} />;
      case 'status-false':
        return <XCircle size={14} />;
    }
  };

  return (
    <div className="sahih-shell">
      {/* Slide-out Site NavDrawer */}
      <aside className={`sahih-drawer ${isDrawerOpen ? 'open' : ''}`}>
        <div className="sahih-drawer-header">
          <span>SahihFinder</span>
          <button
            type="button"
            className="sahih-icon-btn"
            onClick={() => setIsDrawerOpen(false)}
            aria-label="Close navigation drawer"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sahih-drawer-nav">
          <div className="drawer-section-label">Tools</div>
                {NAV_ITEMS.map((item) => {
            const IconComponent = item.icon;
            return (
              <a
                key={item.label}
                href={item.href}
                className={`drawer-link ${item.active && activeView === 'chat' ? 'active' : ''}`}
                onClick={() => setIsDrawerOpen(false)}
              >
                <IconComponent size={16} />
                <span>{item.label}</span>
              </a>
            );
          })}


          <div className="drawer-section-label">Information</div>
          <button
            type="button"
            className={`drawer-link ${activeView === 'about' ? 'active' : ''}`}
            onClick={() => {
              setActiveView('about');
              setIsDrawerOpen(false);
            }}
          >
            <Info size={16} />
            <span>About</span>
          </button>
          <button
            type="button"
            className={`drawer-link ${activeView === 'sources' ? 'active' : ''}`}
            onClick={() => {
              setActiveView('sources');
              setIsDrawerOpen(false);
            }}
          >
            <Library size={16} />
            <span>Sources</span>
          </button>
        </nav>
      </aside>

      {isDrawerOpen && (
        <div className="sahih-drawer-backdrop" onClick={() => setIsDrawerOpen(false)} />
      )}
      {/* Main Agent Card */}
      <div className="sahih-agent-container">
        <header className="sahih-header">
          <div className="sahih-title-group">
            <button
              type="button"
              className="sahih-icon-btn"
              onClick={() => setIsDrawerOpen(true)}
              title="Open SahihFinder Menu"
            >
              <Menu size={20} />
            </button>

            <div className="sahih-avatar">
              <BookOpen size={20} />
            </div>

            <div>
              <h2>SahihAgent</h2>
              <p style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Database size={12} /> {hadithDatabase.length} Indexed Narrations
              </p>
            </div>
          </div>

          <div className="sahih-header-actions">
            <button
              type="button"
              className="sahih-nav-pill"
              onClick={() => setActiveView(activeView === 'about' ? 'chat' : 'about')}
            >
              About
            </button>
            <button
              type="button"
              className="sahih-nav-pill"
              onClick={() => setActiveView(activeView === 'sources' ? 'chat' : 'sources')}
            >
              Sources
            </button>

            <button
              type="button"
              className="sahih-icon-btn"
              onClick={() => setIsDarkMode((prev) => !prev)}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {activeView === 'chat' && (
              <button
                type="button"
                className="sahih-reset-btn"
                onClick={() => setMessages([INITIAL_MESSAGE])}
                title="Clear conversation"
              >
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>
        </header>

        {activeView !== 'chat' ? (
          <AboutSources view={activeView} onSwitchView={setActiveView} />
        ) : (
          <>
            <div className="sahih-messages">
              {messages.map((msg) => (
                <div key={msg.id} className={`message-wrapper ${msg.sender}`}>
                  <div className="message-bubble">
                    <div>{msg.text}</div>

                    {msg.verification && (
                      <div className="verification-card">
                        <span className={`status-badge ${msg.verification.badgeClass}`}>
                          {renderStatusIcon(msg.verification.badgeClass)}
                          {msg.verification.status}
                        </span>
                        <div>
                          <strong>Sanad Note:</strong> {msg.verification.sanadNote}
                        </div>
                        <ul className="source-list">
                          {msg.verification.sources.map((src, idx) => (
                            <li key={idx}>{src}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isAnalyzing && (
                <div className="message-wrapper agent">
                  <div className="message-bubble">Checking curated Sanad database...</div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="quick-prompts">
              {SAMPLE_PROMPTS.map((prompt, index) => (
                <button
                  key={index}
                  type="button"
                  className="prompt-chip"
                  onClick={() => handleSend(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              className="sahih-input-area"
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
            >
              <input
                type="text"
                className="sahih-input"
                placeholder="Paste a Hadith, quote, or claim to verify..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" className="sahih-send-btn" disabled={isAnalyzing || !input.trim()}>
                <Send size={16} /> Verify
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default SahihAgent;
