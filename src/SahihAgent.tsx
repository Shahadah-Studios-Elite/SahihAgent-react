import React, { useState, useRef, useEffect } from 'react';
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
import Markdown from 'react-markdown';
import { SignInButton, UserButton, useUser } from '@clerk/clerk-react';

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

const encodeMessagesToUrl = (msgs: Message[]): string => {
  try {
    const compact = msgs
      .filter((m) => m.id !== 'welcome-1')
      .map((m) => ({
        s: m.sender === 'user' ? 'u' : 'a',
        t: m.text,
        v: m.verification,
      }));
    if (compact.length === 0) return '';
    return btoa(encodeURIComponent(JSON.stringify(compact)));
  } catch {
    return '';
  }
};

const decodeMessagesFromUrl = (encoded: string): Message[] => {
  try {
    const parsed = JSON.parse(decodeURIComponent(atob(encoded)));
    if (!Array.isArray(parsed)) return [INITIAL_MESSAGE];
    const restored: Message[] = parsed.map((item, idx) => ({
      id: `restored-${idx}-${Date.now()}`,
      sender: item.s === 'u' ? 'user' : 'agent',
      text: item.t,
      timestamp: '',
      verification: item.v,
    }));
    return [INITIAL_MESSAGE, ...restored];
  } catch {
    return [INITIAL_MESSAGE];
  }
};
export const SahihAgent: React.FC = () => {
     const { isLoaded, isSignedIn, user } = useUser();
  const getInitialUrlState = () => {
    const params = new URLSearchParams(window.location.search);
    const threadParam = parseInt(params.get('thread') || '1', 10);
    const threadNum = isNaN(threadParam) || threadParam < 1 ? 1 : threadParam;
    const dataParam = params.get('d');
    const restoredMsgs = dataParam ? decodeMessagesFromUrl(dataParam) : [INITIAL_MESSAGE];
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

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('thread', String(threadId));
    const encoded = encodeMessagesToUrl(messages);
    if (encoded) {
      params.set('d', encoded);
    } else {
      params.delete('d');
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
  const switchThread = (targetId: number) => {
    if (targetId < 1) return;
    const params = new URLSearchParams();
    params.set('thread', String(targetId));
    window.history.pushState(null, '', `${window.location.pathname}?${params.toString()}`);
    setThreadId(targetId);
    setMessages([INITIAL_MESSAGE]);
    setActiveView('chat');
  };

  const handleCopyThreadLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedThread(true);
    setTimeout(() => setCopiedThread(false), 2000);
  };

  const findBestMatch = (query: string): HadithEntry | null => {
    const stopWords = new Set([
      'is', 'it', 'true', 'that', 'the', 'a', 'an', 'of', 'to', 'in', 'for',
      'on', 'with', 'did', 'prophet', 'muhammad', 'say', 'said', 'hadith',
      'quote', 'verify', 'check', 'about', 'what', 'how', 'do', 'i', 'can',
      'you', 'please', 'tell', 'me', 'this', 'authentic', 'sahih', 'real', 'fake'
    ]);

    const rawWords = query
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter((w) => w && !stopWords.has(w));

    const cleanQuery = rawWords.join(' ');
    if (!cleanQuery) return null;

    const entries = hadithDatabase as HadithEntry[];
    let bestEntry: HadithEntry | null = null;
    let highestScore = 0;

    for (const entry of entries) {
      let score = 0;

      for (const keyword of entry.keywords) {
        const cleanKeyword = keyword
          .toLowerCase()
          .split(/\s+/)
          .filter((w) => w && !stopWords.has(w))
          .join(' ');

        if (cleanKeyword && cleanQuery.includes(cleanKeyword)) {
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
                               <span className="thread-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {threadId > 1 && (
                    <button
                      type="button"
                      onClick={() => switchThread(threadId - 1)}
                      style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontWeight: 800 }}
                      title="Previous Thread"
                    >
                      ‹
                    </button>
                  )}
                  Thread #{threadId}
                  <button
                    type="button"
                    onClick={() => switchThread(threadId + 1)}
                    style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontWeight: 800 }}
                    title="Next Thread"
                  >
                    ›
                  </button>
                </span>

              </div>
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
              className="sahih-nav-pill"
              onClick={() => setActiveView(activeView === 'contact' ? 'chat' : 'contact')}
            >
              Contact
            </button>
                       {!isLoaded ? (
              <span className="clerk-signin-btn" style={{ opacity: 0.7 }}>
                ...
              </span>
            ) : !isSignedIn ? (
              <SignInButton mode="modal">
                <button type="button" className="clerk-signin-btn">
                  Sign In
                </button>
              </SignInButton>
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
                      <Markdown>
                        {msg.id === 'welcome-1' && isSignedIn && user
                          ? `As-salamu alaykum, **${user.firstName || user.username || 'Friend'}**! I am SahihAgent. Paste a quote, Hadith, or viral Islamic claim below, and I will cross-reference its authenticity against our ${hadithDatabase.length}-entry scholar-curated info.`
                          : msg.text}
                      </Markdown>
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
