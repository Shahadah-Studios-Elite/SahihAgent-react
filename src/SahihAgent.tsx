import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, AlertTriangle, XCircle, Send, RotateCcw, BookOpen, Database } from 'lucide-react';
import hadithDatabase from './hadiths.json';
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
}

const INITIAL_MESSAGE: Message = {
  id: 'welcome-1',
  sender: 'agent',
  text: `As-salamu alaykum! I am SahihAgent. Paste a quote, Hadith, or viral Islamic claim below, and I will cross-reference its authenticity against our ${hadithDatabase.length}-entry local Sanad database.`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const SAMPLE_PROMPTS = [
  'Verify: "Seek knowledge even unto China"',
  'Verify: "Paradise lies under the feet of mothers"',
  'Verify: "Smiling at your brother is charity"',
  'Check viral Ramadan date message',
];

export const SahihAgent: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isAnalyzing]);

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
    await new Promise((resolve) => setTimeout(resolve, 500));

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
      text: 'This exact narration is not yet indexed in our offline database. Always cross-check unknown quotes against primary collections like Sahih al-Bukhari, Sahih Muslim, or trusted scholarly verification portals before sharing.',
      verification: {
        status: 'NEEDS CONTEXT',
        badgeClass: 'status-caution',
        sources: [
          'SahihFinder Offline Index (No Direct Match)',
          'Recommended: Check SanadGraph & Primary Collections',
        ],
        sanadNote: 'Try searching with key words from the narration (e.g., "intentions", "anger", "rajab", "camel", "smile").',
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
    <div className="sahih-agent-container">
      <header className="sahih-header">
        <div className="sahih-title-group">
          <div className="sahih-avatar">
            <BookOpen size={22} />
          </div>
          <div>
            <h2>SahihAgent</h2>
            <p style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Database size={12} /> {hadithDatabase.length} Indexed Narrations • Offline Engine
            </p>
          </div>
        </div>
        <button
          type="button"
          className="sahih-reset-btn"
          onClick={() => setMessages([INITIAL_MESSAGE])}
          title="Clear conversation"
        >
          <RotateCcw size={14} /> Reset
        </button>
      </header>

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
            <div className="message-bubble">Searching local Sanad database...</div>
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
    </div>
  );
};

export default SahihAgent;
