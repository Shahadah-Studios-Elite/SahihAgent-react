import React, { useState, useRef, useEffect } from 'react';
import Markdown from 'react-markdown';
import { UserButton, useUser, useClerk } from '@clerk/clerk-react';
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Send,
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
  Mail,
  Share2,
  Check,
  PlusSquare,
} from 'lucide-react';
import hadithDatabase from './hadiths.json';
import AboutSources, { PageView } from './about-sources';
import './SahihAgent.css';

type VerificationStatus = 'SAHIH / VERIFIED' | 'NEEDS CONTEXT' | 'FABRICATED / UNVERIFIED';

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
  matchedIndex?: number;
}
const INITIAL_MESSAGE: Message = {
  id: 'welcome-1',
  sender: 'agent',
  text: `As-salamu alaykum! I am SahihAgent. Paste a quote, Hadith, or viral Islamic claim below, and I will cross-reference its authenticity against our ${hadithDatabase.length}-entry scholar-curated database.`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const SAMPLE_PROMPTS = [
  'Check: "Rijal al-Fajr movement"',
  'How to perform Wudu',
  'Verify: "Actions are judged by intentions"',
];

const NAV_ITEMS = [
  { label: 'Searcher', icon: Search, href: 'https://sahihfinder.com/searcher' },
  { label: 'Checker', icon: CheckCircle2, href: 'https://sahihfinder.com/checker', active: true },
  { label: 'Tasbih Counter', icon: Compass, href: 'https://sahihfinder.com/tasbih' },
  { label: 'Hadith Jumper', icon: BookOpen, href: 'https://sahihfinder.com/jumper' },
  { label: 'Labs', icon: FlaskConical, href: 'https://labs.sahihfinder.com' },
  { label: 'Devs', icon: Terminal, href: 'https://sahihfinder.com/developers' },
];

const serializeThreadToUrl = (msgs: Message[]): string => {
  const tokens: string[] = [];

  for (let i = 0; i < msgs.length; i++) {
    const msg = msgs[i];
    if (msg.sender === 'user') {
      const nextMsg = msgs[i + 1];
      if (nextMsg && nextMsg.sender === 'agent' && nextMsg.matchedIndex !== undefined) {
        tokens.push(String(nextMsg.matchedIndex));
        i++;
      } else {
        tokens.push(`q:${encodeURIComponent(msg.text)}`);
        if (nextMsg && nextMsg.sender === 'agent') i++;
      }
    }
  }

  return tokens.join(',');
};
const restoreThreadFromUrl = (raw: string): Message[] => {
  if (!raw) return [INITIAL_MESSAGE];
  const entries = hadithDatabase as HadithEntry[];
  const restored: Message[] = [INITIAL_MESSAGE];

  raw.split(',').forEach((token, idx) => {
    if (token.startsWith('q:')) {
      const userText = decodeURIComponent(token.slice(2));
      restored.push({
        id: `u-${idx}`,
        sender: 'user',
        text: userText,
        timestamp: '',
      });
      restored.push({
        id: `a-${idx}`,
        sender: 'agent',
        text: 'This exact narration is not yet indexed in our offline database. Please cross-check unknown quotes against primary collections before sharing.',
        timestamp: '',
        verification: {
          status: 'NEEDS CONTEXT',
          badgeClass: 'status-caution',
          sources: ['SahihFinder Offline Index (No Direct Match)'],
          sanadNote: 'Try searching with core keywords from the narration.',
        },
      });
    } else {
      const entryIdx = parseInt(token, 10);
      const entry = entries[entryIdx];
      if (entry) {
        restored.push({
          id: `u-${idx}`,
          sender: 'user',
          text: `Verify: "${entry.claimTitle}"`,
          timestamp: '',
        });
        restored.push({
          id: `a-${idx}`,
          sender: 'agent',
          text: entry.summary,
          timestamp: '',
          verification: {
            status: entry.status,
            badgeClass: entry.badgeClass,
            sources: entry.sources,
            sanadNote: entry.sanadNote,
          },
          matchedIndex: entryIdx,
        });
      }
    }
  });

  return restored;
};

export const SahihAgent: React.FC = () => {
  const { user } = useUser();
    const { openSignIn, redirectToSignIn } = useClerk();


  const getInitialUrlState = () => {
    const params = new URLSearchParams(window.location.search);
    const threadParam = parseInt(params.get('thread') || '1', 10);
    const threadNum = isNaN(threadParam) || threadParam < 1 ? 1 : threadParam;
    const hParam = params.get('h');
    const restoredMsgs = hParam ? restoreThreadFromUrl(hParam) : [INITIAL_MESSAGE];
    return { threadNum, restoredMsgs };
  };

  const initialUrlState = getInitialUrlState();
  const [threadId, setThreadId] = useState<number>(initialUrlState.threadNum);
  const [messages, setMessages] = useState<Message[]>(initialUrlState.restoredMsgs);
  const [input, setInput] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<PageView>('chat');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [copiedThread, setCopiedThread] = useState<boolean>(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('thread', String(threadId));
    const compact = serializeThreadToUrl(messages);
    if (compact) {
      params.set('h', compact);
    } else {
      params.delete('h');
    }
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', newUrl);
  }, [threadId, messages]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    if (activeView === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAnalyzing, activeView]);

  const handleNewThread = () => {
    const nextThread = threadId + 1;
    const params = new URLSearchParams();
    params.set('thread', String(nextThread));
    window.history.pushState(null, '', `${window.location.pathname}?${params.toString()}`);
    setThreadId(nextThread);
    setMessages([INITIAL_MESSAGE]);
    setActiveView('chat');
  };

  const handleCopyThreadLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedThread(true);
    setTimeout(() => setCopiedThread(false), 2000);
  };

  const handleCopyResult = (msg: Message) => {
    const cleanBody = msg.text.replace(/\*\*/g, '').replace(/\*/g, '');
    const verificationBlock = msg.verification
      ? `\n\nStatus: ${msg.verification.status}\nSources:\n${msg.verification.sources
          .map((s) => `• ${s}`)
          .join('\n')}`
      : '';
    const formatted = `${cleanBody}${verificationBlock}\n\n— Verified via SahihFinder.com`;

    navigator.clipboard.writeText(formatted);
    setCopiedMsgId(msg.id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };
  const findBestMatch = (query: string): { entry: HadithEntry; index: number } | null => {
    const cleanQuery = query.toLowerCase().replace(/[^\w\s]/g, '');
    const entries = hadithDatabase as HadithEntry[];

    let bestEntry: HadithEntry | null = null;
    let bestIndex = -1;
    let highestScore = 0;

    entries.forEach((entry, idx) => {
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
        bestIndex = idx;
      }
    });

    return highestScore > 0 && bestEntry ? { entry: bestEntry, index: bestIndex } : null;
  };

  const analyzeClaim = async (query: string): Promise<Omit<Message, 'id' | 'timestamp'>> => {
    await new Promise((resolve) => setTimeout(resolve, 450));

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
        text: `SahihAgent does not issue blanket approvals for external websites. Before trusting content from **${targetSite}**, verify its individual quotes and citations directly against primary classical collections.`,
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
        text: match.entry.summary,
        verification: {
          status: match.entry.status,
          badgeClass: match.entry.badgeClass,
          sources: match.entry.sources,
          sanadNote: match.entry.sanadNote,
        },
        matchedIndex: match.index,
      };
    }

    return {
      sender: 'agent',
      text: 'This exact narration is not yet indexed in our offline database. Please cross-check unknown quotes against primary collections like **Sahih al-Bukhari**, **Sahih Muslim**, or our **Scholarly Sources** page before sharing.',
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
          <button
            type="button"
            className={`drawer-link ${activeView === 'contact' ? 'active' : ''}`}
            onClick={() => {
              setActiveView('contact');
              setIsDrawerOpen(false);
            }}
          >
            <Mail size={16} />
            <span>Contact</span>
          </button>
        </nav>
      </aside>

      {isDrawerOpen && (
        <div className="sahih-drawer-backdrop" onClick={() => setIsDrawerOpen(false)} />
      )}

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
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2>SahihAgent</h2>
                <span className="thread-badge">Thread #{threadId}</span>
              </div>
              <p style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Database size={12} /> {hadithDatabase.length} Indexed Narrations
              </p>
            </div>
          </div>

          <div className="sahih-header-actions">
                                    {!user ? (
              <button
                type="button"
                className="clerk-signin-btn"
                onClick={() => {
                  try {
                    openSignIn();
                  } catch {
                    redirectToSignIn();
                  }
                }}
              >
                Sign In
              </button>
            ) : (

              <UserButton
                appearance={{
                  elements: {
                    avatarBox: {
                      width: '30px',
                      height: '30px',
                      border: '1.5px solid #e5a93c',
                    },
                  },
                }}
              />
            )}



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
              className="sahih-nav-pill"
              onClick={() => setActiveView(activeView === 'contact' ? 'chat' : 'contact')}
            >
              Contact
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
              <>
                <button
                  type="button"
                  className="sahih-icon-btn"
                  onClick={handleCopyThreadLink}
                  title="Copy shareable URL for this thread"
                >
                  {copiedThread ? <Check size={16} /> : <Share2 size={16} />}
                </button>

                <button
                  type="button"
                  className="sahih-reset-btn"
                  onClick={handleNewThread}
                  title="Start a new URL thread (?thread=next)"
                >
                  <PlusSquare size={14} /> New Thread
                </button>
              </>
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
                    <div className="sahih-markdown">
                      <Markdown>{msg.text}</Markdown>
                    </div>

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

                        <div className="verification-footer">
                          <button
                            type="button"
                            className="copy-result-btn"
                            onClick={() => handleCopyResult(msg)}
                          >
                            {copiedMsgId === msg.id ? (
                              <>
                                <svg
                                  width="14"
                                  height="14"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.4"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                                Copied!
                              </>
                            ) : (
                              <>
                                <svg
                                  width="14"
                                  height="14"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                </svg>
                                Copy Result
                              </>
                            )}
                          </button>
                        </div>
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
                placeholder="Ask SahihAgent..."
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
