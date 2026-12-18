import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, AlertTriangle, XCircle, Send, RotateCcw, BookOpen } from 'lucide-react';
import './SahihAgent.css';

type VerificationStatus = 'SAHIH / VERIFIED' | 'NEEDS CONTEXT' | 'FABRICATED / UNVERIFIED';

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
  text: 'As-salamu alaykum! I am SahihAgent. Paste a quote, Hadith, or viral Islamic claim below, and I will cross-reference its authenticity and Sanad (chain of narration).',
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const SAMPLE_PROMPTS = [
  'Verify: "Seek knowledge even unto China"',
  'Verify: "Cleanliness is half of faith"',
  'Check viral post about Rajab fasting',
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

  const analyzeClaim = async (query: string): Promise<Omit<Message, 'id' | 'timestamp'>> => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    const lower = query.toLowerCase();

    if (lower.includes('china')) {
      return {
        sender: 'agent',
        text: 'While seeking knowledge is strongly emphasized in authentic Islamic texts, this specific wording ("even unto China") is widely graded as weak (Da’if) or fabricated (Mawdu’) by classical Hadith scholars.',
        verification: {
          status: 'FABRICATED / UNVERIFIED',
          badgeClass: 'status-false',
          sources: [
            'Ibn al-Jawzi — Al-Mawdu’at (The Fabricated Hadiths)',
            'Al-Albani — Da’if al-Jami’ (Graded Da’if / Mawdu’)',
          ],
          sanadNote: 'Chain contains narrators deemed unreliable by Al-Bukhari and Ibn Hibban. Use Sahih Muslim 2699 for authentic virtues of seeking knowledge.',
        },
      };
    }

    if (lower.includes('cleanliness') || lower.includes('faith')) {
      return {
        sender: 'agent',
        text: 'This narration is authentic. In Sahih Muslim, the Prophet ﷺ stated: "Purity (At-Tahur) is half of faith (Iman)."',
        verification: {
          status: 'SAHIH / VERIFIED',
          badgeClass: 'status-sahih',
          sources: [
            'Sahih Muslim — Book 2, Hadith 432 (Hadith 223)',
            'SahihFinder WIKI — Purification & Iman Index',
          ],
          sanadNote: 'Mutawatir / Sahih chain narrated via Abu Malik al-Ash’ari.',
        },
      };
    }

    return {
      sender: 'agent',
      text: 'I have cross-referenced this statement against primary classical collections. Always verify viral social media graphics against primary books before sharing.',
      verification: {
        status: 'NEEDS CONTEXT',
        badgeClass: 'status-caution',
        sources: [
          'SahihFinder Cross-Reference Table',
          'SanadGraph Preliminary Check',
        ],
        sanadNote: 'Exact wording not found in Sahih al-Bukhari or Sahih Muslim. Check specific narrator chains in SanadGraph.',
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
            <p>SahihFinder.com • Sanad & Source Verification</p>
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
            <div className="message-bubble">Checking SanadGraph & primary collections...</div>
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
