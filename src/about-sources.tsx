import React from 'react';
import { ArrowLeft, BookOpen, ShieldCheck, ExternalLink, Users, Info } from 'lucide-react';

interface AboutSourcesProps {
  view: 'about' | 'sources';
  onSwitchView: (view: 'chat' | 'about' | 'sources') => void;
}

export const AboutSources: React.FC<AboutSourcesProps> = ({ view, onSwitchView }) => {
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
            <Info size={14} /> About SahihFinder
          </button>
          <button
            type="button"
            className={`sahih-tab-btn ${view === 'sources' ? 'active' : ''}`}
            onClick={() => onSwitchView('sources')}
          >
            <BookOpen size={14} /> Scholarly Sources
          </button>
        </div>
      </div>

      {view === 'about' ? (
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
              <strong>SahihAgent</strong> queries a curated, offline scholarly database.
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
      ) : (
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
    </div>
  );
};

export default AboutSources;
