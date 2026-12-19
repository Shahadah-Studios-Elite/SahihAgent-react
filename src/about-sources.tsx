import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ShieldCheck,
  ExternalLink,
  Users,
  Info,
  Mail,
  Copy,
  Check,
} from 'lucide-react';

export type PageView = 'chat' | 'about' | 'sources' | 'contact';

interface AboutSourcesProps {
  view: Exclude<PageView, 'chat'>;
  onSwitchView: (view: PageView) => void;
}

export const AboutSources: React.FC<AboutSourcesProps> = ({ view, onSwitchView }) => {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('contact@sahihfinder.com');
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <div className="sahih-page-content">
      <div className="sahih-page-topbar">
        <button
          type="button"
          className="sahih-back-btn"
          onClick={() => onSwitchView('chat')}
        >
          <ArrowLeft size={16} /> Back to SahihAgent
        </button>

        <div className="sahih-tab-switcher">
          <button
            type="button"
            className={`sahih-tab-btn ${view === 'about' ? 'active' : ''}`}
            onClick={() => onSwitchView('about')}
          >
            <Info size={14} /> About
          </button>
          <button
            type="button"
            className={`sahih-tab-btn ${view === 'sources' ? 'active' : ''}`}
            onClick={() => onSwitchView('sources')}
          >
            <BookOpen size={14} /> Sources
          </button>
          <button
            type="button"
            className={`sahih-tab-btn ${view === 'contact' ? 'active' : ''}`}
            onClick={() => onSwitchView('contact')}
          >
            <Mail size={14} /> Contact
          </button>
        </div>
      </div>

      {view === 'about' && (
        <div className="sahih-info-card">
          <h3>About SahihFinder & SahihAgent</h3>
          <p>
            <strong>SahihFinder</strong> is a dedicated platform built by <strong>Jumper Labs Devs</strong> and{' '}
            <strong>Shahadah Studios Elite</strong> to help Muslims verify Islamic quotes, narrations, and viral
            claims circulating online.
          </p>

          <div className="sahih-feature-box">
            <h4>
              <ShieldCheck size={18} /> Our Verification Standard
            </h4>
            <p>
              Unlike open-ended AI chatbots that can guess or hallucinate religious rulings,{' '}
              <strong>SahihAgent</strong> queries a curated, offline scholarly database (<code>hadiths.json</code>).
              Every entry is reviewed and verified against classical primary texts before being published.
            </p>
          </div>

          <div className="sahih-feature-box">
            <h4>
              <Users size={18} /> Important Disclaimer
            </h4>
            <p>
              SahihAgent is an educational reference tool for checking Hadith authenticity and chains of narration
              (<em>Sanad</em>). For personal religious rulings (<em>Fatwa</em>) or complex jurisprudence (<em>Fiqh</em>),
              always consult a qualified local scholar.
            </p>
          </div>
        </div>
      )}

      {view === 'sources' && (
        <div className="sahih-info-card">
          <h3>Primary Scholarly Sources & References</h3>
          <p>
            All narrations indexed in SahihFinder are cross-referenced against established classical collections and
            trusted digital Hadith libraries:
          </p>

          <ul className="sahih-sources-grid">
            <li>
              <strong>Sahih al-Bukhari & Sahih Muslim</strong>
              <span>Primary authentic compilations (As-Sahihayn)</span>
            </li>
            <li>
              <strong>The Four Sunan (Al-Kutub as-Sittah)</strong>
              <span>Jami&apos; at-Tirmidhi, Sunan Abi Dawud, Sunan an-Nasa&apos;i, Sunan Ibn Majah</span>
            </li>
            <li>
              <strong>Classical Takhrij & Mawdu&apos;at Works</strong>
              <span>Ibn al-Jawzi&apos;s Al-Mawdu&apos;at, As-Sakhawi&apos;s Al-Maqasid al-Hasanah</span>
            </li>
            <li>
              <strong>Trusted Online Verification Portals</strong>
              <div className="sahih-external-links">
                <a href="https://sunnah.com" target="_blank" rel="noopener noreferrer">
                  Sunnah.com <ExternalLink size={12} />
                </a>
                <a href="https://dorar.net" target="_blank" rel="noopener noreferrer">
                  Dorar.net Hadith Encyclopedia <ExternalLink size={12} />
                </a>
              </div>
            </li>
          </ul>
        </div>
      )}

      {view === 'contact' && (
        <div className="sahih-info-card">
          <h3>Contact SahihFinder</h3>
          <p>
            Have a viral quote you want our scholar to review, spotted a typo, or want to collaborate with{' '}
            <strong>Jumper Labs Devs</strong>? Reach out directly via email:
          </p>

          <div className="sahih-contact-box">
            <div className="sahih-contact-email">
              <Mail size={20} />
              <a href="mailto:contact@https://sahihfinder.com">
                contact@sahihfinder.com
              </a>
            </div>

            <button
              type="button"
              className="sahih-copy-btn"
              onClick={handleCopyEmail}
            >
              {copiedEmail ? (
                <>
                  <Check size={15} /> Copied!
                </>
              ) : (
                <>
                  <Copy size={15} /> Copy Email
                </>
              )}
            </button>
          </div>

          <div className="sahih-feature-box">
            <h4>Submitting a Narration for Review</h4>
            <p>
              When emailing a narration or claim for inclusion in <code>hadiths.json</code>, please include the exact
              wording, where you saw it shared, and any source references attached to it.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AboutSources;
