import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import html2canvas from 'html2canvas';
import './App.css';

// --- SOPHISTICATED TEXT ARRAYS ---
const TEXT_VARIANTS = {
  intro: [
    "The simulation has been paused, [Name]. It is time to review your contribution to the chaos of 2025.",
    "They say code is poetry. Looking at your 2025 logs, yours was... an interesting choice of words.",
    "Another orbit around the sun, another million lines of logic. Let's decompile your year, layer by layer."
  ],
  peakHigh: [
    "In {month}, you were not a human. You were a compiler with a heartbeat. What were you running from?",
    "{month} was a blur of caffeine and keystrokes. You wrote history, or at least, you wrote a lot of git messages.",
    "The archives show a massive energy spike in {month}. God mode: Activated."
  ],
  peakLow: [
    "{month} was suspicious. The silence in your repositories was deafening. Touching grass, perhaps?",
    "In {month}, you became a ghost. No commits, no traces. A tactical retreat or total burnout?",
    "Your keyboard gathered dust in {month}. Even machines need to sleep, I suppose."
  ],
  weekend: [
    "Saturday nights in the terminal. While the world slept, you were fighting memory leaks. A tragic hero.",
    "Monday to Friday: Silence. Saturday and Sunday: Chaos. You code like a werewolf—only under the full moon.",
    "Social battery: Drained. GitHub graph: Green. A worthy sacrifice for the 100% uptime."
  ],
  weekday: [
    "You treat code like a precise instrument. On at 9, off at 5. The discipline of a clockmaker.",
    "Strictly business. You trade hours for logic and vanish before sunset. A professional mercenary.",
    "No late night hacks. No weekend emergencies. Just cold, hard, scheduled efficiency."
  ],
  streakHigh: [ // > 10
    "{count} days without blinking. That is not discipline; that is an obsession. We are worried, yet impressed.",
    "For {count} days, you refused to let the streak die. You hold onto your code tighter than your sanity.",
    "Consistency is the virtue of the boring, but for {count} days, you made it look like art."
  ],
  streakLow: [ // < 3
    "A wandering spirit. {count} days streak. You code only when the stars align.",
    "Sporadic brilliance. You reject the tyranny of the daily commit. You are free, but your graph is empty.",
    "Consistency is not your style. You appear, merge, and vanish into the digital ether."
  ],
  langs: {
    JavaScript: ["You chose JavaScript. You enjoy building skyscrapers on quicksand.", "The language of the web, and the cause of your headaches. You thrive in the chaos of undefined."],
    Go: ["Go. Brutalist architecture in code form. You hate complexity, and you definitely hate waiting for builds.", "Simple, fast, concurrent. You code like you have a train to catch."],
    Python: ["Python. You want to describe the universe in one line of code. Efficient, or just lethargic?", "The snake charmer. You believe every problem is a library import away."],
    HTML: ["You paint the void. While backend devs fight logic, you fight vertically centering a div. The true struggle.", "The Architect of the visible. Without you, it's all just JSON in the dark."],
    CSS: ["You paint the void. While backend devs fight logic, you fight vertically centering a div. The true struggle.", "The Architect of the visible. Without you, it's all just JSON in the dark."],
    Default: ["A rare dialect. You speak to the machine in whispers few understand.", "An exotic choice. You walk a path less traveled by the common dev."]
  },
  personas: {
    high: ["The Digital Architect", "The Silicon Workhorse", "The 10x Myth"], // > 1000
    low: ["The Minimalist Poet", "The Passive Observer", "The Digital Ghost"], // < 100
    mid: ["The Contributor", "The Builder", "The Stack Overflow Tourist"]
  }
};

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

function App() {
  const [username, setUsername] = useState('');
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Story State
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState(0);
  const totalSlides = 8;
  const SLIDE_DURATION_SEC = 6;
  const [isPaused, setIsPaused] = useState(false);

  // --- Data Analysis Logic ---
  const analyzedData = useMemo(() => {
    if (!userData) return null;

    const totalContribs = userData.contributionsCollection?.contributionCalendar?.totalContributions || 0;
    const nodes = userData.repositories?.nodes || [];
    const totalStars = nodes.reduce((acc, repo) => acc + repo.stargazerCount, 0);

    // Languages
    const langMap = {};
    nodes.forEach(repo => { if (repo.primaryLanguage) langMap[repo.primaryLanguage.name] = (langMap[repo.primaryLanguage.name] || 0) + 1; });
    const sortedLangs = Object.entries(langMap).sort((a, b) => b[1] - a[1]);
    const topLang = sortedLangs.length > 0 ? sortedLangs[0][0] : "Code";

    // Calendar Analysis
    const weeks = userData.contributionsCollection?.contributionCalendar?.weeks || [];
    const monthCounts = {};
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let weekendContribs = 0;
    let weekdayContribs = 0;
    let currentStreak = 0;
    let maxStreak = 0;

    weeks.forEach(week => {
      week.contributionDays.forEach(day => {
        const date = new Date(day.date);
        const contribs = day.contributionCount;
        // Month
        if (contribs > 0) {
          const mIndex = date.getMonth();
          monthCounts[months[mIndex]] = (monthCounts[months[mIndex]] || 0) + contribs;
        }
        // Weekday
        if (day.weekday === 0 || day.weekday === 6) { weekendContribs += contribs; }
        else { weekdayContribs += contribs; }
        // Streak
        if (contribs > 0) { currentStreak++; }
        else { maxStreak = Math.max(maxStreak, currentStreak); currentStreak = 0; }
      });
    });
    maxStreak = Math.max(maxStreak, currentStreak);

    // Peak Month Logic
    let peakMonthName = "December";
    let peakMonthCount = 0;
    Object.entries(monthCounts).forEach(([m, c]) => {
      if (c > peakMonthCount) { peakMonthCount = c; peakMonthName = m; }
    });

    const isWeekendWarrior = weekendContribs / (weekendContribs + weekdayContribs || 1) > 0.3;

    // --- DYNAMIC TEXT GENERATION ---
    const introText = pickRandom(TEXT_VARIANTS.intro).replace("[Name]", userData.login);

    let peakText = pickRandom(TEXT_VARIANTS.peakLow).replace("{month}", peakMonthName);
    if (peakMonthCount > 100) peakText = pickRandom(TEXT_VARIANTS.peakHigh).replace("{month}", peakMonthName);

    let workStyleTitle = "9-TO-5 MERCENARY 💼";
    let workStyleText = pickRandom(TEXT_VARIANTS.weekday);
    if (isWeekendWarrior) {
      workStyleTitle = "WEEKEND WARRIOR ⚔️";
      workStyleText = pickRandom(TEXT_VARIANTS.weekend);
    }

    let streakText = pickRandom(TEXT_VARIANTS.streakLow).replace("{count}", maxStreak);
    if (maxStreak > 10) streakText = pickRandom(TEXT_VARIANTS.streakHigh).replace("{count}", maxStreak);

    let langRoast = pickRandom(TEXT_VARIANTS.langs.Default);
    if (TEXT_VARIANTS.langs[topLang]) langRoast = pickRandom(TEXT_VARIANTS.langs[topLang]);

    let volumeText = `${totalContribs} Commits. Minimalist.`;
    if (totalContribs > 1000) volumeText = `${totalContribs} Commits. Empire status.`;

    let personaType = pickRandom(TEXT_VARIANTS.personas.mid);
    if (totalContribs > 1000) personaType = pickRandom(TEXT_VARIANTS.personas.high);
    else if (totalContribs < 100) personaType = pickRandom(TEXT_VARIANTS.personas.low);

    return {
      totalContribs,
      totalStars,
      sortedLangs,
      topLang,
      peakMonthName,
      peakMonthCount,
      maxStreak,

      introText,
      peakText,
      workStyleTitle,
      workStyleText,
      streakText,
      langRoast,
      volumeText,
      personaType
    };
  }, [userData]);

  // Effects
  useEffect(() => {
    if (currentSlide === 7 && userData) {
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#00ff41', '#0d1117', '#ffffff'] });
    }
  }, [currentSlide, userData]);

  const fetchGitHubData = async () => {
    if (!username) return;
    setLoading(true);
    setError(null);
    setUserData(null);
    setCurrentSlide(0);
    setDirection(0);


    const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";

    try {

      const response = await fetch(`${API_BASE}/${username}`);

      if (!response.ok) throw new Error('User not found or API error');

      const data = await response.json();
      setUserData(data);
      setCurrentSlide(0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const nextSlide = useCallback(() => {
    if (window.getSelection().toString().length > 0) return; // Guard: Don't navigate if selecting text
    if (currentSlide < totalSlides - 1) {
      setDirection(1);
      setCurrentSlide(prev => prev + 1);
    }
  }, [currentSlide, totalSlides]);

  const prevSlide = () => {
    if (window.getSelection().toString().length > 0) return; // Guard
    if (currentSlide > 0) {
      setDirection(-1);
      setCurrentSlide(prev => prev - 1);
    }
  };

  const handleSmartShare = async (platform) => {
    const element = document.getElementById('receipt-card');
    if (!element) return;

    // 1. Generate Image
    try {
      const canvas = await html2canvas(element, {
        useCORS: true,
        scale: 2,
        backgroundColor: '#000000',
      });

      // 2. Convert to Blob/File
      canvas.toBlob(async (blob) => {
        const file = new File([blob], "github-wrapped-2025.png", { type: "image/png" });

        // 3. Try Native Sharing (Mobile - Image + Text)
        // We only try native share if it supports files AND we are not forcing a specific desktop platform flow (unless it's 'native')
        if (platform === 'native' && navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: 'GitHub Wrapped 2025',
              text: `My 2025 GitHub Stats! I am a ${analyzedData.personaType}. Check yours:`,
              files: [file],
              url: window.location.href
            });
            return; // Success
          } catch (err) {
            console.log("Share cancelled or failed", err);
          }
        }

        // 4. Fallback for Desktop (Download + Open Link)
        // Download image first
        const link = document.createElement('a');
        link.download = 'github-wrapped-2025.png';
        link.href = canvas.toDataURL('image/png');
        link.click();

        if (platform === 'twitter') {
          const text = `My 2025 GitHub Persona: ${analyzedData.personaType}. 🚀 ${window.location.href}`;
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank');
        } else if (platform === 'linkedin') {
          window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`, '_blank');
        } else {
          alert("Image downloaded! You can now share it manually.");
        }
      }, 'image/png');
    } catch (err) {
      console.error("Smart share failed:", err);
      alert("Could not generate image. Please try again.");
    }
  };

  const slideVariants = {
    enter: (direction) => ({ x: direction > 0 ? 400 : -400, opacity: 0, scale: 0.8, zIndex: 10 }),
    center: { x: 0, opacity: 1, scale: 1, zIndex: 10, transition: { x: { type: "spring", stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } } },
    exit: (direction) => ({ x: direction < 0 ? 400 : -400, opacity: 0, scale: 0.8, zIndex: 0, transition: { x: { type: "spring", stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } } })
  };

  if (!userData || !analyzedData) {
    return (
      <div className="layout-container">
        <div className="start-screen">
          <h1 className="glitch title">GITHUB WRAPPED</h1>
          <div className="search-box">
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="GitHub Username" onKeyDown={(e) => e.key === 'Enter' && fetchGitHubData()} />
            <button onClick={fetchGitHubData} disabled={loading}>{loading ? 'INITIALIZING...' : 'GENERATE'}</button>
          </div>
          {error && <p className="error">{error}</p>}
        </div>
      </div>
    );
  }

  const SlideContent = ({ slideIndex }) => {
    switch (slideIndex) {
      case 0: return (
        <div className="slide-inner">
          <motion.img initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 }} src={userData.avatarUrl} alt="Avatar" className="avatar-large" />
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}>
            <h1>{analyzedData.introText}</h1>
          </motion.div>
        </div>
      );
      case 1: return (
        <div className="slide-inner">
          <h2>THE VIBE CHECK</h2>
          <div className="big-stat" style={{ fontSize: '3rem' }}>{analyzedData.peakMonthName.toUpperCase()}</div>
          <div className="grind-message" style={{ marginTop: '20px', fontSize: '1.3rem' }}>{analyzedData.peakText}</div>
        </div>
      );
      case 2: return (
        <div className="slide-inner">
          <h2>WORK STYLE</h2>
          <div className="big-stat" style={{ fontSize: '2.5rem' }}>{analyzedData.workStyleTitle}</div>
          <p style={{ maxWidth: '80%', margin: '20px auto', fontSize: '1.2rem', lineHeight: '1.6' }}>{analyzedData.workStyleText}</p>
        </div>
      );
      case 3: return (
        <div className="slide-inner">
          <h2>THE STREAK</h2>
          <div className="big-stat">{analyzedData.maxStreak}</div>
          <p>DAYS STRAIGHT</p>
          <div className="grind-message" style={{ fontSize: '1.2rem' }}>{analyzedData.streakText}</div>
        </div>
      );
      case 4:
        return (
          <div className="slide-inner">
            <h2>THE TOOLBELT</h2>
            <div className="stack-list">
              {analyzedData.sortedLangs.slice(0, 3).map(([lang, count], i) => (
                <div key={lang} className="stack-item">
                  <span className="lang-name">{lang}</span>
                  <div className="progress-bar-bg">
                    <motion.div className="progress-bar-fill" initial={{ width: 0 }} animate={{ width: `${(count / Math.max(userData.repositories.nodes.length, 1)) * 100}%` }} transition={{ duration: 1, delay: 0.2 }} />
                  </div>
                </div>
              ))}
            </div>
            <p style={{ fontStyle: 'italic', marginTop: '1.5rem', fontSize: '1.1rem', color: '#ccc' }}>"{analyzedData.langRoast}"</p>
          </div>
        );
      case 5: return (
        <div className="slide-inner">
          <h2>THE VOLUME</h2>
          <div className="big-stat">{analyzedData.totalContribs}</div>
          <p>TOTAL CONTRIBUTIONS</p>
          <div className="grind-message" style={{ fontSize: '1.2rem' }}>{analyzedData.volumeText}</div>
        </div>
      );
      case 6: return (
        <div className="slide-inner">
          <h2>THE VERDICT</h2>
          <div className="vibe-card">
            <span>PERSONA DETECTED</span>
            <h1 className="persona-title">{analyzedData.personaType}</h1>
            <p>Status: TERMINAL</p>
          </div>
        </div>
      );
      case 7: return (
        <div className="slide-inner">
          <div className="receipt-card" id="receipt-card">
            <div className="receipt-header">
              <h2>2025 RECEIPT</h2>
              <p>ORDER #VOID-2025</p>
            </div>
            <div className="receipt-line dashed"></div>
            <div className="receipt-content">
              <div className="r-row"><span>VICTIM</span><span>{userData.login}</span></div>
              <div className="r-row"><span>PEAK CHAOS</span><span>{analyzedData.peakMonthName}</span></div>
              <div className="r-row"><span>STREAK</span><span>{analyzedData.maxStreak} DAYS</span></div>
              <div className="r-row"><span>POISON</span><span>{analyzedData.topLang}</span></div>
              <div className="r-row"><span>VOLUME</span><span>{analyzedData.totalContribs}</span></div>
              <div className="r-row"><span>ARCHTYPE</span><span>{analyzedData.personaType}</span></div>
            </div>
            <div className="receipt-line dashed"></div>
            <div className="receipt-footer">
              <h3>TOTAL: SOUL SOLD</h3>
              <div className="barcode">||| || ||| | |||| |||</div>
            </div>
          </div>
        </div>
      );
      default: return null;
    }
  };

  return (
    <div className="story-container" onMouseDown={() => setIsPaused(true)} onMouseUp={() => setIsPaused(false)} onTouchStart={() => setIsPaused(true)} onTouchEnd={() => setIsPaused(false)}>
      <div className="progress-container">
        {[...Array(totalSlides)].map((_, i) => {
          const isPast = i < currentSlide; const isCurrent = i === currentSlide;
          return (
            <div key={i} className="progress-bg">
              <motion.div key={`${i}-${currentSlide}-${isPast}`} className="progress-fill" initial={{ width: isPast ? "100%" : "0%" }} animate={{ width: isPast ? "100%" : (isCurrent ? "100%" : "0%") }} transition={{ duration: isCurrent ? SLIDE_DURATION_SEC : 0, ease: "linear" }} onAnimationComplete={() => { if (isCurrent && !isPaused) nextSlide(); }} />
            </div>
          );
        })}
      </div>
      <div className="nav-zone nav-left" onClick={prevSlide}>❮</div>
      <div className="nav-zone nav-right" onClick={nextSlide}>❯</div>
      <div className="main-stage">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div key={currentSlide} custom={direction} variants={slideVariants} initial="enter" animate="center" exit="exit" className="slide-animator">
            <SlideContent slideIndex={currentSlide} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* THE NEW FIXED DOCK (Only shows on last slide - Slide 7) */}
      {currentSlide === 7 && (
        <div style={{
          position: 'fixed',
          bottom: '50px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 99999,
          display: 'flex',
          justifyContent: 'center',
          gap: '12px',
          width: '90%',
          pointerEvents: 'auto'
        }}>
          {/* Twitter/X Button */}
          <button
            onClick={() => handleSmartShare('twitter')}
            style={{
              borderRadius: '30px',
              padding: '12px 24px',
              fontWeight: 'bold',
              background: '#000000',
              color: '#ffffff',
              border: '1px solid #333',
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            Share Image + 𝕏
          </button>

          {/* LinkedIn Button */}
          <button
            onClick={() => handleSmartShare('linkedin')}
            style={{
              borderRadius: '30px',
              padding: '12px 24px',
              fontWeight: 'bold',
              background: '#0077b5',
              color: '#ffffff',
              border: 'none',
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
              cursor: 'pointer'
            }}
          >
            Share on LinkedIn
          </button>

          {/* Native/Copy Button */}
          <button
            onClick={() => handleSmartShare('native')}
            style={{
              borderRadius: '30px',
              padding: '12px 24px',
              fontWeight: 'bold',
              background: '#333',
              color: '#ffffff',
              border: 'none',
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
              cursor: 'pointer'
            }}
          >
            Save / Send
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
